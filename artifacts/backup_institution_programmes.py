"""Export a consistent, read-only PostgreSQL CSV snapshot of directory data."""
import csv
import hashlib
import json
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path

from django.apps import apps
from django.db import connection, transaction
from accounts.models import Institution
from careers.models import CareerPath, Career, Course

stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
directory = Path(__file__).resolve().parent / 'backups' / ('institutions-programmes-' + stamp)
directory.mkdir(parents=True, exist_ok=False)
models = [Institution, CareerPath, Career, Course,
          CareerPath.institutions.through, Course.careers.through,
          *apps.get_app_config('programme_imports').get_models()]
assert connection.vendor == 'postgresql', 'This export uses PostgreSQL COPY.'
manifest = {'created_at_utc': stamp, 'status': 'in_progress',
            'scope': 'Institutions, programmes, career references and links, and programme import metadata. Excludes unrelated account/application data and the server HTML crawl.',
            'format': 'PostgreSQL COPY CSV with UTF-8, header, comma delimiter, double-quote escaping and LF record terminators.',
            'null_marker': '\\N', 'snapshot': 'REPEATABLE READ, READ ONLY', 'tables': []}
csv.field_size_limit(100_000_000)
with transaction.atomic():
    with connection.cursor() as cursor:
        cursor.execute('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY')
        for model in models:
            table = model._meta.db_table
            quoted = connection.ops.quote_name(table)
            cursor.execute(f'SELECT COUNT(*) FROM {quoted}')
            expected = cursor.fetchone()[0]
            cursor.execute(f'SELECT * FROM {quoted} LIMIT 0')
            columns = [d[0] for d in cursor.description]
            filename = table + '.csv'
            path = directory / filename
            pk = connection.ops.quote_name(model._meta.pk.column)
            sql = f"COPY (SELECT * FROM {quoted} ORDER BY {pk}) TO STDOUT WITH (FORMAT CSV, HEADER TRUE, NULL '\\N', ENCODING 'UTF8')"
            with path.open('w', encoding='utf-8', newline='') as output:
                cursor.copy_expert(sql, output)
            count = 0
            primary_keys = set()
            pk_index = columns.index(model._meta.pk.column)
            with path.open(encoding='utf-8', newline='') as source:
                reader = csv.reader(source)
                assert next(reader) == columns, table + ': header mismatch'
                for row in reader:
                    assert len(row) == len(columns), table + ': malformed CSV row'
                    primary_keys.add(row[pk_index]); count += 1
            assert count == expected == len(primary_keys), table + ': row count or primary key mismatch'
            manifest['tables'].append({'table': table, 'file': filename, 'rows': count,
                                       'columns': columns, 'primary_key': model._meta.pk.column,
                                       'sha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'bytes': path.stat().st_size})
            print(f'{table}: {count} rows', flush=True)
manifest['status'] = 'verified'
(directory/'manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
(directory/'README.txt').write_text(
    'Read-only database snapshot. See manifest.json for scope, timestamp, row counts and SHA-256 hashes.\n'
    'CSV values are unmodified database values, including UUID identifiers, foreign keys, JSON and dates.\n'
    'PostgreSQL NULL is represented by the unquoted token \\N. Empty strings remain distinct.\n'
    'Restore with PostgreSQL COPY using matching schemas and NULL marker, respecting foreign keys.\n'
    'Some import metadata references existing user IDs; user accounts are outside this backup.\n'
    'This is a directory/programme data backup, not a full database/schema or server-crawl backup.\n', encoding='utf-8')
archive = directory.with_suffix('.zip')
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as bundle:
    for path in sorted(directory.iterdir()): bundle.write(path, path.name)
with zipfile.ZipFile(archive) as bundle: assert bundle.testzip() is None
print('BACKUP_DIRECTORY=' + str(directory))
print('BACKUP_ZIP=' + str(archive))
print('Verified tables:', len(manifest['tables']))
