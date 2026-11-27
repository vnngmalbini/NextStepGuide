from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.utils.deconstruct import deconstructible

@deconstructible
class PrivateEvidenceStorage(FileSystemStorage):
    def __init__(self):
        super().__init__(location=settings.PRIVATE_UPLOAD_ROOT)
    def url(self, name):
        return ''  # No public URL; use the authenticated evidence action.

private_evidence_storage = PrivateEvidenceStorage()
