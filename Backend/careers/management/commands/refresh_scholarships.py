"""
Refreshes the Scholarship table with real, officially-sourced opportunities
for Ghanaian students, as structured data (levels, fields, destination,
funding, dates, benefits, official links) for the Scholarship Hub.

Keyed on title (update_or_create), so re-running after re-checking a
provider's official page updates the listing in place.

Verification rules followed here:
- Every fact comes from the provider's own official page, listed in
  source_url. Nothing is copied from third-party scholarship blogs.
- Anything the official page doesn't state is left empty (the site shows
  "Not currently published" / "See official website"), never guessed.
- VERIFIED entries were re-checked on their official pages on
  VERIFIED_ON. Entries carried over from earlier research (August 2026)
  that could not be re-checked this time are marked needs_verification
  with no last_verified_at, so the site labels them honestly.

Open/closing-soon/closed status is not stored — it's derived from these
dates on every read (careers/scholarship_status.py).

Run with: python manage.py refresh_scholarships
"""

from datetime import date

from django.core.management.base import BaseCommand

from careers.models import Scholarship

VERIFIED_ON = date(2026, 9, 26)
VERIFIED = Scholarship.VerificationStatus.VERIFIED
NEEDS_VERIFICATION = Scholarship.VerificationStatus.NEEDS_VERIFICATION

SCHOLARSHIPS = [
    # ------------------------------------------------------------------
    # Re-verified on official pages, 26 September 2026
    # ------------------------------------------------------------------
    {
        'title': 'Chevening Scholarships 2027/28',
        'provider': 'UK Foreign, Commonwealth & Development Office (Chevening)',
        'description': (
            "The UK government's global scholarship programme for future leaders, funding a one-year master's "
            'degree at a UK university. Chevening describes its scholarships as fully funded; see the official '
            'website for exactly what is covered.'
        ),
        'education_level': 'Postgraduate',
        'study_levels': ['masters'],
        'fields_of_study': ['any'],
        'provider_country': 'United Kingdom',
        'destination': 'uk',
        'destination_detail': "UK universities (one-year master's)",
        'eligible_nationality': 'Citizens of Chevening-eligible countries, including Ghana',
        'eligibility': [
            'Be a citizen of a Chevening-eligible country (Ghana is eligible).',
            "Have at least two years' work experience (2,800 hours) after completing your undergraduate degree.",
            "Hold an undergraduate degree that qualifies you for a UK master's programme, completed at least two years before the application deadline.",
            'Apply to three different eligible UK university courses and hold an unconditional offer from one of them by 8 July 2027.',
            'Commit to returning to your home country for at least two years after the scholarship ends.',
        ],
        'funding_type': 'full',
        'benefits': [],
        'opening_date': date(2026, 8, 4),
        'deadline': date(2026, 10, 6),
        'deadline_note': '11:00 UTC',
        'important_dates': [
            {'label': 'Shortlisted candidates announced', 'when': 'Mid-February 2027'},
            {'label': 'Interviews', 'when': 'March–April 2027'},
            {'label': 'Results announced', 'when': 'Mid-June 2027'},
            {'label': 'Deadline to hold an unconditional UK offer', 'date': '2027-07-08'},
            {'label': 'Studies begin', 'when': 'September/October 2027'},
        ],
        'application_steps': [
            "Choose three eligible one-year master's courses at UK universities.",
            'Complete the Chevening online application before the deadline.',
            'If shortlisted, attend an interview (March–April 2027).',
            'Secure an unconditional offer from one of your chosen courses by 8 July 2027.',
        ],
        'application_url': 'https://www.chevening.org/apply/',
        'official_website': 'https://www.chevening.org/scholarship/ghana/',
        'source_url': 'https://www.chevening.org/scholarships/application-timeline/',
        'source_name': 'Chevening (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': VERIFIED_ON,
        'is_featured': True,
    },
    {
        'title': "Commonwealth Master's Scholarships 2027/28",
        'provider': 'Commonwealth Scholarship Commission in the UK',
        'description': (
            "Scholarships for candidates from low and middle income Commonwealth countries, including Ghana, to "
            "study a full-time taught master's degree at a UK university."
        ),
        'education_level': 'Postgraduate',
        'study_levels': ['masters'],
        'fields_of_study': ['any'],
        'provider_country': 'United Kingdom',
        'destination': 'uk',
        'destination_detail': "UK universities (full-time taught master's)",
        'eligible_nationality': 'Citizens or refugees of eligible Commonwealth countries, permanently resident in one (Ghana is eligible)',
        'eligibility': [
            'Be a citizen of, or refugee from, an eligible Commonwealth country, and permanently resident in one.',
            'Hold a first degree of at least upper second-class (2:1) honours standard by September 2027.',
            'Be unable to afford to study in the UK without this scholarship.',
            "Apply through your country's national nominating agency — the Commission does not accept direct applications.",
        ],
        'funding_type': 'full',
        'benefits': [
            'Approved airfare from your home country to the UK and back',
            'Full tuition fees',
            'Stipend of £1,712 per month (£2,000 per month in the London metropolitan area)',
            'Study travel grant',
            'Child allowance, where applicable',
        ],
        'opening_date': None,
        'deadline': date(2026, 10, 20),
        'deadline_note': (
            "16:00 BST on the Commission's application system. Ghana's national nominating agency may set an "
            'earlier deadline — check with them.'
        ),
        'important_dates': [
            {'label': 'Nominating agencies submit nominations', 'when': 'By December 2026'},
            {'label': 'Outcome of applications', 'when': 'By July 2027'},
            {'label': 'Studies begin', 'when': 'September/October 2027'},
        ],
        'application_steps': [
            "Identify Ghana's nominating agency from the Commission's official list and check its own deadline and requirements.",
            "Complete the application on the Commission's online application system.",
            'Submit through the nominating agency, which nominates candidates to the Commission.',
        ],
        'application_url': 'https://portal.csccentralonline.org.uk/application',
        'official_website': 'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/',
        'source_url': 'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/',
        'source_name': 'Commonwealth Scholarship Commission in the UK (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': VERIFIED_ON,
        'is_featured': True,
    },
    {
        'title': 'Gates Cambridge Scholarship 2027/28',
        'provider': 'Gates Cambridge Trust, University of Cambridge',
        'description': (
            'Full-cost scholarships for outstanding applicants from outside the UK to pursue a postgraduate '
            'degree in any subject at the University of Cambridge. About two-thirds of awards are for PhD study.'
        ),
        'education_level': 'Postgraduate',
        'study_levels': ['masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'United Kingdom',
        'destination': 'uk',
        'destination_detail': 'University of Cambridge',
        'eligible_nationality': 'Citizens of any country outside the UK',
        'eligibility': [
            'Be a citizen of a country outside the UK.',
            'Apply for a full-time postgraduate course at the University of Cambridge and tick the Gates Cambridge box in that application.',
            "Apply by your course's University funding deadline (8 December 2026 or 6 January 2027, depending on the course).",
        ],
        'funding_type': 'full',
        'benefits': [
            'University Composition Fee',
            'Maintenance allowance (£23,152 for 12 months at the 2026–27 rate; up to 4 years for a PhD)',
            'One economy return airfare',
            'Visa costs and the Immigration Health Surcharge',
            'Discretionary funding (e.g. academic development, family allowance, fieldwork)',
        ],
        'opening_date': date(2026, 9, 11),
        'deadline': date(2027, 1, 6),
        'deadline_note': 'Your deadline depends on your course — check the University of Cambridge Course Directory.',
        'deadline_rounds': [
            {'label': 'Courses with a December funding deadline', 'date': '2026-12-08'},
            {'label': 'Courses with a January funding deadline', 'date': '2027-01-06'},
        ],
        'important_dates': [
            {'label': 'Departmental ranking', 'when': 'December 2026 – February 2027'},
            {'label': 'Shortlisting results notified', 'date': '2027-03-08'},
            {'label': 'Interview panels', 'when': '22–23 March 2027'},
            {'label': 'Scholarships offered', 'when': 'Early April 2027'},
        ],
        'application_steps': [
            'Find your course in the University of Cambridge Course Directory and note its funding deadline.',
            "Apply for the course through the University's graduate application, including the Gates Cambridge section.",
            "Submit before your course's funding deadline.",
        ],
        'application_url': 'https://www.gatescambridge.org/apply/how-to-apply/',
        'official_website': 'https://www.gatescambridge.org/',
        'source_url': 'https://www.gatescambridge.org/apply/timeline/',
        'source_name': 'Gates Cambridge (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': VERIFIED_ON,
    },
    {
        'title': 'Knight-Hennessy Scholars — 2027 Cohort',
        'provider': 'Knight-Hennessy Scholars, Stanford University',
        'description': (
            'A graduate scholarship programme at Stanford University open to citizens and residents of all '
            'countries, for most full-time graduate degrees.'
        ),
        'education_level': 'Postgraduate',
        'study_levels': ['masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'United States',
        'destination': 'usa',
        'destination_detail': 'Stanford University',
        'eligible_nationality': 'Citizens and residents of all countries',
        'eligibility': [
            'Citizens and residents of all countries are encouraged to apply.',
            "Earned your bachelor's degree in January 2020 or later (January 2018 or later with military service).",
            'Apply to an eligible full-time Stanford graduate programme (e.g. MA, MS, MBA, MD, JD, MPP, PhD).',
        ],
        'funding_type': 'full',
        'benefits': [
            'Tuition for up to three years, depending on degree length',
            'Stipend for living and academic expenses',
            'Travel stipend for one annual trip to and from Stanford',
        ],
        'opening_date': None,
        'deadline': date(2026, 10, 6),
        'deadline_note': '1:00 pm Pacific Time',
        'important_dates': [
            {
                'label': 'Stanford graduate programme application',
                'when': "By the earlier of your programme's own deadline or 1 December 2026",
            },
        ],
        'application_steps': [
            'Submit the Knight-Hennessy Scholars application by 6 October 2026.',
            'Separately apply to your Stanford graduate degree programme by its deadline (no later than 1 December 2026).',
        ],
        'application_url': 'https://apply.knight-hennessy.stanford.edu/apply/',
        'official_website': 'https://knight-hennessy.stanford.edu/',
        'source_url': 'https://knight-hennessy.stanford.edu/admission/preparing-your-applications/application-deadlines',
        'source_name': 'Knight-Hennessy Scholars (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': VERIFIED_ON,
    },
    {
        'title': 'Lester B. Pearson International Scholarship (September 2027 entry)',
        'provider': 'University of Toronto',
        'description': (
            'Scholarships for exceptional international secondary-school students to begin an undergraduate '
            'degree at the University of Toronto. Students must be nominated by their school.'
        ),
        'education_level': 'Undergraduate',
        'study_levels': ['undergraduate'],
        'fields_of_study': ['any'],
        'provider_country': 'Canada',
        'destination': 'canada',
        'destination_detail': 'University of Toronto',
        'eligible_nationality': 'International students who need a study permit to study in Canada',
        'eligibility': [
            'Be an international student who requires a study permit.',
            'Be in your final year of senior secondary school in 2026/2027, or have graduated no earlier than June 2026.',
            'Be nominated by your school (each school can nominate one student per year).',
            'Apply to at least one University of Toronto undergraduate programme starting September 2027.',
        ],
        'funding_type': 'full',
        'benefits': ['Tuition', 'Books', 'Incidental fees', 'Full residence support for four years'],
        'opening_date': None,
        'deadline': date(2026, 10, 16),
        'deadline_note': 'Deadline to apply for admission to U of T. Your school must nominate you by 9 October 2026.',
        'important_dates': [
            {'label': 'School nomination deadline', 'date': '2026-10-09'},
            {'label': 'Admission application deadline', 'date': '2026-10-16'},
            {'label': 'Pearson Scholarship application deadline', 'date': '2026-11-06'},
        ],
        'application_steps': [
            'Ask your school to nominate you for the Pearson Scholarship by 9 October 2026.',
            'Apply for admission to a University of Toronto undergraduate programme by 16 October 2026.',
            'Complete the Pearson Scholarship application and required documents by 6 November 2026.',
        ],
        'application_url': 'https://future.utoronto.ca/pearson-scholarships',
        'official_website': 'https://future.utoronto.ca/pearson-scholarships',
        'source_url': 'https://future.utoronto.ca/pearson-scholarships',
        'source_name': 'University of Toronto (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': VERIFIED_ON,
    },
    {
        'title': 'Rhodes Scholarship for West Africa (2027 cohort)',
        'provider': 'Rhodes Trust, University of Oxford',
        'description': (
            'Three Rhodes Scholarships each year for students from West African countries, including Ghana, '
            'for postgraduate study at the University of Oxford. See the official information for candidates '
            'for age, degree requirements, and what the scholarship covers.'
        ),
        'education_level': 'Postgraduate',
        'study_levels': ['masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'United Kingdom',
        'destination': 'uk',
        'destination_detail': 'University of Oxford',
        'eligible_nationality': 'Citizens of eligible West African countries, including Ghana',
        'eligibility': [
            'Be from an eligible West African country (Ghana is eligible).',
            'See the official "Information for Candidates — West Africa" document for age and degree requirements.',
        ],
        'funding_type': 'not_specified',
        'benefits': [],
        'opening_date': date(2026, 6, 1),
        'deadline': date(2026, 8, 27),
        'deadline_note': '23:59 GMT. References were due by 3 September 2026.',
        'important_dates': [],
        'application_steps': [],
        'application_url': 'https://www.rhodeshouse.ox.ac.uk/scholarships/applications/west-africa/',
        'official_website': 'https://www.rhodeshouse.ox.ac.uk/scholarships/applications/west-africa/',
        'source_url': 'https://www.rhodeshouse.ox.ac.uk/scholarships/applications/west-africa/',
        'source_name': 'Rhodes Trust (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': VERIFIED_ON,
    },
    {
        'title': 'African Leadership Academy — Class of 2027',
        'provider': 'African Leadership Academy',
        'description': (
            'A two-year pre-university diploma programme for young Africans. ALA reports that 97% of its students '
            'receive financial assistance, with aid decided after admission based on family means.'
        ),
        'education_level': 'SHS',
        'study_levels': ['shs'],
        'fields_of_study': ['any'],
        'provider_country': 'South Africa',
        'destination': 'africa',
        'destination_detail': 'African Leadership Academy, Johannesburg',
        'eligible_nationality': '',
        'eligibility': [
            'Born on or after 1 September 2007.',
            'Apply for the two-year diploma programme; financial aid is determined after admission based on family means.',
        ],
        'funding_type': 'partial',
        'benefits': ['Need-based financial assistance (amount decided after admission)'],
        'opening_date': None,
        'deadline': date(2027, 1, 15),
        'deadline_note': '',
        'deadline_rounds': [
            {'label': 'Early Decision', 'date': '2026-10-15'},
            {'label': 'Regular Decision', 'date': '2027-01-15'},
        ],
        'important_dates': [],
        'application_steps': [
            'Apply online for Early Decision (15 October 2026) or Regular Decision (15 January 2027).',
            'If admitted, complete the financial aid process with ALA.',
        ],
        'application_url': 'https://www.africanleadershipacademy.org/apply/',
        'official_website': 'https://www.africanleadershipacademy.org/',
        'source_url': 'https://www.africanleadershipacademy.org/apply/',
        'source_name': 'African Leadership Academy (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': VERIFIED_ON,
    },
    {
        'title': 'Mastercard Foundation Scholars Program at Ashesi University',
        'provider': 'Mastercard Foundation / Ashesi University',
        'description': (
            'One of the most comprehensive scholarships at Ashesi University in Ghana. Applicants do not apply for '
            "it directly: Ashesi's Admissions and Financial Aid Office decides which award an applicant may "
            'receive from their general scholarship application.'
        ),
        'education_level': 'Tertiary',
        'study_levels': ['undergraduate'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'destination_detail': 'Ashesi University, Berekuso',
        'eligible_nationality': '',
        # The earlier free-text summary couldn't be re-confirmed on Ashesi's page.
        'eligibility_criteria': None,
        'eligibility': [
            "Apply to Ashesi and complete Ashesi's general scholarship application.",
            'Ashesi decides which scholarship award you may receive; you cannot choose this award yourself.',
        ],
        'funding_type': 'full',
        'benefits': ['All fees', 'Room and board', 'Learning resources', 'Transition and career support'],
        'opening_date': None,
        'deadline': date(2026, 11, 16),
        'deadline_note': (
            "Ashesi's January 2027 intake application deadline (11:59:59 pm GMT). Ashesi does not accept "
            'scholarship applications during late admissions — confirm with Ashesi before applying.'
        ),
        'important_dates': [{'label': 'Studies begin (January intake)', 'date': '2027-01-11'}],
        'application_steps': [
            'Apply to Ashesi through the official admissions portal.',
            'Complete the general scholarship/financial aid application as part of your application.',
        ],
        'application_url': 'https://admissions.ashesi.edu.gh/',
        'official_website': 'https://ashesi.edu.gh/the-mastercard-foundation-scholars-programme/',
        'source_url': 'https://admissions.ashesi.edu.gh/courses/course/257-first-year-student',
        'source_name': 'Ashesi University (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': VERIFIED_ON,
        'is_featured': True,
    },
    # ------------------------------------------------------------------
    # Carried over from August 2026 research — NOT re-verified this time
    # (official site unreachable or not re-checked). Shown as "Needs
    # verification". Dates are the 2026 cycle's; past ones read as closed.
    # ------------------------------------------------------------------
    {
        'title': 'MTN Bright Scholarship',
        'provider': 'MTN Ghana Foundation',
        'description': 'Scholarships for Ghanaian students at public tertiary institutions and in technical/vocational training.',
        'education_level': 'Tertiary',
        'study_levels': ['undergraduate', 'tvet'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': [],
        'funding_type': 'not_specified',
        'benefits': [],
        'deadline': date(2026, 5, 31),
        'application_url': 'https://scholarship.mtn.com.gh/',
        'official_website': 'https://scholarship.mtn.com.gh/',
        'source_url': 'https://scholarship.mtn.com.gh/',
        'source_name': 'MTN Ghana Foundation (official website)',
        'verification_status': NEEDS_VERIFICATION,
    },
    {
        'title': 'GNPC Foundation Scholarship',
        'provider': 'Ghana National Petroleum Corporation (GNPC) Foundation',
        'description': 'Undergraduate and postgraduate scholarships for Ghanaian students at accredited tertiary institutions.',
        'education_level': 'Tertiary',
        'study_levels': ['undergraduate', 'masters'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': [],
        'funding_type': 'not_specified',
        'benefits': [],
        'deadline': None,
        'application_url': 'https://www.gnpcfoundation.org',
        'official_website': 'https://www.gnpcfoundation.org',
        'source_url': 'https://www.gnpcfoundation.org',
        'source_name': 'GNPC Foundation (official website)',
        'verification_status': NEEDS_VERIFICATION,
    },
    {
        'title': 'Ghana Gas 2026 Local Scholarship Programme',
        'provider': 'Ghana National Gas Company (Ghana Gas)',
        'description': 'Scholarships for Ghanaian diploma and undergraduate students at accredited tertiary institutions in Ghana.',
        'education_level': 'Tertiary',
        'study_levels': ['diploma', 'undergraduate'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': [],
        'funding_type': 'not_specified',
        'benefits': [],
        'opening_date': date(2026, 7, 15),
        'deadline': date(2026, 8, 15),
        'application_url': 'https://scholarship.ghanagas.com.gh/',
        'official_website': 'https://scholarship.ghanagas.com.gh/',
        'source_url': 'https://scholarship.ghanagas.com.gh/',
        'source_name': 'Ghana Gas (official website)',
        'verification_status': NEEDS_VERIFICATION,
    },
    {
        'title': 'GETFund Local Tertiary Scholarship',
        'provider': 'Ghana Education Trust Fund (GETFund)',
        'description': 'Scholarships for Ghanaian students in diploma, HND, degree, and postgraduate programmes at accredited Ghanaian universities.',
        'education_level': 'Tertiary',
        'study_levels': ['diploma', 'hnd', 'undergraduate', 'masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': [],
        'funding_type': 'not_specified',
        'benefits': [],
        'opening_date': date(2026, 1, 20),
        'deadline': date(2026, 2, 20),
        'application_url': 'https://www.getfund.gov.gh/scholarships/how-to-apply',
        'official_website': 'https://www.getfund.gov.gh/scholarships/how-to-apply',
        'source_url': 'https://www.getfund.gov.gh/scholarships/how-to-apply',
        'source_name': 'GETFund (official website)',
        'verification_status': NEEDS_VERIFICATION,
    },
    {
        'title': 'GETFund Foreign Postgraduate Scholarship',
        'provider': 'Ghana Education Trust Fund (GETFund)',
        'description': 'Scholarships for Ghanaians admitted to recognised foreign postgraduate programmes in fields linked to national development priorities.',
        'education_level': 'Postgraduate',
        'study_levels': ['masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'other',
        'destination_detail': 'Recognised universities abroad',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': [],
        'funding_type': 'not_specified',
        'benefits': [],
        'opening_date': date(2026, 4, 13),
        'deadline': date(2026, 4, 30),
        'application_url': 'https://www.getfund.gov.gh/scholarships/how-to-apply',
        'official_website': 'https://www.getfund.gov.gh/scholarships/how-to-apply',
        'source_url': 'https://www.getfund.gov.gh/scholarships/how-to-apply',
        'source_name': 'GETFund (official website)',
        'verification_status': NEEDS_VERIFICATION,
    },
    {
        'title': 'GREAT Scholarships — University of Manchester Award',
        'provider': 'British Council / University of Manchester',
        'description': "An award toward tuition for Ghanaian nationals starting a one-year taught master's at the University of Manchester.",
        'education_level': 'Postgraduate',
        'study_levels': ['masters'],
        'fields_of_study': ['any'],
        'provider_country': 'United Kingdom',
        'destination': 'uk',
        'destination_detail': 'University of Manchester',
        'eligible_nationality': 'Ghanaian nationals',
        'eligibility': [],
        'funding_type': 'partial',
        'benefits': [],
        'deadline': date(2026, 4, 23),
        'application_url': 'https://study-uk.britishcouncil.org/scholarships-funding/great-scholarships/ghana',
        'official_website': 'https://study-uk.britishcouncil.org/scholarships-funding/great-scholarships/ghana',
        'source_url': 'https://study-uk.britishcouncil.org/scholarships-funding/great-scholarships/ghana',
        'source_name': 'British Council Study UK (official website)',
        'verification_status': NEEDS_VERIFICATION,
    },
    {
        'title': 'Local Tertiary Scholarship Scheme',
        'provider': 'Ghana Scholarships Authority',
        'description': 'Government scholarships for Ghanaian students admitted to accredited local tertiary institutions.',
        'education_level': 'Tertiary',
        'study_levels': ['undergraduate', 'masters'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'eligible_nationality': 'Ghanaian citizens with a valid Ghana Card',
        'eligibility': [],
        'funding_type': 'not_specified',
        'benefits': [],
        'deadline': date(2026, 5, 20),
        'application_url': 'https://apply.scholarships.gov.gh/',
        'official_website': 'https://scholarships.gov.gh/opportunities',
        'source_url': 'https://scholarships.gov.gh/opportunities',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': NEEDS_VERIFICATION,
    },
    {
        'title': "Konson Aid Girls' STEM Scholarship",
        'provider': 'Konson Aid',
        'description': 'Support for girls in JHS from rural and underserved districts who show strong academic potential and financial need.',
        'education_level': 'JHS',
        'study_levels': ['jhs'],
        'fields_of_study': ['stem'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'eligible_nationality': '',
        'eligibility': [],
        'funding_type': 'not_specified',
        'benefits': [],
        'deadline': None,
        'is_rolling': True,
        'application_url': 'https://konsonaid.org/scholarship/',
        'official_website': 'https://konsonaid.org/scholarship/',
        'source_url': 'https://konsonaid.org/scholarship/',
        'source_name': 'Konson Aid (official website)',
        'verification_status': NEEDS_VERIFICATION,
    },
    {
        # Originally seeded by accounts.seed_ghana_data.
        'title': 'CAMFED Ghana Secondary School Bursary',
        'provider': 'Campaign for Female Education (CAMFED) Ghana',
        'description': 'Support for girls from marginalised, low-income rural households to complete secondary school.',
        'education_level': 'SHS',
        'study_levels': ['shs'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'eligible_nationality': '',
        'eligibility': [],
        'funding_type': 'not_specified',
        'benefits': [],
        'deadline': None,
        'application_url': '',
        'official_website': 'https://camfed.org/',
        'source_url': 'https://camfed.org/',
        'source_name': 'CAMFED (official website)',
        'verification_status': NEEDS_VERIFICATION,
    },
]

# Every structured field this command owns. Anything a listing doesn't
# specify is reset to its empty value, so re-running never leaves a stale
# fact behind from an earlier version of the entry.
DEFAULTS = {
    'provider': None,
    'description': '',
    'education_level': None,
    'study_levels': [],
    'fields_of_study': [],
    'provider_country': '',
    'destination': '',
    'destination_detail': '',
    'eligible_nationality': '',
    'eligibility': [],
    'funding_type': Scholarship.FundingType.NOT_SPECIFIED,
    'benefits': [],
    'opening_date': None,
    'deadline': None,
    'deadline_note': '',
    'deadline_rounds': [],
    'is_rolling': False,
    'important_dates': [],
    'application_steps': [],
    'application_url': '',
    'official_website': '',
    'source_url': None,
    'source_name': '',
    'verification_status': NEEDS_VERIFICATION,
    'last_verified_at': None,
    'is_featured': False,
}


class Command(BaseCommand):
    help = 'Refreshes officially-sourced scholarship listings (structured data) for the Scholarship Hub. Safe to re-run.'

    def handle(self, *args, **options):
        created_count = 0
        updated_count = 0
        for entry in SCHOLARSHIPS:
            values = {**DEFAULTS, **{k: v for k, v in entry.items() if k != 'title'}}
            _, created = Scholarship.objects.update_or_create(title=entry['title'], defaults=values)
            if created:
                created_count += 1
            else:
                updated_count += 1

        self.stdout.write(
            f'Scholarships created: {created_count}, updated: {updated_count} '
            f'(total: {Scholarship.objects.count()})'
        )
