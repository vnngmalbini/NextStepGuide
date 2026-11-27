"""Conservative, deterministic extraction. Source content is data, never executable instructions."""
import io
import re
from dataclasses import dataclass, field
from urllib.parse import urljoin, urlsplit

from bs4 import BeautifulSoup
from pypdf import PdfReader

QUALIFICATIONS = [
    (r'(?:Bachelor\s+of\s+Engineering|B\.?\s*Eng\.?)', 'BEng', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Architecture|B\.?\s*Arch\.?)', 'BArch', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Music|B\.?\s*Mus\.?)', 'BMus', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Science|B\.?\s*Sc\.?)', 'BSc', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Technology|B\.?\s*Tech\.?)', 'BTech', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Arts|B\.?\s*A\.?)', 'BA', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Business\s+Administration|B\.?\s*B\.?\s*A\.?)', 'BBA', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Education|B\.?\s*Ed\.?)', 'BEd', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Commerce|B\.?\s*Com\.?)', 'BCom', 'bachelors'),
    (r'(?:Master\s+of\s+Science|M\.?\s*Sc\.?)', 'MSc', 'masters'),
    (r'(?:Master\s+of\s+Arts|M\.?\s*A\.?)', 'MA', 'masters'),
    (r'(?:Master\s+of\s+Technology|M\.?\s*Tech\.?)', 'MTech', 'masters'),
    (r'(?:Master\s+of\s+Business\s+Administration|MBA)', 'MBA', 'masters'),
    (r'(?:Master\s+of\s+Philosophy|M\.?Phil\.?)', 'MPhil', 'masters'),
    (r'(?:Doctor\s+of\s+Philosophy|Ph\.?D\.?)', 'PhD', 'doctorate'),
    (r'(?:Doctor\s+of\s+Pharmacy|Pharm\.?D\.?)', 'PharmD', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Medicine\s+and\s+Bachelor\s+of\s+Surgery|MB\s*ChB)', 'MBChB', 'bachelors'),
    (r'(?:Bachelor\s+of\s+Laws|LL\.?B\.?)', 'LLB', 'bachelors'),
    (r'(?:Higher\s+National\s+Diploma|H\.?N\.?D\.?)', 'HND', 'hnd'),
    (r'(?:Postgraduate\s+Diploma|PGDip)', 'Postgraduate Diploma', 'diploma'),
    (r'(?:Professional\s+Diploma)', 'Professional Diploma', 'diploma'),
    (r'(?:Advanced\s+Diploma)', 'Advanced Diploma', 'diploma'),
    (r'(?:Diploma)', 'Diploma', 'diploma'),
    (r'(?:Certificate)', 'Certificate', 'certificate'),
    (r'(?:Access\s+Course|Foundation)', 'Foundation', 'foundation'),
    (r'(?:WASSCE)', 'WASSCE', 'secondary'),
]
RELEVANT = re.compile(r'program|programme|admiss|facult|department|school|college|undergrad|postgrad|graduate|academi|course|diploma|certificate|top.?up|hnd|master|phd|bachelor|study|sitemap|\b(?:bsc|btech|msc|bba|mba|beng|bed|llb)\b', re.I)
NOISE = re.compile(r'^(programmes?|programs?|degrees?|admissions?|entry requirements?|general requirements?|courses?|holders?|applicants?|students?|graduates?|level|qualification|full.?time|weekend|top.?up|learn more|read more|apply|contact|download|view all|meet|find out)\b', re.I)
MODE_PATTERNS = [('full-time', r'full[ -]?time'), ('part-time', r'part[ -]?time'), ('morning', r'\bmorning\b'), ('evening', r'evening'), ('weekend', r'weekend'), ('distance', r'distance(?: learning)?'), ('online', r'online(?: learning)?'), ('sandwich', r'sandwich')]


def clean(value):
    return re.sub(r'\s+', ' ', str(value or '').replace('\x00', '')).strip(' \t:;•–-')


def programme_card_text(node, url):
    """Read a card's title and literal award badge, never concatenate category/level captions into its name."""
    heading = node.find(['h1', 'h2', 'h3', 'h4', 'h5']) if node.name in ('a', 'li') else None
    if not heading:
        return node.get_text(' ', strip=True)
    title = heading.get_text(' ', strip=True)
    if programme_name(title):
        return title
    target = urljoin(url, node.get('href', ''))
    if not re.search(r'program|programme|course|undergrad|postgrad|graduate|\b(?:bsc|msc|phd)\b', urlsplit(target).path, re.I):
        return ''
    for label in node.find_all(['span', 'small', 'strong', 'p'])[:20]:
        value = clean(label.get_text(' ', strip=True))
        for expression, qualification, _ in QUALIFICATIONS:
            if re.fullmatch(expression, value, re.I):
                return qualification + ' ' + title
    return ''


def programme_name(text, contextual_qualification=''):
    text = clean(re.sub(r'^\s*\d+[.)]\s*', '', text))
    for expression, qualification, level in QUALIFICATIONS:
        match = re.match(r'^' + expression + r'(?=\s|[.:()–—-]|$)\s*(?:\(' + re.escape(qualification) + r'\))?\s*[.:–—-]?\s*(?:in\s+)?(.+)$', text, re.I)
        if match:
            name = clean(match.group(1))
            abbreviation = re.match(r'^\(([^)]+)\)\s*(?:in\s+)?', name, re.I)
            if abbreviation and re.sub(r'\W', '', abbreviation.group(1)).lower() == re.sub(r'\W', '', qualification).lower():
                name = name[abbreviation.end():].strip()
            name = re.sub(r'^Degree\s*[-–—:]?\s*', '', name, flags=re.I)
            name = re.split(r'\s+(?:Bachelor|Master|Doctor)\s+of\s+', name, maxsplit=1, flags=re.I)[0]
            name = re.sub(r'\s+at\s+(?:ACity|Academic City|Ashesi)(?:\s+University)?\s*$', '', name, flags=re.I)
            name = re.sub(r'\s*[-–—]\s*\d+\s*(?:months?|years?)\b.*$', '', name, flags=re.I)
            name = re.sub(r'\s*\(?with options?\b.*$', '', name, flags=re.I).strip()
            name = re.sub(r'^\((?:Hons\.?|Honours|Honors)\)\s*', '', name, flags=re.I)
            name = re.sub(r'\s*\((?:morning|evening|weekend|full[ -]?time|part[ -]?time|top[ -]?up|[\d ]+years?)\)\s*$', '', name, flags=re.I)
            name = re.sub(r'\s*\([^)]*(?:morning|evening|weekend|top[ -]?up|full[ -]?time|part[ -]?time)[^)]*\)\s*$', '', name, flags=re.I)
            if re.search(r'\b(?:programmes|programs|degrees|admissions|general requirements)\b', name, re.I):
                return None
            if re.search(r'\b(?:Degree|Doctorate|Masters)$', name, re.I):
                return None  # Catalogue classification captions are not part of a programme's name.
            if re.fullmatch(r'\d+\s*(?:months?|years?)', name, re.I) or re.search(r'\(Ph\.?D\.?\)|\b(?:Prof|Dr)\.', name, re.I):
                return None
            if qualification == 'WASSCE' and not re.match(r'^(?:General Science|General Arts|Business|Visual Arts|Home Economics|Agricultural Science|Technical|STEM)\b', name, re.I):
                return None
            if len(name) < 3 or len(name) > 180 or not re.match(r'[A-Za-z0-9]', name) or NOISE.match(name) or re.search(r'\b(must|shall|should|credit passes|applicants|admission requirements|referee|recognised university|recognized university|other west african countries|head of department|executive director|or equivalent|related field|related discipline|with at least|from a recognised|from a recognized|work experience)\b', name, re.I):
                return None
            # Do not treat unrelated prose or a website's navigation as a degree title.
            if len(name.split()) > 20 or re.search(r'[.!?]\s+[A-Z]', name):
                return None
            return qualification + ' ' + name, qualification, level
    if contextual_qualification and 3 <= len(text) <= 150 and len(text.split()) <= 14 and not NOISE.match(text):
        for expression, qualification, level in QUALIFICATIONS:
            if qualification == contextual_qualification:
                return programme_name(qualification + ' ' + text)
    return None


def list_qualification(node):
    """Use only an adjacent, explicitly qualified programme-list heading, never global page context."""
    parent = node.find_parent(['ul', 'ol'])
    if not parent:
        return ''
    previous = parent.find_previous_sibling()
    for _ in range(3):
        if not previous:
            return ''
        if previous.name in ('h1', 'h2', 'h3', 'h4', 'h5'):
            text = previous.get_text(' ', strip=True)
            if not re.search(r'programmes?|programs?|degrees?|courses?', text, re.I):
                return ''
            spans, matches = [], set()
            for expression, qualification, _ in QUALIFICATIONS:
                for match in re.finditer(r'(?<![A-Za-z])(?:' + expression + r')(?=\W|$)', text, re.I):
                    if not any(start <= match.start() and end >= match.end() for start, end in spans):
                        spans.append(match.span())
                        matches.add(qualification)
            return next(iter(matches)) if len(matches) == 1 else ''
        previous = previous.find_previous_sibling()
    return ''


def heading_qualification(text):
    for expression, qualification, _ in QUALIFICATIONS:
        if re.search(r'(?<![A-Za-z])(?:' + expression + r')\s*(?:\([^)]*\))?\s*(?:programmes?|programs?|degrees?)?\s*$', text, re.I):
            return qualification
    return ''


def labeled(text, pattern, limit=1200):
    match = re.search(r'(?:^|\n)\s*(?:' + pattern + r')\s*[:\-–]?\s*\n?([^\n]+)', text, re.I)
    return clean(match.group(1))[:limit] if match else ''


def fields_from(text):
    fields = {
        'duration': labeled(text, r'(?:programme |program |course )?duration', 100),
        'campus': labeled(text, r'campus(?: location)?', 250),
        'faculty': labeled(text, r'faculty|school', 255),
        'department': labeled(text, r'department', 255),
        'admission_year': '', 'entry_requirements': '', 'required_subjects': '',
        'minimum_aggregate': '', 'competitive_cutoff': '', 'specialisations': [],
    }
    year = re.search(r'(?:academic|admissions?|cut.?off)[^\n\d]{0,60}\s*(20\d{2}\s*/\s*(?:20\d{2}|\d{2}))\b', text, re.I)
    if year:
        fields['admission_year'] = year.group(1)
    for field, label in [('faculty', r'(?:Faculty|School)'), ('department', r'Department')]:
        named = re.search(r'(?im)^\s*(' + label + r' of [^\n]+)', text)
        if named:
            fields[field] = clean(named.group(1))[:255]
    if fields['duration'] and not re.search(r'\b(?:\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight)\b.*\b(?:years?|months?|semesters?|weeks?|days?|hours?)\b', fields['duration'], re.I):
        fields['duration'] = ''
    fields['required_subjects'] = labeled(text, r'required subjects|subject requirements|core subjects|elective subjects', 3000)
    requirements = re.search(r'(?:^|\n)(?:entry|admission) requirements\s*[:\-]?\s*\n?(.{0,5000}?)(?=\n(?:career|fees|apply|duration|programme structure|contact)\b|\Z)', text, re.I | re.S)
    if requirements:
        fields['entry_requirements'] = requirements.group(1).strip()[:5000]
    min_lines, cutoff_lines, exam = [], [], ''
    for line in text.splitlines():
        if re.search(r'\bWASSCE\b', line) and not re.search(r'\bSSSCE\b', line):
            exam = 'WASSCE'
        elif re.search(r'\bSSSCE\b', line) and not re.search(r'\bWASSCE\b', line):
            exam = 'SSSCE'
        if not re.search(r'\d', line):
            continue
        if re.search(r'competitive.*(?:cut.?off|aggregate)|(?:cut.?off|cutoff)(?: point| aggregate| score)?\s*[:\-]?\s*\d', line, re.I):
            cutoff_lines.append(clean(line))
        elif re.search(r'(?:minimum|required|cumulative|entry|eligibility).*aggregate|aggregate.*(?:or better|minimum)', line, re.I):
            min_lines.append((exam + ': ' if exam else '') + clean(line))
    fields['minimum_aggregate'] = '; '.join(min_lines)[:250]
    if len(cutoff_lines) == 1:
        value = re.search(r'(?:cut.?off|aggregate)(?: point| aggregate| score)?\s*[:\-]?\s*(\d{1,2}(?:\s*\([^)]{1,15}\))?)', cutoff_lines[0], re.I)
        if value:
            fields['competitive_cutoff'] = value.group(1)
    fields['specialisations'] = [s.strip() for s in re.split(r';|,', labeled(text, r'speciali[sz]ations?|options', 1500)) if s.strip()]
    modes = [mode for mode, pattern in MODE_PATTERNS if re.search(pattern, text, re.I)]
    # Only literal labels: submitting an application online is not an online study mode.
    mode_label = labeled(text, r'(?:study |delivery )?modes?(?: of study)?|session', 200)
    fields['modes'] = [mode for mode, pattern in MODE_PATTERNS if re.search(pattern, mode_label, re.I)]
    route = labeled(text, r'entry route|admission route|entry pathway', 200)
    fields['entry_route'] = 'top-up' if re.search(r'top[ -]?up', route, re.I) else route
    return fields


@dataclass
class Extraction:
    title: str = ''
    identity_text: str = ''
    candidates: list = field(default_factory=list)
    links: list = field(default_factory=list)
    issues: list = field(default_factory=list)
    programme_links: dict = field(default_factory=dict)


def add_candidates(result, raw, context, snippet, url, detail_text=None, allow_context=False):
    parsed = programme_name(raw, context.get('qualification', '') if allow_context else '')
    if not parsed:
        return
    title, qualification, level = parsed
    fields = fields_from(detail_text or snippet)
    options = re.search(r'with options?\s+(?:in\s+)?(.+)', raw, re.I)
    if options and not fields['specialisations']:
        fields['specialisations'] = [clean(value).rstrip(').') for value in re.split(r',|;', options.group(1)) if clean(value)]
    duration = re.search(r'[-–—]\s*(\d+)\s*(months?|years?)\b', raw, re.I)
    if duration and not fields['duration']:
        fields['duration'] = duration.group(1) + ' ' + duration.group(2)
    for key in ('faculty', 'department', 'campus'):
        fields[key] = fields.get(key) or context.get(key, '')
    mode_text = raw + ' ' + context.get('heading', '')
    modes = fields.pop('modes') or [mode for mode, pattern in MODE_PATTERNS if re.search(pattern, mode_text, re.I)] or ['']
    fields['entry_route'] = fields['entry_route'] or ('top-up' if re.search(r'top[ -]?up', mode_text, re.I) else '')
    for mode in modes:
        result.candidates.append(dict(title=title, qualification=qualification, level=level, study_mode=mode, source_url=url, **fields))


def extract_html(body, url, expected=None):
    soup = BeautifulSoup(body, 'html.parser')
    result = Extraction(title=clean(soup.title.get_text()) if soup.title else '')
    result.identity_text = clean(' '.join(h.get_text(' ', strip=True) for h in soup.select('h1,h2')[:8]) + ' ' + result.title)
    profile_page = bool(re.search(r'/(?:people|staff|team|leadership|profile|person|faculty-members)/', urlsplit(url).path, re.I))
    # Navigation is useful for discovery, but never evidence that a programme itself exists.
    for anchor in soup.find_all('a', href=True)[:3000]:
        target = urljoin(url, anchor['href'])
        parsed = programme_name(programme_card_text(anchor, url))
        if parsed:
            result.programme_links[target] = {'title': parsed[0], 'qualification': parsed[1], 'level': parsed[2]}
        if RELEVANT.search(anchor.get_text(' ', strip=True) + ' ' + urlsplit(target).path) and not re.search(r'login|logout|payment|cart|register|calendar|wp-json|feed|event', target, re.I):
            result.links.append(target)
    had_scripts = bool(soup.find('script'))
    for element in soup.select('script,style,noscript,nav,footer,header,aside,form'):
        element.decompose()
    main = soup.find('main') or soup.find('article') or soup.body or soup
    full_text = main.get_text('\n', strip=True)[:250000]
    # Sitemaps are discovery data, never program titles.
    for location in soup.find_all('loc')[:500]:
        if location.string and RELEVANT.search(location.string):
            result.links.append(urljoin(url, location.string.strip()))
    for anchor in main.find_all('a', href=True)[:2500]:
        target = urljoin(url, anchor['href'])
        if RELEVANT.search(anchor.get_text(' ', strip=True) + ' ' + urlsplit(target).path) and not re.search(r'login|logout|payment|cart|register|calendar|wp-json|feed|event', target, re.I):
            result.links.append(target)
    context = {}
    for node in main.find_all(['h1', 'h2', 'h3', 'h4', 'h5', 'li', 'a', 'p', 'tr'])[:8000]:
        raw = programme_card_text(node, url)
        if not raw or len(raw) > 1500:
            continue
        if node.name.startswith('h'):
            context['heading'] = raw
            qualification = heading_qualification(raw)
            if qualification:
                context['qualification'] = qualification
            if re.match(r'faculty of|school of', raw, re.I):
                context['faculty'] = raw[:255]
                context['department'] = ''
            if re.match(r'department of', raw, re.I):
                context['department'] = raw[:255]
            campus = re.search(r'([A-Z][A-Za-z -]{2,40}) Campus', raw)
            if campus:
                context['campus'] = clean(campus.group(1))
        if node.name == 'tr':
            cells = [cell.get_text(' ', strip=True) for cell in node.find_all(['td', 'th'])]
            if len(cells) < 2:
                continue
            table = node.find_parent('table')
            headers = [cell.get_text(' ', strip=True).lower() for cell in table.find_all('tr')[0].find_all(['td', 'th'])]
            if cells == [cell.get_text(' ', strip=True) for cell in table.find_all('tr')[0].find_all(['td', 'th'])]:
                continue
            raw = cells[0]
            if len(cells) > 1 and cells[0].isdigit():
                raw = cells[1]
            local = dict(context)
            for header, value in zip(headers, cells):
                if header in ('degree', 'qualification', 'award'):
                    for _, qualifier, _ in QUALIFICATIONS:
                        if value.lower() == qualifier.lower():
                            local['qualification'] = qualifier
                            local['explicit_award'] = True
            snippets = '\n'.join(f'{header}: {value}' for header, value in zip(headers, cells))
            add_candidates(result, raw, local, snippets, url, allow_context=bool(local.get('explicit_award')))
        elif node.name in ('h1', 'h2', 'h3', 'h4', 'li', 'a'):
            if node.name == 'li' and node.find(['ul', 'ol']):
                continue
            # Bare names only count in a list/table under an explicit qualification heading.
            local = dict(context)
            explicit_list = list_qualification(node) if node.name == 'li' else ''
            if explicit_list:
                local['qualification'] = explicit_list
            if node.name.startswith('h'):
                local['qualification'] = ''
            add_candidates(result, raw, local, node.get_text('\n', strip=True), url, allow_context=bool(explicit_list))
    unique_titles = {candidate['title'] for candidate in result.candidates}
    if profile_page:
        result.candidates = []
        return result
    heading = clean(main.find('h1').get_text(' ', strip=True)) if main.find('h1') else ''
    generic_mba = bool(re.fullmatch(r'(?:[A-Za-z]+\s+){0,3}MBA|Master of Business Administration(?: Programme)?', heading, re.I))
    if not unique_titles and generic_mba and re.search(r'(?:entry|admission) requirements', full_text, re.I):
        fields = fields_from(full_text)
        modes = fields.pop('modes') or ['']
        result.candidates.extend([dict(title='MBA', qualification='MBA', level='masters', source_url=url, study_mode=mode, **fields) for mode in modes])
        unique_titles = {'MBA'}
    if not unique_titles and expected:
        expected_name = expected['title'][len(expected['qualification']):].strip()
        identity = lambda value: re.sub(r'[^a-z0-9]', '', value.lower())
        qualification_in_body = any(qualification == expected['qualification'] and re.search(r'(?<![A-Za-z])(?:' + expression + r')(?=\W|$)', full_text, re.I) for expression, qualification, _ in QUALIFICATIONS)
        if identity(heading) == identity(expected_name) and qualification_in_body:
            add_candidates(result, expected['title'], {}, full_text, url)
            unique_titles = {candidate['title'] for candidate in result.candidates}
    if len(unique_titles) == 1:
        detail_fields = fields_from(full_text)
        expanded = []
        for candidate in result.candidates:
            for key, value in detail_fields.items():
                if key != 'modes' and value and not candidate.get(key):
                    candidate[key] = value
            if not candidate['study_mode'] and detail_fields['modes']:
                expanded.extend([dict(candidate, study_mode=mode) for mode in detail_fields['modes']])
            else:
                expanded.append(candidate)
        result.candidates = expanded
    if not result.candidates and len(full_text) < 200 and had_scripts:
        result.issues.append('javascript_rendering_or_manual_source_required')
    result.links = list(dict.fromkeys(result.links))
    return deduplicate(result)


def deduplicate(result):
    unique = {}
    for candidate in result.candidates:
        campuses = [clean(value) for value in re.split(r'[,;]', candidate.get('campus', '')) if clean(value)]
        if len(campuses) > 1:
            related_modes = {other.get('study_mode', '') for other in result.candidates if other['title'] == candidate['title'] and other.get('campus') == candidate.get('campus')}
            if len(related_modes) > 1:
                result.issues.append('campus_mode_mapping_requires_review')
                continue
            if len(campuses) > 6:
                result.issues.append('ambiguous_campus_list_requires_review')
                continue
            for campus in campuses:
                copy = dict(candidate, campus=campus)
                key = (copy['title'].casefold(), campus.casefold(), copy.get('study_mode', ''), copy.get('entry_route', ''))
                unique[key] = copy
            continue
        key = (candidate['title'].casefold(), candidate.get('campus', '').casefold(), candidate.get('study_mode', ''), candidate.get('entry_route', ''))
        if key not in unique:
            unique[key] = candidate
        else:
            for field, value in candidate.items():
                if value and not unique[key].get(field):
                    unique[key][field] = value
    result.candidates = list(unique.values())
    return result


def extract_pdf(body, url):
    result = Extraction()
    reader = PdfReader(io.BytesIO(body), strict=False)
    if len(reader.pages) > 150 or reader.is_encrypted:
        result.issues.append('pdf_page_limit_or_encryption_requires_review')
        return result
    context = {}
    total = 0
    for page in reader.pages:
        text = (page.extract_text(extraction_mode='layout') or '').replace('\x00', '')
        total += len(text)
        if total > 1500000:
            result.issues.append('pdf_text_limit_requires_review')
            break
        for line in text.splitlines():
            line = line.strip()
            if not line:
                continue
            if re.match(r'faculty of|school of', line, re.I):
                context['faculty'] = clean(line)[:255]
            if re.match(r'department of', line, re.I):
                context['department'] = clean(line)[:255]
            qualifier = heading_qualification(line)
            if qualifier:
                context['qualification'] = qualifier
                context['heading'] = line
            columns = re.split(r'\s{2,}', line)
            raw = columns[0]
            if len(columns) > 1 and columns[0].rstrip('.').isdigit():
                raw = columns[1]
            local = dict(context)
            local['heading'] = ''  # PDF columns can interleave headings; do not propagate a neighbouring route into a row.
            for column in columns[1:]:
                for _, qualification, _ in QUALIFICATIONS:
                    if column.strip().casefold() == qualification.casefold():
                        local['qualification'], local['explicit_award'] = qualification, True
            add_candidates(result, raw, local, line, url, allow_context=bool(local.get('explicit_award')))
    if total < 100:
        result.issues.append('scanned_pdf_requires_ocr_review')
    return deduplicate(result)


def extract(document, expected=None):
    if document.body.startswith(b'%PDF-'):
        import json
        import os
        import subprocess
        import sys
        from django.conf import settings
        environment = {key: value for key, value in os.environ.items() if key.upper() in {'PATH', 'SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP'}}
        try:
            result = subprocess.run([sys.executable, '-m', 'programme_imports.pdf_worker'], input=document.body,
                                    stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=25,
                                    cwd=settings.BASE_DIR, env=environment,
                                    creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0)
            if result.returncode or len(result.stdout) > 4 * 1024 * 1024:
                return Extraction(issues=['pdf_parse_resource_limit_or_invalid_document'])
            data = json.loads(result.stdout)
            for candidate in data['candidates']:
                candidate['source_url'] = document.url
            return Extraction(**data)
        except (subprocess.TimeoutExpired, ValueError, OSError):
            return Extraction(issues=['pdf_parse_timeout_or_invalid_document'])
    if len(document.body) > 3 * 1024 * 1024:
        return Extraction(issues=['html_size_limit_requires_review'])
    return extract_html(document.body, document.url, expected=expected)
