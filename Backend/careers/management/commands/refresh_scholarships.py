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
- Every entry is VERIFIED and has a deadline stated on its official page
  (international schemes checked on VERIFIED_ON, Ghanaian ones on
  CHECKED_ON). Schemes with no published deadline are left out.
- After updating, the command removes every listing that isn't verified
  or has no deadline, so unconfirmed entries don't linger on the site.
  Use --dry-run to see what would change without saving.

Open/closing-soon/closed status is not stored, it's derived from these
dates on every read (careers/scholarship_status.py).

Run with: python manage.py refresh_scholarships
"""

from datetime import date

from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Q

from careers.models import Scholarship

VERIFIED_ON = date(2026, 9, 26)
# Ghanaian schemes checked on their official pages.
CHECKED_ON = date(2026, 10, 12)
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
            {'label': 'Interviews', 'when': 'March-April 2027'},
            {'label': 'Results announced', 'when': 'Mid-June 2027'},
            {'label': 'Deadline to hold an unconditional UK offer', 'date': '2027-07-08'},
            {'label': 'Studies begin', 'when': 'September/October 2027'},
        ],
        'application_steps': [
            "Choose three eligible one-year master's courses at UK universities.",
            'Complete the Chevening online application before the deadline.',
            'If shortlisted, attend an interview (March-April 2027).',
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
            "Apply through your country's national nominating agency, the Commission does not accept direct applications.",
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
            'earlier deadline, check with them.'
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
            'Maintenance allowance (£23,152 for 12 months at the 2026-27 rate; up to 4 years for a PhD)',
            'One economy return airfare',
            'Visa costs and the Immigration Health Surcharge',
            'Discretionary funding (e.g. academic development, family allowance, fieldwork)',
        ],
        'opening_date': date(2026, 9, 11),
        'deadline': date(2027, 1, 6),
        'deadline_note': 'Your deadline depends on your course, check the University of Cambridge Course Directory.',
        'deadline_rounds': [
            {'label': 'Courses with a December funding deadline', 'date': '2026-12-08'},
            {'label': 'Courses with a January funding deadline', 'date': '2027-01-06'},
        ],
        'important_dates': [
            {'label': 'Departmental ranking', 'when': 'December 2026 to February 2027'},
            {'label': 'Shortlisting results notified', 'date': '2027-03-08'},
            {'label': 'Interview panels', 'when': '22-23 March 2027'},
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
        'title': 'Knight-Hennessy Scholars: 2027 Cohort',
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
            'See the official "Information for Candidates: West Africa" document for age and degree requirements.',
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
        'title': 'African Leadership Academy: Class of 2027',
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
            'scholarship applications during late admissions, confirm with Ashesi before applying.'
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
    # Ghanaian scholarships, checked on official pages 12 October 2026.
    # Only schemes whose official notice states a deadline are listed.
    # ------------------------------------------------------------------
    {
        'title': 'GETFund Local Undergraduate Scholarship 2026/27',
        'provider': 'Ghana Education Trust Fund (GETFund)',
        'description': (
            'Government scholarship for Ghanaians studying a Diploma, HND or degree programme at a tertiary '
            'institution in Ghana for the 2026/27 academic year.'
        ),
        'education_level': 'Tertiary',
        'study_levels': ['diploma', 'hnd', 'undergraduate'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'destination_detail': 'Accredited tertiary institutions in Ghana',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': [
            'Be pursuing a Diploma, HND or degree programme in the 2026/27 academic year.',
            'Read the full eligibility rules on the GETFund Scholarship Portal before you apply.',
        ],
        'opening_date': date(2026, 10, 5),
        'deadline': date(2026, 11, 27),
        'application_steps': [
            'Go to the GETFund Scholarship Portal at scholarships.getfund.gov.gh.',
            'Fill in the online form and upload scanned copies of your supporting documents.',
            'Shortlisted applicants are contacted by GETFund after vetting.',
        ],
        'application_url': 'https://scholarships.getfund.gov.gh/',
        'official_website': 'https://getfund.gov.gh/',
        'source_url': 'https://getfund.gov.gh/news/getfund-opens-applications-for-2026-27-undergraduate-and-postgraduate-local-scholarships',
        'source_name': 'GETFund (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
        'is_featured': True,
    },
    {
        'title': 'GETFund Local Postgraduate Scholarship 2026/27',
        'provider': 'Ghana Education Trust Fund (GETFund)',
        'description': (
            "Government scholarship for Ghanaians studying a Master's or PhD programme at a tertiary institution "
            'in Ghana for the 2026/27 academic year.'
        ),
        'education_level': 'Postgraduate',
        'study_levels': ['masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'destination_detail': 'Accredited tertiary institutions in Ghana',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': [
            "Be pursuing a Master's or PhD programme in the 2026/27 academic year.",
            'Read the full eligibility rules on the GETFund Scholarship Portal before you apply.',
        ],
        'opening_date': date(2026, 10, 5),
        'deadline': date(2026, 11, 27),
        'application_steps': [
            'Go to the GETFund Scholarship Portal at scholarships.getfund.gov.gh.',
            'Fill in the online form and upload scanned copies of your supporting documents.',
            'Shortlisted applicants are contacted by GETFund after vetting.',
        ],
        'application_url': 'https://scholarships.getfund.gov.gh/',
        'official_website': 'https://getfund.gov.gh/',
        'source_url': 'https://getfund.gov.gh/news/getfund-opens-applications-for-2026-27-undergraduate-and-postgraduate-local-scholarships',
        'source_name': 'GETFund (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
        'is_featured': True,
    },
    {
        'title': 'GETFund Foreign Postgraduate Scholarship',
        'provider': 'Ghana Education Trust Fund (GETFund)',
        'description': 'Government scholarship for Ghanaian graduates to do postgraduate study at institutions abroad (2026/2027 cycle).',
        'education_level': 'Postgraduate',
        'study_levels': ['masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'other',
        'destination_detail': 'Institutions abroad',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': ['Read the full eligibility rules on the GETFund Scholarship Portal before you apply.'],
        'opening_date': date(2026, 4, 13),
        'deadline': date(2026, 4, 30),
        'application_steps': [
            'Apply through the GETFund Scholarship Portal at scholarships.getfund.gov.gh.',
            'Fill in the online form and upload your supporting documents.',
        ],
        'application_url': 'https://scholarships.getfund.gov.gh/',
        'official_website': 'https://getfund.gov.gh/',
        'source_url': 'https://getfund.gov.gh/news/getfund-opens-applications-for-2026-2027-postgraduate-foreign-scholarships',
        'source_name': 'GETFund (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': 'MTN Bright Scholarship',
        'provider': 'MTN Ghana Foundation',
        'description': (
            'Scholarships for Ghanaian students at public tertiary institutions, in vocational and technical '
            'training, and for teachers continuing their education (2026 cycle).'
        ),
        'education_level': 'Tertiary',
        'study_levels': ['undergraduate', 'tvet'],
        'fields_of_study': ['any'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'destination_detail': 'Public tertiary institutions in Ghana',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': [
            'Be Ghanaian, with good conduct and an excellent academic record.',
            'Be a continuing first-degree student at a public tertiary institution, a vocational or technical trainee, or a teacher studying a first or postgraduate STEM degree.',
        ],
        'funding_type': 'full',
        'benefits': ['Tuition', 'Accommodation', 'Stipend for books', 'A device for each beneficiary'],
        'deadline': date(2026, 5, 31),
        'application_steps': ['Apply on the MTN scholarship portal at scholarship.mtn.com.gh. No fees are charged.'],
        'application_url': 'https://scholarship.mtn.com.gh/',
        'official_website': 'https://scholarship.mtn.com.gh/',
        'source_url': 'https://mtn.com.gh/newsabout/mtn-ghana-foundation-reminds-prospective-bright-scholarship-applicants-of-may-31-2026-deadline-for-submission-of-applications/',
        'source_name': 'MTN Ghana (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': 'Local Tertiary Scholarship Scheme',
        'provider': 'Ghana Scholarships Authority',
        'description': 'Government scholarship for Ghanaians studying STEM-related courses or Law at public universities in Ghana (2026/2027 academic year).',
        'education_level': 'Tertiary',
        'study_levels': ['undergraduate'],
        'fields_of_study': ['stem', 'law'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'destination_detail': 'Public universities in Ghana',
        'eligible_nationality': 'Ghanaians resident in Ghana',
        'eligibility': [
            'Be a Ghanaian resident in Ghana.',
            'Have gained admission to a public university and be registered for your programme.',
            'Be studying a STEM-related course or Law.',
        ],
        'opening_date': date(2026, 4, 10),
        'deadline': date(2026, 5, 15),
        'application_steps': [
            'Create an account on apply.scholarships.gov.gh, fill in the form and upload your transcripts, admission letter and certificate.',
            'Sit the aptitude test on the scheduled date.',
            'If you qualify, attend a selection interview at your designated MMDA.',
        ],
        'application_url': 'https://apply.scholarships.gov.gh/',
        'official_website': 'https://scholarships.gov.gh/',
        'source_url': 'https://scholarships.gov.gh/opportunities/local-tertiary-scholarship-applications-for-20262027-academic-year',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': 'Saudi Arabia Government Scholarships for Ghanaians',
        'provider': 'Kingdom of Saudi Arabia, through the Ghana Scholarships Authority',
        'description': 'Scholarships to study at Saudi universities, announced to Ghanaians by the Ghana Scholarships Authority.',
        'study_levels': ['undergraduate', 'masters', 'phd'],
        'fields_of_study': ['business', 'engineering', 'medicine', 'education', 'other'],
        'provider_country': 'Saudi Arabia',
        'destination': 'asia',
        'destination_detail': 'University of Taif, University of Madinah, University of Jazan, University of Najran, University of Tabuk, Fahad Bin Sultan University',
        'eligible_nationality': 'Ghanaians resident in Ghana',
        'eligibility': [
            'Be a Ghanaian citizen resident in Ghana.',
            'Have a genuine birth certificate and a passport.',
            'Fields offered: Technology Management, Business Management, Islamic Economics, Marketing, Engineering, Technology, Medicine, Education and Architecture.',
        ],
        'opening_date': date(2026, 9, 28),
        'deadline': date(2026, 10, 28),
        'application_steps': [
            'Apply on the Study in Saudi website (studyinsaudi.sa).',
            'Submit evidence of your application on the Ghana Scholarships Authority portal (apply.scholarships.gov.gh).',
        ],
        'application_url': 'https://studyinsaudi.sa/en',
        'official_website': 'https://scholarships.gov.gh/',
        'source_url': 'https://scholarships.gov.gh/opportunities/scholarship-oppurtunities-in-the-kingdom-of-saudi-arabia',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
        'is_featured': True,
    },
    {
        'title': 'Joint Algeria/Ghana Government Scholarship Awards 2026/2027',
        'provider': 'Government of Algeria and Ghana Scholarships Authority',
        'description': 'Bachelor, vocational/technical, Imam training and Islamic Studies master\'s scholarships tenable in Algeria. Successful candidates first do one year of French.',
        'education_level': 'Tertiary',
        'study_levels': ['undergraduate', 'tvet', 'masters'],
        'fields_of_study': ['stem', 'computer_science', 'medicine', 'agriculture', 'engineering', 'other'],
        'provider_country': 'Algeria',
        'destination': 'africa',
        'destination_detail': 'Algeria',
        'eligible_nationality': 'Ghanaians resident in Ghana',
        'eligibility': [
            'Be a Ghanaian citizen resident in Ghana.',
            'Have completed SHS with 2025 results and an aggregate of not more than 13.',
            'Be not more than 23 years old.',
            'Have a genuine birth certificate and a passport.',
        ],
        'deadline': date(2026, 9, 21),
        'application_steps': [
            'Create an account on scholarships.gov.gh and register under "Algerian Government Scholarship".',
            'Print the form and submit it with your WASSCE result slips, birth certificate and transcript to the Ghana Scholarships Authority, P.O. Box M75, Accra, or email apply@scholarships.gov.gh.',
        ],
        'application_url': 'https://apply.scholarships.gov.gh/',
        'official_website': 'https://scholarships.gov.gh/',
        'source_url': 'https://scholarships.gov.gh/opportunities/the-joint-algeriaghana-government-scholarship-awards-for-the-20262027-academic-year-tenable-in-algeria',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': '"World in Serbia" Scholarship Programme 2026/2027',
        'provider': 'Government of Serbia, through the Ghana Scholarships Authority',
        'description': 'Scholarships for Ghanaians to study at accredited public institutions in Serbia.',
        'study_levels': ['undergraduate', 'masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'Serbia',
        'destination': 'europe',
        'destination_detail': 'Accredited public institutions in Serbia',
        'eligible_nationality': 'Ghanaian citizens',
        'eligibility': [
            'Be a Ghanaian citizen.',
            'Meet the academic requirements for your chosen programme.',
            'Meet all health and documentation requirements.',
            'Be nominated through the national selection process.',
        ],
        'deadline': date(2026, 6, 26),
        'application_steps': [
            'Complete the online form and the signed application and medical examination forms.',
            'Email the scanned documents to worldinserbia@prosveta.gov.rs and send a copy to the Ghana Scholarships Authority, P.O. Box M75, Accra.',
        ],
        'official_website': 'https://scholarships.gov.gh/',
        'source_url': 'https://scholarships.gov.gh/opportunities/scholarship-opportunity-in-the-republic-of-serbia',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': 'Hungarian Government Scholarships 2026/2027 (Stipendium Hungaricum)',
        'provider': 'Government of Hungary, through the Ghana Scholarships Authority',
        'description': "Undergraduate, master's and doctoral scholarships tenable in Hungary under the educational exchange programme.",
        'study_levels': ['undergraduate', 'masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'Hungary',
        'destination': 'europe',
        'destination_detail': 'Hungary',
        'eligible_nationality': 'Ghanaians resident in Ghana',
        'eligibility': [
            'Be a Ghanaian citizen resident in Ghana.',
            'Undergraduate: recent WASSCE aggregate between 6 and 15, and not above 23 years old.',
            "Master's/PhD: a degree in a relevant field; not more than 35 for master's or 45 for PhD.",
        ],
        'deadline': date(2026, 1, 16),
        'application_steps': [
            'Apply online at stipendiumhungaricum.hu/apply.',
            'Send copies of your certificates, results, birth certificate, passport and the online application printout to the Registrar of Scholarships, P.O. Box M75, Accra.',
        ],
        'application_url': 'https://stipendiumhungaricum.hu/apply/',
        'official_website': 'https://scholarships.gov.gh/',
        'source_url': 'https://scholarships.gov.gh/opportunities/offer-of-scholarships-by-the-government-of-hungary-under-the-educational-exchange-programme-tenable-in-hungary',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': 'Mauritius-Africa Scholarship Scheme 2026/2027',
        'provider': 'Government of Mauritius, through the Ghana Scholarships Authority',
        'description': 'Scholarships for full-time study at public institutions in Mauritius, from diploma and degree to PhD.',
        'study_levels': ['diploma', 'undergraduate', 'masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'Mauritius',
        'destination': 'africa',
        'destination_detail': 'Public institutions in Mauritius',
        'eligible_nationality': 'Ghanaians resident in Ghana',
        'eligibility': [
            'Be a Ghanaian citizen resident in Ghana.',
            'Undergraduate: at least 18 and under 26 on 1 January 2027.',
            'MPhil/PhD: under 40 on 1 January 2027, with a proposed supervisor in Mauritius.',
        ],
        'deadline': date(2026, 3, 5),
        'application_steps': [
            'Apply to a public institution in Mauritius and get a conditional offer or proof of application.',
            'Submit that proof on the Ghana Scholarships Authority portal (apply.scholarships.gov.gh).',
        ],
        'application_url': 'https://apply.scholarships.gov.gh/',
        'official_website': 'https://scholarships.gov.gh/',
        'source_url': 'https://scholarships.gov.gh/opportunities/the-mauritius-africa-scholarship-scheme-20262027-academic-year',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': 'Chinese Government Scholarship for Ghanaians 2026/2027',
        'provider': 'Government of China (CSC), through the Ghana Scholarships Authority',
        'description': "Master's and PhD scholarships at universities in China.",
        'education_level': 'Postgraduate',
        'study_levels': ['masters', 'phd'],
        'fields_of_study': ['any'],
        'provider_country': 'China',
        'destination': 'asia',
        'destination_detail': 'Universities in China',
        'eligible_nationality': 'Ghanaians resident in Ghana',
        'eligibility': [
            'Be a Ghanaian citizen resident in Ghana and medically fit.',
            "Master's: a first degree of at least Second Class Upper; not older than 35.",
            "PhD: at least Second Class Upper plus a relevant master's degree; not older than 40.",
        ],
        'deadline': date(2025, 11, 30),
        'deadline_note': 'Online application to the CSC (Type A, agency number 2881) closes 30 November 2025.',
        'important_dates': [{'label': 'Hard copy to the Ghana Scholarships Secretariat', 'date': '2025-12-18'}],
        'application_steps': [
            'Apply online through the Chinese Scholarship Council system, choosing Type A and agency number 2881.',
            'Submit a hard copy with your documents to the Registrar, Ghana Scholarships Secretariat, P.O. Box M75, Accra.',
        ],
        'official_website': 'https://scholarships.gov.gh/',
        'source_url': 'https://scholarships.gov.gh/opportunities/chinese-government-scholarship-awards-to-ghanaian-students-for-20262027-academic-year',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': 'Australia Awards Scholarships 2027',
        'provider': 'Australian Government (Australia Awards Africa)',
        'description': "Fully funded master's degree scholarships for the 2027 academic year, open to eligible African candidates including Ghanaians.",
        'education_level': 'Postgraduate',
        'study_levels': ['masters'],
        'fields_of_study': ['any'],
        'provider_country': 'Australia',
        'destination': 'other',
        'destination_detail': 'Australia',
        'eligible_nationality': 'Eligible African countries, including Ghana',
        'eligibility': ['See australiaawardsafrica.org for the full eligibility rules.'],
        'funding_type': 'full',
        'deadline': date(2026, 4, 30),
        'application_steps': [
            'Apply online at australiaawardsafrica.org.',
            'Submit evidence of your application on the Ghana Scholarships Authority portal (apply.scholarships.gov.gh).',
        ],
        'application_url': 'https://www.australiaawardsafrica.org/',
        'official_website': 'https://www.australiaawardsafrica.org/',
        'source_url': 'https://scholarships.gov.gh/opportunities/australian-awards-scholarship-2027',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': 'Learn Africa Programme for African Women 2026-2027',
        'provider': 'Fundación Mujeres por África, through the Ghana Scholarships Authority',
        'description': 'A postgraduate scholarship programme for African women, announced to Ghanaians by the Ghana Scholarships Authority.',
        'education_level': 'Postgraduate',
        'study_levels': ['masters'],
        'fields_of_study': ['any'],
        'provider_country': 'Spain',
        'eligible_nationality': 'Ghanaian women',
        'eligibility': [
            'Be a Ghanaian woman.',
            'Hold at least a university diploma or degree.',
            'Meet the requirements of your chosen course.',
        ],
        'opening_date': date(2026, 4, 1),
        'deadline': date(2026, 4, 19),
        'application_steps': [
            'Apply online at mujeresporafrica.es.',
            'Submit evidence of your application on the Ghana Scholarships Authority portal (apply.scholarships.gov.gh).',
        ],
        'application_url': 'https://mujeresporafrica.es/en/programme-learn-africa-2026/',
        'official_website': 'https://mujeresporafrica.es/',
        'source_url': 'https://scholarships.gov.gh/opportunities/2027-learn-africa-program-for-african-women',
        'source_name': 'Ghana Scholarships Authority (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
    },
    {
        'title': "UGBS Scholars' Scholarship 2026/2027",
        'provider': 'University of Ghana Business School',
        'description': 'Financial support for exceptional BSc Business Administration students at UGBS who come from disadvantaged backgrounds.',
        'education_level': 'Undergraduate',
        'study_levels': ['undergraduate'],
        'fields_of_study': ['business'],
        'provider_country': 'Ghana',
        'destination': 'ghana',
        'destination_detail': 'University of Ghana Business School, Legon (main campus)',
        'eligibility': [
            'Be a UGBS student on the BSc Business Administration programme.',
            'Be a continuing student (Level 200 and up) with a CGPA of 3.0 or better.',
            'Show that your family income cannot cover most or all of your education costs.',
        ],
        'deadline': date(2026, 7, 29),
        'deadline_note': 'Closes at 3:00 pm. The signed declaration form must reach the Students Financial Aid Office by the same deadline.',
        'application_steps': [
            "On the UG Financial Aid website, choose Scholarships, then UGBS Scholars' Scholarship.",
            'Fill in the online form and write the required essays.',
            'Print the declaration form and hand it in at the Students Financial Aid Office.',
        ],
        'application_url': 'https://www.ug.edu.gh/financialaid/node/62',
        'official_website': 'https://www.ug.edu.gh/financialaid/',
        'source_url': 'https://www.ug.edu.gh/financialaid/node/63',
        'source_name': 'University of Ghana (official website)',
        'verification_status': VERIFIED,
        'last_verified_at': CHECKED_ON,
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

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Show what would change without saving anything.')

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        created_count = 0
        updated_count = 0
        with transaction.atomic():
            for entry in SCHOLARSHIPS:
                values = {**DEFAULTS, **{k: v for k, v in entry.items() if k != 'title'}}
                _, created = Scholarship.objects.update_or_create(title=entry['title'], defaults=values)
                if created:
                    created_count += 1
                else:
                    updated_count += 1

            # Anything still unverified, or with no deadline at all, comes off the hub.
            stale = Scholarship.objects.filter(
                ~Q(verification_status=VERIFIED) | (Q(deadline__isnull=True) & Q(deadline_rounds=[]))
            )
            removed = sorted(stale.values_list('title', flat=True))
            stale.delete()

            for title in removed:
                self.stdout.write(f'  removed: {title}')
            self.stdout.write(
                f'Scholarships created: {created_count}, updated: {updated_count}, removed: {len(removed)} '
                f'(total: {Scholarship.objects.count()})'
            )
            if dry_run:
                transaction.set_rollback(True)
                self.stdout.write('Dry run: nothing was saved.')
