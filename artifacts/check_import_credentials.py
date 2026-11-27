"""Audit without ever printing or writing secret values. Outputs names and locations only."""
import json
import re
import subprocess
from urllib.parse import urlsplit
from pathlib import Path

root = Path(__file__).resolve().parent.parent
result = subprocess.run(['git', '-c', f'safe.directory={root.as_posix()}', 'ls-files', '-z'], cwd=root, capture_output=True, check=True)
tracked = [root / name.decode('utf-8') for name in result.stdout.split(b'\0') if name]
secret_names = re.compile(r'(?:SECRET|PASSWORD|PRIVATE_KEY|SERVICE_ROLE|ACCESS_TOKEN|REFRESH_TOKEN|DATABASE_URL|API_KEY)', re.I)
secrets = {}
for parent in (root / 'Backend', root / 'Frontend', root):
    for env_file in parent.glob('.env*'):
        if 'example' in env_file.name or not env_file.is_file():
            continue
        for line in env_file.read_text(encoding='utf-8', errors='ignore').splitlines():
            match = re.match(r'\s*([A-Za-z_][\w]*)\s*=\s*(.*?)\s*$', line)
            if match and secret_names.search(match[1]):
                value = match[2].strip('"\'')
                if len(value) >= 12 and not re.search(r'change.?me|your[-_ ]|example|placeholder', value, re.I):
                    secrets[match[1]] = value.encode()
                    if match[1] == 'DATABASE_URL':
                        try:
                            password = urlsplit(value).password
                            if password and len(password) >= 8:
                                secrets['DATABASE_PASSWORD'] = password.encode()
                        except ValueError:
                            pass
paths = set(tracked)
untracked = subprocess.run(['git', '-c', f'safe.directory={root.as_posix()}', 'ls-files', '--others', '--exclude-standard', '-z'], cwd=root, capture_output=True, check=True)
paths.update(root / name.decode('utf-8') for name in untracked.stdout.split(b'\0') if name)
for folder in (root / 'Frontend/src', root / 'Frontend/public', root / 'Frontend/dist'):
    paths.update(path for path in folder.rglob('*') if path.is_file())
findings = []
for path in sorted(paths):
    if not path.is_file() or path.stat().st_size > 25_000_000:
        continue
    relative = path.relative_to(root).as_posix()
    content = path.read_bytes()
    if path.name.startswith('.env') and path in tracked and 'example' not in path.name:
        findings.append({'variable': 'ENV_FILE', 'location': relative, 'reason': 'Environment file is tracked'})
    for name, value in secrets.items():
        if value in content:
            findings.append({'variable': name, 'location': relative, 'reason': 'Server secret value is present in a tracked or frontend file'})
    if 'Frontend/' in relative and path.suffix in ('.js', '.jsx', '.ts', '.tsx', '.mjs', '.html', '.env'):
        for match in re.finditer(rb'(?:VITE_|NEXT_PUBLIC_)[A-Z0-9_]*(?:SECRET|SERVICE_ROLE|PRIVATE_KEY|PASSWORD|API_KEY|ACCESS_TOKEN)[A-Z0-9_]*', content):
            findings.append({'variable': match[0].decode('ascii'), 'location': relative, 'reason': 'Secret-like frontend-exposed environment variable name'})
    # High-confidence provider/PEM credentials; report labels, never the matching value.
    for label, pattern in {
        'GOOGLE_API_KEY': rb'AIza[0-9A-Za-z_-]{35}',
        'AWS_ACCESS_KEY_ID': rb'(?:AKIA|ASIA)[A-Z0-9]{16}',
        'PRIVATE_KEY': rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
        'STRIPE_SECRET_KEY': rb'sk_live_[A-Za-z0-9]{20,}',
        'GROQ_API_KEY': rb'gsk_[A-Za-z0-9]{40,}',
    }.items():
        if re.search(pattern, content):
            findings.append({'variable': label, 'location': relative, 'reason': 'High-confidence secret pattern; revoke and replace if genuine'})
report = {'scope': 'Git-tracked files plus frontend source, public assets, and generated bundles; current server secrets compared in memory only.',
          'files_checked': len(paths), 'findings': findings}
(root / 'artifacts/import-credential-audit.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'files_checked': len(paths), 'findings': findings}))
