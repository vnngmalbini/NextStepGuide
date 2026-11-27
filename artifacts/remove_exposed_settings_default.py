"""Remove an exposed default without displaying its value or changing the configured environment."""
import ast
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
environment = (root / 'Backend/.env').read_text(encoding='utf-8')
match = re.search(r'^SECRET_KEY\s*=\s*(.*)$', environment, re.M)
if not match:
    raise SystemExit('SECRET_KEY variable was not found; no source changes made.')
value = match[1].strip().strip('"\'')
target = root / 'Backend/config/settings.py'
source = target.read_text(encoding='utf-8')
tree = ast.parse(source)
segments = [ast.get_source_segment(source, node) for node in ast.walk(tree) if isinstance(node, ast.Constant) and isinstance(node.value, str) and node.value == value]
if len(segments) != 1:
    raise SystemExit('Unexpected settings structure; review is required without printing source values.')
source = source.replace(segments[0], 'secrets.token_urlsafe(50)', 1)
if 'import secrets\n' not in source:
    source = source.replace('from pathlib import Path', 'import secrets\nfrom pathlib import Path', 1)
target.write_text(source, encoding='utf-8')
print('Removed the exposed SECRET_KEY default from Backend/config/settings.py. Environment credentials were not changed. Replacement is required.')
