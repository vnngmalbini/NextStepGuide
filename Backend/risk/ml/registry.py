"""Model artifact storage and safe loading.

Artifacts live in settings.DROPOUT_MODEL_DIR/<model_id>/ as `model.joblib`
plus `metadata.json`. joblib files are pickles, and unpickling can execute
code, so an artifact is loaded only when:

  * an active DropoutModelApproval exists for the level (the trust anchor
    lives in the database, not next to the file),
  * the file's SHA-256 equals both the approval record and the metadata,
  * the metadata is complete and names the same model and level, and
  * it was trained with the installed scikit-learn major.minor version.

Anything else raises ModelLoadError, the caller must never substitute a
different kind of assessment and call it a model prediction.
"""

import json
import logging
import threading
from pathlib import Path

import sklearn
from django.conf import settings

from ..models import DropoutModelApproval
from .training import CalibratedModel, environment_info, file_sha256, to_json

logger = logging.getLogger(__name__)

MODEL_FILENAME = 'model.joblib'
METADATA_FILENAME = 'metadata.json'
REQUIRED_METADATA = (
    'model_id', 'education_level', 'model_type', 'features', 'prediction_horizon_days',
    'evaluation', 'threshold_policy', 'limitations', 'artifact_sha256', 'environment',
    'dataset', 'trained_at', 'status',
)

_cache = {}
_cache_lock = threading.Lock()


class NoApprovedModel(Exception):
    """No model has been approved for this education level."""


class ModelLoadError(Exception):
    """An approved model exists but cannot be loaded safely."""


def model_dir():
    return Path(settings.DROPOUT_MODEL_DIR)


def artifact_paths(model_id):
    if not model_id or '/' in model_id or '\\' in model_id or model_id.startswith('.'):
        raise ModelLoadError('Invalid model identifier.')
    base = model_dir() / model_id
    return base / MODEL_FILENAME, base / METADATA_FILENAME


def save_candidate(model, metadata):
    """Write a newly trained model as an unapproved candidate."""
    import joblib

    model_path, metadata_path = artifact_paths(metadata['model_id'])
    model_path.parent.mkdir(parents=True, exist_ok=False)
    joblib.dump(model, model_path)
    metadata = {
        **metadata,
        'artifact_sha256': file_sha256(model_path),
        'environment': environment_info(),
        'status': 'candidate',
    }
    metadata_path.write_text(to_json(metadata), encoding='utf-8')
    return metadata


def read_metadata(model_id):
    _, metadata_path = artifact_paths(model_id)
    if not metadata_path.exists():
        raise ModelLoadError(f'Metadata for {model_id} is missing.')
    try:
        metadata = json.loads(metadata_path.read_text(encoding='utf-8'))
    except (OSError, ValueError) as exc:
        raise ModelLoadError(f'Metadata for {model_id} is unreadable.') from exc
    missing = [key for key in REQUIRED_METADATA if key not in metadata]
    if missing:
        raise ModelLoadError(f'Metadata for {model_id} is incomplete (missing {", ".join(missing)}).')
    if metadata['model_id'] != model_id:
        raise ModelLoadError(f'Metadata for {model_id} names a different model.')
    return metadata


def _major_minor(version):
    return tuple(str(version).split('.')[:2])


def active_approval(level):
    return DropoutModelApproval.objects.filter(education_level=level, is_active=True).first()


def load_approved_model(level):
    """Return (model, metadata, approval) for the level's active approved
    model. Raises NoApprovedModel or ModelLoadError."""
    approval = active_approval(level)
    if approval is None:
        raise NoApprovedModel(level)

    metadata = read_metadata(approval.model_id)
    if metadata['education_level'] != level or approval.education_level != level:
        raise ModelLoadError('The approved model was trained for a different education level.')
    model_path, _ = artifact_paths(approval.model_id)
    if not model_path.exists():
        raise ModelLoadError('The approved model file is missing.')
    actual_sha = file_sha256(model_path)
    if actual_sha != approval.artifact_sha256 or actual_sha != metadata['artifact_sha256']:
        raise ModelLoadError('The model file does not match its approval record; it will not be loaded.')
    trained_with = metadata['environment'].get('sklearn')
    if _major_minor(trained_with) != _major_minor(sklearn.__version__):
        raise ModelLoadError(
            f'The model was trained with scikit-learn {trained_with}, but {sklearn.__version__} is installed.'
        )

    with _cache_lock:
        model = _cache.get(actual_sha)
        if model is None:
            import joblib

            try:
                model = joblib.load(model_path)
            except Exception as exc:  # corrupted or incompatible pickle
                raise ModelLoadError('The approved model file could not be read.') from exc
            if not isinstance(model, CalibratedModel):
                raise ModelLoadError('The model file does not contain a NextStepGuide dropout model.')
            if model.feature_names != [f['name'] for f in metadata['features']]:
                raise ModelLoadError('The model features do not match its metadata.')
            _cache[actual_sha] = model
    return model, metadata, approval


def clear_cache():
    with _cache_lock:
        _cache.clear()
