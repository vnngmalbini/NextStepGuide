"""
Seeds the CareerPath fields that Frontend/src/pages/CareerQuiz.jsx
recommends. The quiz scores answers using Holland's RIASEC model, then
cross-walks the strongest interest type to one of five existing field buckets
(TECH/PEOPLE/CREATIVE/BUSINESS/PRACTICAL). Each bucket can hold several career
paths (e.g. PRACTICAL covers engineering, architecture/planning/surveying, and
natural resources) so a result opens up the full range of tertiary fields that
fit it. For each path this seeds:
- real institutions (accounts.seed_ghana_data) linked to the field,
- the scholarships in our data that genuinely target that field,
- specific Career roles within the field (what the quiz results screen
  counts and lists as "careers to consider"),
- real Course programmes at real institutions that lead into those careers
  (what the quiz results screen lists as "courses you can study"), so a
  young person can go from "you're a TECH person" all the way to "here's
  the actual degree, at this actual university, for this actual job" and
  read more about each one, without this app inventing anything.

Institution links use the exact names already seeded by
accounts.seed_ghana_data (run that first) and are limited to associations
verified via each institution's own site/Wikipedia (August 2026). KNUST
course subject requirements and 2024/2025 cut-off aggregates come from
KNUST's official undergraduate entry-requirements guide; cut-offs are a
guide only and youths are still pointed to the admissions portal for the
current cycle.

Run with: python manage.py seed_career_paths (after seed_ghana_data and
refresh_scholarships).
"""

from django.core.management.base import BaseCommand

from accounts.models import Institution
from careers.models import Career, CareerPath, Course, Scholarship
from careers.management.commands.knust_undergraduate_programs import match_knust_program

CAREER_PATHS = [
    {
        'trait': CareerPath.Trait.TECH,
        'title': 'Technology & Computing Careers',
        'description': (
            'Software engineering, data science, cybersecurity, and AI-related roles for people who enjoy '
            'logical thinking and solving complex technical problems.'
        ),
        'qualification_required': "Bachelor's degree in Computer Science, Computer Engineering, IT, or related field",
        'institutions': [
            'Kwame Nkrumah University of Science and Technology',
            'Ashesi University',
        ],
        'scholarships': [
            'MTN Bright Scholarship',
            "Konson Aid Girls' STEM Scholarship",
        ],
        'careers': [
            {
                'title': 'Software Engineer',
                'summary': 'Designs, builds, and maintains the applications and systems software people and businesses rely on.',
                'day_to_day': 'Writes and tests code, fixes bugs, reviews teammates’ work, and works with designers and product teams to ship features.',
            },
            {
                'title': 'Data Analyst',
                'summary': 'Turns raw data into insights and reports that guide an organisation’s decisions.',
                'day_to_day': 'Cleans datasets, builds dashboards and reports, and explains what the numbers mean to non-technical colleagues.',
            },
            {
                'title': 'Cybersecurity Analyst',
                'summary': 'Protects an organisation’s systems, networks, and data from digital threats and breaches.',
                'day_to_day': 'Monitors systems for suspicious activity, tests defences, and responds to security incidents.',
            },
            {
                'title': 'IT Support Specialist',
                'summary': 'Keeps computers, networks, and software running smoothly for an organisation’s staff.',
                'day_to_day': 'Troubleshoots hardware and software problems, sets up equipment, and answers staff tech questions.',
            },
            {
                'title': 'UI/UX Designer',
                'summary': 'Designs how digital products look, feel, and work for the people who use them.',
                'day_to_day': 'Sketches and tests app/website layouts, talks to users about what confuses them, and works closely with developers.',
            },
            {
                'title': 'Mobile App Developer',
                'summary': 'Builds the apps that run on phones and tablets, from idea through to app-store release.',
                'day_to_day': 'Writes and tests app code, fixes crashes reported by users, and ships updates.',
            },
            {
                'title': 'Network Engineer',
                'summary': 'Designs, installs, and maintains the networks that connect computers, servers, and devices.',
                'day_to_day': 'Configures routers and switches, monitors network performance, and resolves connectivity issues.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Computer Science',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Covers programming, data structures and algorithms, databases, and software systems design.',
                'entry_requirements': 'WASSCE credit passes (A1-C6) in English, Core Mathematics, Elective Mathematics, and Science; confirm the current cut-off aggregate on KNUST’s admissions page.',
                'related_careers': ['Software Engineer', 'Data Analyst', 'Mobile App Developer'],
            },
            {
                'title': 'BSc Computer Science',
                'institution': 'Ashesi University',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'A liberal-arts-grounded computer science degree with a strong software engineering and ethics focus.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Science/Elective Mathematics; apply directly through Ashesi’s admissions office for current requirements.',
                'related_careers': ['Software Engineer', 'Mobile App Developer', 'UI/UX Designer'],
            },
            {
                'title': 'BSc Computer Engineering',
                'institution': 'Ashesi University',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Combines computer science with electronics and hardware systems design.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Elective Mathematics, and Physics; confirm current requirements with Ashesi admissions.',
                'related_careers': ['Software Engineer', 'Network Engineer'],
            },
            {
                'title': 'BSc Information Technology',
                'institution': 'Ghana Communication Technology University',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Focuses on applying computing and networked systems to real organisational and communication needs.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Science; confirm the current cut-off with GCTU admissions.',
                'related_careers': ['IT Support Specialist', 'Network Engineer', 'Data Analyst'],
            },
            {
                'title': 'BSc Telecommunications Engineering',
                'institution': 'Ghana Communication Technology University',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Covers the design and maintenance of the networks and infrastructure that carry voice, data, and internet traffic.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Elective Mathematics, and Physics; confirm current requirements with GCTU admissions.',
                'related_careers': ['Network Engineer', 'Cybersecurity Analyst'],
            },
            {
                'title': 'HND Computer Science',
                'institution': 'Kumasi Technical University',
                'level': Course.Level.HND,
                'duration': '3 years',
                'description': 'A hands-on, practice-focused route into programming and IT support roles.',
                'entry_requirements': 'WASSCE credit passes in English, Mathematics, and Science, or a relevant HND-entry qualification; confirm current requirements with the university.',
                'related_careers': ['IT Support Specialist', 'Software Engineer'],
            },
            {
                'title': 'HND Computer Science',
                'institution': 'Accra Technical University',
                'level': Course.Level.HND,
                'duration': '3 years',
                'description': 'A hands-on, practice-focused route into programming and IT support roles.',
                'entry_requirements': 'WASSCE credit passes in English, Mathematics, and Science, or a relevant HND-entry qualification; confirm current requirements with the university.',
                'related_careers': ['IT Support Specialist', 'Software Engineer'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.PEOPLE,
        'title': 'Healthcare, Education & Social Services',
        'description': (
            'Healthcare, teaching, counselling, and community/social work roles for people driven to '
            'support and uplift others.'
        ),
        'qualification_required': "Bachelor's degree in Medicine, Nursing, Education, Social Work, or related field",
        'institutions': [
            'University of Ghana',
            'University of Health and Allied Sciences',
            'University of Education, Winneba',
        ],
        'scholarships': [],
        'careers': [
            {
                'title': 'Medical Doctor',
                'summary': 'Diagnoses and treats illness and injury in hospitals, clinics, and communities.',
                'day_to_day': 'Examines patients, orders and reads test results, prescribes treatment, and works alongside nurses and specialists.',
            },
            {
                'title': 'Registered Nurse',
                'summary': 'Provides direct patient care, monitoring, and support in hospitals, clinics, and communities.',
                'day_to_day': 'Checks vital signs, administers medication, supports patients and families, and coordinates with doctors.',
            },
            {
                'title': 'Midwife',
                'summary': 'Cares for women and babies through pregnancy, childbirth, and the period after delivery.',
                'day_to_day': 'Monitors pregnancies, supports mothers during labour and delivery, and advises on newborn and postnatal care.',
            },
            {
                'title': 'Basic School Teacher',
                'summary': 'Teaches and mentors children through their early years of education.',
                'day_to_day': 'Plans lessons, teaches classes, marks work, and tracks each pupil’s progress.',
            },
            {
                'title': 'Guidance Counsellor',
                'summary': 'Helps students navigate academic, career, and personal challenges.',
                'day_to_day': 'Meets one-on-one with students, runs career-guidance sessions, and refers students to further support when needed.',
            },
            {
                'title': 'Community / Social Worker',
                'summary': 'Supports vulnerable individuals and families to access services and resources.',
                'day_to_day': 'Visits households, assesses needs, connects people to health/education/welfare services, and follows up over time.',
            },
            {
                'title': 'Pharmacist',
                'summary': 'Dispenses medicines and advises patients and health workers on their safe use.',
                'day_to_day': 'Reviews prescriptions, counsels patients on medication use, and manages pharmacy stock.',
            },
        ],
        'courses': [
            {
                'title': 'MBChB (Doctor of Medicine and Surgery)',
                'institution': 'University of Ghana',
                'level': Course.Level.BACHELORS,
                'duration': '6 years',
                'description': 'The professional degree that qualifies graduates to practise as medical doctors, taught at the University of Ghana Medical School.',
                'entry_requirements': 'Strong WASSCE credit passes in English, Core Mathematics, Chemistry, Biology, and Physics; confirm the current cut-off aggregate and any entrance exam with UG admissions.',
                'related_careers': ['Medical Doctor'],
            },
            {
                'title': 'MBChB (Doctor of Medicine and Surgery)',
                'institution': 'University of Health and Allied Sciences',
                'level': Course.Level.BACHELORS,
                'duration': '6 years',
                'description': 'A medical degree with a strong community and public-health orientation, reflecting UHAS’s focus on underserved areas.',
                'entry_requirements': 'Strong WASSCE credit passes in English, Core Mathematics, Chemistry, Biology, and Physics; confirm current requirements with UHAS admissions.',
                'related_careers': ['Medical Doctor'],
            },
            {
                'title': 'BSc Nursing',
                'institution': 'University of Health and Allied Sciences',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Prepares graduates for professional nursing practice across hospital and community settings.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Chemistry, and Biology; confirm current requirements with UHAS admissions.',
                'related_careers': ['Registered Nurse'],
            },
            {
                'title': 'BSc Nursing',
                'institution': 'University of Ghana',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'A university-level nursing degree combining clinical training with research and leadership skills.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Chemistry, and Biology; confirm current requirements with UG admissions.',
                'related_careers': ['Registered Nurse'],
            },
            {
                'title': 'Certificate in General Nursing',
                'institution': 'Korle Bu Nursing and Midwifery Training College',
                'level': Course.Level.CERTIFICATE,
                'duration': '3 years',
                'description': 'A direct, practice-based route into registered general nursing, regulated by the Nursing and Midwifery Council of Ghana.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Integrated Science, and one other science subject; confirm current requirements with the college.',
                'related_careers': ['Registered Nurse'],
            },
            {
                'title': 'Diploma in Midwifery',
                'institution': 'Nurses and Midwifery Training College, Tamale',
                'level': Course.Level.DIPLOMA,
                'duration': '3 years',
                'description': 'Trains students to safely support women through pregnancy, birth, and postnatal care.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Integrated Science, and Biology; confirm current requirements with the college.',
                'related_careers': ['Midwife'],
            },
            {
                'title': 'Bachelor of Education (Basic Education)',
                'institution': 'University of Education, Winneba',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Trains graduates to teach at the basic (primary/JHS) level, covering child development, teaching methods, and classroom practice.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Science/Social Studies; confirm current requirements with UEW admissions.',
                'related_careers': ['Basic School Teacher', 'Guidance Counsellor'],
            },
            {
                'title': 'Bachelor of Education (Basic Education)',
                'institution': 'Akropong Presbyterian College of Education',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'A college of education programme (affiliated with a mentoring university) training basic-school teachers, including a supervised teaching practicum.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Science/Social Studies; confirm current requirements with the college.',
                'related_careers': ['Basic School Teacher'],
            },
            {
                'title': 'BA Social Work',
                'institution': 'University of Ghana',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Trains graduates to support individuals, families, and communities facing hardship, through casework and community programmes.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Social Studies/a related elective; confirm current requirements with UG admissions.',
                'related_careers': ['Community / Social Worker', 'Guidance Counsellor'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.CREATIVE,
        'title': 'Arts, Media & Design Careers',
        'description': (
            'Design, media production, writing, and fine/industrial arts roles for people who think '
            'imaginatively and enjoy creating.'
        ),
        'qualification_required': "Bachelor's degree or diploma in Fine Art, Communication Design, or a related field",
        'institutions': [
            'Kwame Nkrumah University of Science and Technology',
        ],
        'scholarships': [],
        'careers': [
            {
                'title': 'Graphic Designer',
                'summary': 'Creates visual concepts and designs for print, digital, and brand media.',
                'day_to_day': 'Designs logos, posters, and layouts for clients, and revises work based on feedback.',
            },
            {
                'title': 'Fashion Designer',
                'summary': 'Designs and creates clothing and accessories, from sketch to finished garment.',
                'day_to_day': 'Sketches designs, selects fabrics, works with tailors/pattern-makers, and oversees production.',
            },
            {
                'title': 'Film & TV Producer / Videographer',
                'summary': 'Plans, shoots, and produces video content for film, TV, and online audiences.',
                'day_to_day': 'Plans shoots, operates cameras, directs talent, and edits footage into a finished piece.',
            },
            {
                'title': 'Journalist / Broadcaster',
                'summary': 'Researches, writes, and presents news and stories across print, radio, TV, and online media.',
                'day_to_day': 'Researches stories, interviews sources, writes or records reports, and meets publishing deadlines.',
            },
            {
                'title': 'Fine Artist',
                'summary': 'Creates original paintings, sculpture, and other visual artwork.',
                'day_to_day': 'Develops a personal body of work, exhibits or sells pieces, and may take on commissions.',
            },
            {
                'title': 'Photographer',
                'summary': 'Captures and edits images for commercial, editorial, or artistic use.',
                'day_to_day': 'Plans and shoots sessions, edits images, and manages client bookings and delivery.',
            },
        ],
        'courses': [
            {
                'title': 'BFA Painting and Sculpture',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'A fine art degree developing technical skill and a personal artistic practice, taught in KNUST’s College of Art and Built Environment.',
                'entry_requirements': 'WASSCE credit passes in English and Mathematics, plus a portfolio/studio-based assessment; confirm current requirements with KNUST admissions.',
                'related_careers': ['Fine Artist'],
            },
            {
                'title': 'BA Communication Design',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Covers graphic design, branding, illustration, and digital media design.',
                'entry_requirements': 'WASSCE credit passes in English and Mathematics, plus a portfolio/studio-based assessment; confirm current requirements with KNUST admissions.',
                'related_careers': ['Graphic Designer', 'Photographer'],
            },
            {
                'title': 'BA Integrated Rural Art and Industry',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Combines craft, textiles, and small-scale industrial design skills with an enterprise focus.',
                'entry_requirements': 'WASSCE credit passes in English and Mathematics, plus a portfolio/studio-based assessment; confirm current requirements with KNUST admissions.',
                'related_careers': ['Fashion Designer'],
            },
            {
                'title': 'HND Fashion Design and Textiles',
                'institution': 'Accra Technical University',
                'level': Course.Level.HND,
                'duration': '3 years',
                'description': 'A practice-based route into garment construction, pattern-making, and textile design.',
                'entry_requirements': 'WASSCE credit passes in English, Mathematics, and a relevant elective, or a relevant HND-entry qualification; confirm current requirements with the university.',
                'related_careers': ['Fashion Designer'],
            },
            {
                'title': 'HND Graphic Design',
                'institution': 'Takoradi Technical University',
                'level': Course.Level.HND,
                'duration': '3 years',
                'description': 'A practice-based route into visual design for print and digital media.',
                'entry_requirements': 'WASSCE credit passes in English, Mathematics, and a relevant elective, or a relevant HND-entry qualification; confirm current requirements with the university.',
                'related_careers': ['Graphic Designer'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.BUSINESS,
        'title': 'Business, Finance & Entrepreneurship',
        'description': (
            'Entrepreneurship, business management, finance, and marketing roles for people motivated by '
            'leading, organizing, and building.'
        ),
        'qualification_required': "Bachelor's degree in Business Administration, Finance, Economics, or related field",
        'institutions': [
            'University of Ghana',
            'Ghana Institute of Management and Public Administration',
        ],
        'scholarships': [],
        'careers': [
            {
                'title': 'Accountant',
                'summary': 'Prepares, checks, and audits financial records for businesses and organisations.',
                'day_to_day': 'Records transactions, prepares financial statements, and ensures accounts comply with regulations.',
            },
            {
                'title': 'Entrepreneur / Business Owner',
                'summary': 'Starts and runs a business, managing risk, cash flow, and growth.',
                'day_to_day': 'Makes day-to-day operating decisions, manages staff and suppliers, and plans for growth or funding.',
            },
            {
                'title': 'Marketing Officer',
                'summary': 'Plans and runs campaigns that promote products, services, or brands.',
                'day_to_day': 'Plans campaigns, creates content, tracks results, and coordinates with sales teams.',
            },
            {
                'title': 'Bank / Finance Officer',
                'summary': 'Manages accounts, loans, and financial services for banking or finance customers.',
                'day_to_day': 'Processes transactions, assesses loan applications, and advises customers on financial products.',
            },
            {
                'title': 'Human Resource Officer',
                'summary': 'Manages recruitment, staff welfare, and workplace policy for an organisation.',
                'day_to_day': 'Recruits and onboards staff, handles workplace issues, and manages HR records and policy.',
            },
            {
                'title': 'Project / Operations Manager',
                'summary': 'Plans and coordinates the people, budget, and timeline behind a project or business unit.',
                'day_to_day': 'Sets timelines and budgets, coordinates teams, and tracks progress against goals.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Business Administration',
                'institution': 'University of Ghana',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'A broad business degree covering management, marketing, finance, and operations, taught at the UG Business School.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Social Studies/a related elective; confirm current requirements with UG admissions.',
                'related_careers': ['Entrepreneur / Business Owner', 'Project / Operations Manager', 'Marketing Officer'],
            },
            {
                'title': 'BSc Accounting',
                'institution': 'Ghana Institute of Management and Public Administration',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Prepares graduates for professional accounting practice and further certification (e.g. ICAG, ACCA).',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and a business-related elective; confirm current requirements with GIMPA admissions.',
                'related_careers': ['Accountant'],
            },
            {
                'title': 'BSc Banking and Finance',
                'institution': 'University of Professional Studies, Accra',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Focuses on banking operations, financial markets, and investment analysis.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and a business/economics-related elective; confirm current requirements with UPSA admissions.',
                'related_careers': ['Bank / Finance Officer'],
            },
            {
                'title': 'BSc Human Resource Management',
                'institution': 'Ghana Institute of Management and Public Administration',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Covers recruitment, organisational behaviour, labour law, and workplace policy.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and a related elective; confirm current requirements with GIMPA admissions.',
                'related_careers': ['Human Resource Officer'],
            },
            {
                'title': 'HND Marketing',
                'institution': 'Accra Technical University',
                'level': Course.Level.HND,
                'duration': '3 years',
                'description': 'A practice-based route into marketing, sales, and brand management.',
                'entry_requirements': 'WASSCE credit passes in English, Mathematics, and a related elective, or a relevant HND-entry qualification; confirm current requirements with the university.',
                'related_careers': ['Marketing Officer'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.PRACTICAL,
        'title': 'Engineering, Construction & Agriculture',
        'description': (
            'Engineering, construction trades, and agricultural careers for people who like hands-on, '
            'practical work building and fixing real things.'
        ),
        'qualification_required': "Bachelor's degree/HND in Engineering, Agriculture, or a technical trade",
        'institutions': [
            'University of Mines and Technology',
            'Kumasi Technical University',
            'Kwame Nkrumah University of Science and Technology',
        ],
        'scholarships': [
            'GNPC Foundation Scholarship',
            'Ghana Gas 2026 Local Scholarship Programme',
        ],
        'careers': [
            {
                'title': 'Civil Engineer',
                'summary': 'Designs and oversees the construction of roads, buildings, and infrastructure.',
                'day_to_day': 'Prepares designs and drawings, checks site work for safety and quality, and coordinates with contractors.',
            },
            {
                'title': 'Mining Engineer',
                'summary': 'Plans and manages the safe, efficient extraction of minerals from the earth.',
                'day_to_day': 'Plans mine layouts, monitors safety and equipment, and works with geologists on-site.',
            },
            {
                'title': 'Electrical Engineer',
                'summary': 'Designs, installs, and maintains electrical systems and equipment.',
                'day_to_day': 'Designs circuits and power systems, tests equipment, and troubleshoots faults.',
            },
            {
                'title': 'Agricultural Extension Officer',
                'summary': 'Advises farmers on techniques to improve crop yields, livestock health, and sustainability.',
                'day_to_day': 'Visits farms, demonstrates techniques, and connects farmers with resources and markets.',
            },
            {
                'title': 'Building / Construction Technician',
                'summary': 'Supervises and carries out on-site construction and building work.',
                'day_to_day': 'Reads building plans, supervises workers on-site, and checks work meets safety and quality standards.',
            },
            {
                'title': 'Mechanical Engineer / Fitter',
                'summary': 'Designs, builds, and maintains machines and mechanical systems.',
                'day_to_day': 'Diagnoses mechanical faults, maintains and repairs equipment, and may design new mechanical parts.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Civil Engineering',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Covers structural design, construction materials, and infrastructure engineering.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Elective Mathematics, and Physics; confirm the current cut-off aggregate with KNUST admissions.',
                'related_careers': ['Civil Engineer', 'Building / Construction Technician'],
            },
            {
                'title': 'BSc Agriculture',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Covers crop and livestock science, agricultural economics, and extension methods, taught in KNUST’s College of Agriculture and Natural Resources.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Chemistry, and Biology; confirm current requirements with KNUST admissions.',
                'related_careers': ['Agricultural Extension Officer'],
            },
            {
                'title': 'BSc Mining Engineering',
                'institution': 'University of Mines and Technology',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Trains engineers to plan and manage mineral extraction safely and efficiently.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Elective Mathematics, Physics, and Chemistry; confirm the current cut-off aggregate with UMaT admissions.',
                'related_careers': ['Mining Engineer'],
            },
            {
                'title': 'BSc Electrical and Electronic Engineering',
                'institution': 'University of Mines and Technology',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Covers power systems, electronics, and control systems engineering.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, Elective Mathematics, and Physics; confirm current requirements with UMaT admissions.',
                'related_careers': ['Electrical Engineer'],
            },
            {
                'title': 'HND Civil Engineering',
                'institution': 'Kumasi Technical University',
                'level': Course.Level.HND,
                'duration': '3 years',
                'description': 'A practice-based route into site supervision, surveying, and construction management.',
                'entry_requirements': 'WASSCE credit passes in English, Mathematics, and Physical/Integrated Science, or a relevant HND-entry qualification; confirm current requirements with the university.',
                'related_careers': ['Building / Construction Technician', 'Civil Engineer'],
            },
            {
                'title': 'HND Mechanical Engineering',
                'institution': 'Takoradi Technical University',
                'level': Course.Level.HND,
                'duration': '3 years',
                'description': 'A practice-based route into machine maintenance, fabrication, and mechanical systems.',
                'entry_requirements': 'WASSCE credit passes in English, Mathematics, and Physical/Integrated Science, or a relevant HND-entry qualification; confirm current requirements with the university.',
                'related_careers': ['Mechanical Engineer / Fitter'],
            },
        ],
    },
]

# ---------------------------------------------------------------------------
# Additional career paths within the same 5 quiz trait buckets, so a quiz
# result opens up several tertiary fields instead of just one. Programme
# names and WASSCE subject requirements below are taken from KNUST's
# official "Entry Requirements and Guidelines for Selecting an Undergraduate
# Programme" (Admission_Requirement.pdf) and, for Architectural Technology,
# Kumasi Technical University's own programme page (fbne.kstu.edu.gh). Every
# KNUST programme also requires credit passes in the three core subjects
# (English Language, Mathematics, Integrated Science). 2024/2025 cut-off
# aggregates from the same guide are applied after each KNUST course is
# saved and remain a guide only.
# ---------------------------------------------------------------------------
KNUST = 'Kwame Nkrumah University of Science and Technology'
KNUST_CONFIRM = (
    ' Per KNUST’s official undergraduate entry-requirements guide '
    '(2024/2025 cut-off aggregates are a guide only); confirm current '
    'requirements with KNUST admissions.'
)
KNUST_CORE = 'WASSCE credit passes in English, Core Mathematics, and Integrated Science, plus '
KNUST_CORE_WITH_SOCIAL_STUDIES = (
    'WASSCE credit passes in English, Core Mathematics, Integrated Science, and Social Studies, plus '
)
ENGINEERING_CORE = KNUST_CORE + 'Physics, Elective Mathematics, and Chemistry'
TECHNICAL_ALTERNATIVES = (
    KNUST_CORE + 'Physics, Elective Mathematics, and one of Chemistry, Metalwork, Auto Mechanics, Applied '
    'Electricity, Technical Drawing, Building Construction, or Woodwork (applicants without Chemistry need at '
    'least B3 in Integrated Science).'
)
HEALTH_SCIENCE_CORE = KNUST_CORE + 'Biology, Chemistry, and Physics or Elective Mathematics.'

ADDITIONAL_CAREER_PATHS = [
    {
        'trait': CareerPath.Trait.TECH,
        'title': 'Mathematics, Statistics & Actuarial Science',
        'description': (
            'Careers built on numbers, patterns, and data: statistics, actuarial work, data science, and '
            'mathematical research.'
        ),
        'qualification_required': "Bachelor's degree in Mathematics, Statistics, Actuarial Science, or a related field",
        'institutions': [KNUST],
        'scholarships': [],
        'careers': [
            {
                'title': 'Statistician',
                'summary': 'Collects, analyses, and interprets data to answer questions for governments, businesses, and researchers.',
                'day_to_day': 'Designs surveys and studies, cleans and analyses data with statistical software, and explains findings in reports.',
            },
            {
                'title': 'Actuary',
                'summary': 'Uses mathematics and statistics to measure and manage financial risk, especially in insurance and pensions.',
                'day_to_day': 'Builds models to price insurance products and estimate future claims, and advises companies on risk.',
            },
            {
                'title': 'Data Scientist',
                'summary': 'Uses statistics, programming, and machine learning to find patterns in large datasets and build predictive tools.',
                'day_to_day': 'Prepares data, builds and tests models, and turns results into recommendations for decision-makers.',
            },
            {
                'title': 'Risk Analyst',
                'summary': 'Identifies and measures the financial and operational risks an organisation faces.',
                'day_to_day': 'Analyses financial data, models possible losses, and recommends ways to reduce risk.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Mathematics',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers pure and applied mathematics, including calculus, algebra, and mathematical modelling.',
                'entry_requirements': KNUST_CORE + 'Elective Mathematics, Physics, and Chemistry or Biology.' + KNUST_CONFIRM,
                'related_careers': ['Statistician', 'Data Scientist'],
            },
            {
                'title': 'BSc Statistics',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers probability, statistical methods, data analysis, and survey design.',
                'entry_requirements': KNUST_CORE + 'Elective Mathematics and any two other elective subjects.' + KNUST_CONFIRM,
                'related_careers': ['Statistician', 'Data Scientist', 'Risk Analyst'],
            },
            {
                'title': 'BSc Actuarial Science',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Applies mathematics and statistics to insurance, pensions, and financial risk.',
                'entry_requirements': KNUST_CORE + 'Elective Mathematics and any two other elective subjects.' + KNUST_CONFIRM,
                'related_careers': ['Actuary', 'Risk Analyst'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.TECH,
        'title': 'Physical Sciences & Climate',
        'description': (
            'Careers in chemistry, laboratory science, and weather and climate science for people who enjoy '
            'investigating how the physical world works.'
        ),
        'qualification_required': "Bachelor's degree in Chemistry, Laboratory Technology, Meteorology, or a related science",
        'institutions': [KNUST],
        'scholarships': [],
        'careers': [
            {
                'title': 'Chemist / Laboratory Analyst',
                'summary': 'Studies and tests substances to check their quality, safety, and composition in industry, health, and research.',
                'day_to_day': 'Runs laboratory tests and experiments, operates analytical instruments, and records and reports results.',
            },
            {
                'title': 'Science Laboratory Technologist',
                'summary': 'Prepares, runs, and maintains the laboratories where scientific testing and teaching take place.',
                'day_to_day': 'Sets up experiments, prepares samples and reagents, maintains equipment, and follows safety procedures.',
            },
            {
                'title': 'Meteorologist / Climate Scientist',
                'summary': 'Studies the atmosphere to forecast the weather and understand how the climate is changing.',
                'day_to_day': 'Analyses weather-station and satellite data, runs forecast models, and prepares forecasts and climate reports.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Chemistry',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers organic, inorganic, physical, and analytical chemistry with substantial laboratory work.',
                'entry_requirements': KNUST_CORE + 'Chemistry, Physics, and Elective Mathematics or Biology.' + KNUST_CONFIRM,
                'related_careers': ['Chemist / Laboratory Analyst'],
            },
            {
                'title': 'BSc Science Laboratory Technology',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Trains laboratory professionals in scientific techniques, instrumentation, and laboratory management.',
                'entry_requirements': KNUST_CORE + 'Chemistry, Biology or Agricultural Science, and Physics or Elective Mathematics.' + KNUST_CONFIRM,
                'related_careers': ['Science Laboratory Technologist', 'Chemist / Laboratory Analyst'],
            },
            {
                'title': 'BSc Meteorology and Climate Science',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers atmospheric physics, weather forecasting, and climate science.',
                'entry_requirements': KNUST_CORE + 'Elective Mathematics, Physics, and Chemistry or Electronics.' + KNUST_CONFIRM,
                'related_careers': ['Meteorologist / Climate Scientist'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.PRACTICAL,
        'title': 'Specialised Engineering',
        'description': (
            'Chemical, petroleum, biomedical, aerospace, automobile, marine, materials, and other specialised '
            'engineering careers for people who like applying maths and science to real machines and systems.'
        ),
        'qualification_required': "Bachelor's degree in the relevant engineering discipline",
        'institutions': [KNUST],
        'scholarships': [],
        'careers': [
            {
                'title': 'Chemical Engineer',
                'summary': 'Designs and runs the processes that turn raw materials into products such as fuels, food, medicines, and chemicals.',
                'day_to_day': 'Designs and improves production processes, monitors plant operations, and solves safety and efficiency problems.',
            },
            {
                'title': 'Petroleum Engineer',
                'summary': 'Plans how oil and gas are found and extracted safely and efficiently.',
                'day_to_day': 'Analyses reservoir data, plans drilling and production, and monitors well performance.',
            },
            {
                'title': 'Geological Engineer',
                'summary': 'Applies geology to engineering projects such as mining, foundations, tunnels, and groundwater.',
                'day_to_day': 'Studies rocks and soils on site, assesses ground conditions and hazards, and advises engineering and mining teams.',
            },
            {
                'title': 'Biomedical Engineer',
                'summary': 'Designs, maintains, and improves medical equipment and technology used in healthcare.',
                'day_to_day': 'Installs, tests, and repairs hospital equipment, and works with clinicians on medical devices.',
            },
            {
                'title': 'Aerospace Engineer',
                'summary': 'Designs, tests, and maintains aircraft and related systems.',
                'day_to_day': 'Works on aircraft structures, engines, and systems, runs tests and analyses, and supports maintenance.',
            },
            {
                'title': 'Automobile Engineer',
                'summary': 'Designs, tests, and maintains motor vehicles and their systems.',
                'day_to_day': 'Diagnoses vehicle faults, works on engines and electronics, and improves vehicle performance and safety.',
            },
            {
                'title': 'Marine Engineer',
                'summary': 'Designs, operates, and maintains the engines and systems on ships and other marine vessels.',
                'day_to_day': 'Maintains propulsion and on-board systems, oversees repairs, and ensures vessels meet safety standards.',
            },
            {
                'title': 'Materials / Metallurgical Engineer',
                'summary': 'Develops and tests metals and other materials, and the processes used to extract and shape them.',
                'day_to_day': 'Tests material properties, investigates failures, and improves how metals and materials are processed.',
            },
            {
                'title': 'Agricultural Engineer',
                'summary': 'Applies engineering to farming: machinery, irrigation, storage, and crop processing.',
                'day_to_day': 'Designs and maintains farm machinery and irrigation systems, and improves post-harvest storage and processing.',
            },
            {
                'title': 'Industrial Engineer',
                'summary': 'Makes factories, supply chains, and organisations run more efficiently.',
                'day_to_day': 'Studies how work is done, redesigns processes and layouts, and reduces waste and cost.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Chemical Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers process design, thermodynamics, and the engineering of chemical and industrial processes.',
                'entry_requirements': ENGINEERING_CORE + '.' + KNUST_CONFIRM,
                'related_careers': ['Chemical Engineer'],
            },
            {
                'title': 'BSc Petroleum Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers reservoir, drilling, and production engineering for oil and gas.',
                'entry_requirements': ENGINEERING_CORE + '.' + KNUST_CONFIRM,
                'related_careers': ['Petroleum Engineer'],
            },
            {
                'title': 'BSc Geological Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Combines geology with engineering for mining, construction, and groundwater work.',
                'entry_requirements': ENGINEERING_CORE + '.' + KNUST_CONFIRM,
                'related_careers': ['Geological Engineer'],
            },
            {
                'title': 'BSc Biomedical Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Applies engineering to medicine and healthcare technology.',
                'entry_requirements': ENGINEERING_CORE + (
                    ' (Biology, Electricity/Applied Electricity, Electrical and Electronic Engineering Technology, '
                    'Engineering, Robotic Engineering, or ICT is accepted in place of Chemistry; applicants without '
                    'Chemistry need at least B3 in Integrated Science).'
                ) + KNUST_CONFIRM,
                'related_careers': ['Biomedical Engineer'],
            },
            {
                'title': 'BSc Aerospace Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers aerodynamics, aircraft structures, propulsion, and aircraft systems.',
                'entry_requirements': ENGINEERING_CORE + (
                    ' (several technical subjects, including Technical Drawing, Applied Electricity, Metalwork, Auto '
                    'Mechanics, ICT, and Aviation and Aerospace Engineering, are accepted in place of Chemistry; '
                    'applicants without Chemistry need at least B3 in Integrated Science).'
                ) + KNUST_CONFIRM,
                'related_careers': ['Aerospace Engineer'],
            },
            {
                'title': 'BSc Automobile Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers vehicle design, engines, vehicle electronics, and automotive maintenance.',
                'entry_requirements': TECHNICAL_ALTERNATIVES + KNUST_CONFIRM,
                'related_careers': ['Automobile Engineer'],
            },
            {
                'title': 'BSc Marine Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers ship propulsion, marine machinery, and on-board engineering systems.',
                'entry_requirements': TECHNICAL_ALTERNATIVES + KNUST_CONFIRM,
                'related_careers': ['Marine Engineer'],
            },
            {
                'title': 'BSc Industrial Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers production systems, operations research, quality, and process improvement.',
                'entry_requirements': TECHNICAL_ALTERNATIVES + KNUST_CONFIRM,
                'related_careers': ['Industrial Engineer'],
            },
            {
                'title': 'BSc Materials Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers the structure, properties, processing, and testing of engineering materials.',
                'entry_requirements': ENGINEERING_CORE + '.' + KNUST_CONFIRM,
                'related_careers': ['Materials / Metallurgical Engineer'],
            },
            {
                'title': 'BSc Metallurgical Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers the extraction, refining, and processing of metals.',
                'entry_requirements': ENGINEERING_CORE + '.' + KNUST_CONFIRM,
                'related_careers': ['Materials / Metallurgical Engineer'],
            },
            {
                'title': 'BSc Agricultural Engineering',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers farm machinery, irrigation and soil-water engineering, and crop processing and storage.',
                'entry_requirements': ENGINEERING_CORE + (
                    ' (Technical Drawing, Engineering Science, General Agriculture, Biology, Metalwork, Auto Mechanics, '
                    'Applied Electricity, Building Construction, Manufacturing Engineering, or Engineering is accepted '
                    'in place of Chemistry; applicants without Chemistry need at least B3 in Integrated Science).'
                ) + KNUST_CONFIRM,
                'related_careers': ['Agricultural Engineer'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.PRACTICAL,
        'title': 'Architecture, Planning & Surveying',
        'description': (
            'Careers designing buildings, planning towns and communities, and measuring, valuing, and managing '
            'land and construction projects.'
        ),
        'qualification_required': "Bachelor's degree in Architecture, Planning, Surveying, Land Economy, or a related field",
        'institutions': [KNUST, 'Kumasi Technical University'],
        'scholarships': [],
        'careers': [
            {
                'title': 'Architect',
                'summary': 'Designs buildings and the spaces around them so they are safe, useful, and suited to the people and climate they serve.',
                'day_to_day': 'Meets clients to understand their needs, produces sketches, drawings, and 3D models, and works with engineers, surveyors, and contractors while a building goes up.',
            },
            {
                'title': 'Architectural Technologist',
                'summary': 'Turns architectural designs into detailed technical drawings and specifications that builders can work from.',
                'day_to_day': 'Prepares construction drawings (often with CAD software), checks designs against building regulations, and supports architects and site teams.',
            },
            {
                'title': 'Town / Urban Planner',
                'summary': 'Plans how towns, cities, and communities use land: where homes, roads, markets, schools, and green spaces should go.',
                'day_to_day': 'Studies maps and population data, prepares land-use and layout plans, reviews development applications, and consults communities and District Assemblies.',
            },
            {
                'title': 'Development Planner',
                'summary': 'Helps government agencies, District Assemblies, and NGOs plan and coordinate development in areas such as health, education, agriculture, and transport.',
                'day_to_day': 'Collects and analyses social and economic data, prepares development plans and project proposals, and monitors how programmes are carried out.',
            },
            {
                'title': 'Land Surveyor / Geomatic Engineer',
                'summary': 'Measures and maps land and the earth’s surface, marking out boundaries and providing the position data that construction, mining, and land administration depend on.',
                'day_to_day': 'Uses GPS equipment, total stations, and drones in the field, then processes the measurements into maps, site plans, and digital geographic data.',
            },
            {
                'title': 'Quantity Surveyor',
                'summary': 'Manages the costs of construction projects, from early estimates through to the final account.',
                'day_to_day': 'Measures quantities from drawings, prepares bills of quantities and cost estimates, values completed work, and advises clients on contracts and budgets.',
            },
            {
                'title': 'Estate Surveyor / Valuer',
                'summary': 'Values land and property and advises on buying, selling, leasing, and managing real estate.',
                'day_to_day': 'Inspects properties, prepares valuation reports, manages rented property for owners, and advises on land and property matters.',
            },
            {
                'title': 'Construction Manager',
                'summary': 'Plans and oversees building projects so they are finished safely, on time, and within budget.',
                'day_to_day': 'Schedules work, coordinates contractors and suppliers, monitors site progress and safety, and manages costs.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Architecture',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Studio-based architectural design combined with building technology, history and theory, taught in KNUST’s Faculty of Built Environment. Becoming a registered architect involves further study and professional registration after this first degree.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Integrated Science, plus Elective Mathematics and any two electives from one of: Technical (Technical Drawing or Engineering Science, Woodwork or Metalwork, Building Construction); General Science (Chemistry, Physics, Biology); Visual Art (General Knowledge in Art, Graphic Design, Picture Making); or General Arts (Economics, Geography). Per KNUST’s 2026 entry requirements guide; confirm current requirements and the cut-off aggregate with KNUST admissions.',
                'related_careers': ['Architect', 'Architectural Technologist'],
            },
            {
                'title': 'Bachelor of Technology in Architectural Technology',
                'institution': 'Kumasi Technical University',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'A practice-oriented degree in producing and managing the technical side of building design and construction.',
                'entry_requirements': 'Credit passes in English, Core Mathematics, and relevant elective subjects (WASSCE, SSSCE, and technical/vocational routes are accepted, and mature applicants must be at least 25). Confirm the exact subjects and current requirements with Kumasi Technical University admissions.',
                'related_careers': ['Architectural Technologist'],
            },
            {
                'title': 'BSc Human Settlement Planning',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers planning the layout and growth of towns, cities, and communities, taught in KNUST’s Department of Planning.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Integrated Science, plus three electives including Geography, drawn from Economics, Introduction to Business Management, Geography, Government, Elective Mathematics, Financial/Cost Accounting, and Graphic Design (one of the three may instead come from a wider list including Technical Drawing, Physics, History, and Visual Art subjects). Per KNUST’s 2026 entry requirements guide; confirm current requirements with KNUST admissions.',
                'related_careers': ['Town / Urban Planner'],
            },
            {
                'title': 'BSc Development Planning',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': '4 years',
                'description': 'Prepares graduates to provide planning inputs to planning agencies, District Assemblies, NGOs, and sectors such as health, education, agriculture, and transport.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Integrated Science, plus three electives from Group A (Geography, Economics, Government or History, Elective Mathematics, General Knowledge in Art) and/or Group B (Introduction to Business Management, Accounting, Business Mathematics and Costing): three from one group, or two from one and one from the other. Per KNUST’s 2026 entry requirements guide; confirm current requirements with KNUST admissions.',
                'related_careers': ['Development Planner', 'Town / Urban Planner'],
            },
            {
                'title': 'BSc Geomatic Engineering',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers surveying, geodesy, mapping (cartography), photogrammetry, and remote sensing for measuring and mapping the earth.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Integrated Science, plus Physics, Elective Mathematics, and Chemistry (Geography or Technical Drawing is accepted in place of Chemistry; applicants without Chemistry need at least B3 in Integrated Science). Per KNUST’s 2026 entry requirements guide; confirm current requirements with KNUST admissions.',
                'related_careers': ['Land Surveyor / Geomatic Engineer'],
            },
            {
                'title': 'BSc Quantity Surveying and Construction Economics',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers construction cost estimating, measurement, contracts, and the economics of building projects.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Integrated Science, plus Elective Mathematics and any two of: Chemistry and Physics; Economics and Geography; or Technical subjects (Technical Drawing or Engineering Science, Building Construction, Woodwork, Metalwork). Mature applicants may need a qualifying exam and interview. Per KNUST’s 2026 entry requirements guide; confirm current requirements with KNUST admissions.',
                'related_careers': ['Quantity Surveyor'],
            },
            {
                'title': 'BSc Construction Technology and Management',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers building technology and the management of construction projects and sites.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Integrated Science, plus Elective Mathematics and any two of: Technical subjects (Technical Drawing or Engineering Science, Woodwork, Building Construction, Metalwork); Chemistry and Physics; or Economics and Geography. Per KNUST’s 2026 entry requirements guide; confirm current requirements with KNUST admissions.',
                'related_careers': ['Construction Manager', 'Quantity Surveyor'],
            },
            {
                'title': 'BSc Land Economy',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers land and property valuation, estate management, and land administration.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Integrated Science, plus three electives: either Economics, Geography, and one other relevant subject (e.g. Accounting, Business Management, Government, Mathematics, Building Construction, Technical Drawing), or Economics and two others from a similar list. Per KNUST’s 2026 entry requirements guide; confirm current requirements with KNUST admissions.',
                'related_careers': ['Estate Surveyor / Valuer'],
            },
            {
                'title': 'BSc Real Estate',
                'institution': 'Kwame Nkrumah University of Science and Technology',
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers property markets, real estate investment and development, and property management.',
                'entry_requirements': 'WASSCE credit passes in English, Core Mathematics, and Integrated Science, plus three electives: either Economics, Geography, and one other relevant subject, or Economics and two others (e.g. Elective Mathematics, Accounting, Business Management, Government, Building Construction, Technical Drawing). Per KNUST’s 2026 entry requirements guide; confirm current requirements with KNUST admissions.',
                'related_careers': ['Estate Surveyor / Valuer'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.PRACTICAL,
        'title': 'Natural Resources, Environment & Food Science',
        'description': (
            'Careers in forestry, fisheries, conservation, environmental protection, and food science for people '
            'who want to work with nature and natural resources.'
        ),
        'qualification_required': "Bachelor's degree in Natural Resources, Environmental Science, Food Science, or a related field",
        'institutions': [KNUST],
        'scholarships': [],
        'careers': [
            {
                'title': 'Forester / Forest Resources Technologist',
                'summary': 'Manages forests and turns forest resources into useful products sustainably.',
                'day_to_day': 'Surveys and manages forest areas, plans planting and harvesting, and works on wood and forest-product processing.',
            },
            {
                'title': 'Natural Resource / Wildlife Conservation Officer',
                'summary': 'Protects and manages natural resources such as forests, wildlife, and protected areas.',
                'day_to_day': 'Monitors habitats and wildlife, enforces conservation rules, and works with communities on sustainable use.',
            },
            {
                'title': 'Fisheries & Aquaculture Officer',
                'summary': 'Supports fish farming and the sustainable management of fisheries and water resources.',
                'day_to_day': 'Advises fish farmers, monitors fish health and water quality, and helps manage fishing resources.',
            },
            {
                'title': 'Environmental Scientist / Officer',
                'summary': 'Studies and protects the environment from pollution and damage.',
                'day_to_day': 'Collects and tests air, water, and soil samples, carries out environmental assessments, and advises on regulations.',
            },
            {
                'title': 'Food Scientist / Technologist',
                'summary': 'Makes sure food is safe, nutritious, and properly processed, packaged, and preserved.',
                'day_to_day': 'Tests food quality and safety, develops and improves food products, and oversees processing standards.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Natural Resource Management',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers the sustainable management of forests, wildlife, land, and water resources.',
                'entry_requirements': KNUST_CORE + 'Chemistry, Physics or Elective Mathematics, and Biology or General Agriculture.' + KNUST_CONFIRM,
                'related_careers': ['Natural Resource / Wildlife Conservation Officer', 'Forester / Forest Resources Technologist'],
            },
            {
                'title': 'BSc Forest Resources Technology',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers forest management and the processing and use of wood and other forest products.',
                'entry_requirements': KNUST_CORE + 'Chemistry, Physics or Elective Mathematics, and Biology or General Agriculture.' + KNUST_CONFIRM,
                'related_careers': ['Forester / Forest Resources Technologist'],
            },
            {
                'title': 'BSc Aquaculture and Water Resource Management',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers fish farming, fisheries science, and the management of water resources.',
                'entry_requirements': KNUST_CORE + 'Chemistry, Physics or Elective Mathematics, and Biology or General Agriculture.' + KNUST_CONFIRM,
                'related_careers': ['Fisheries & Aquaculture Officer'],
            },
            {
                'title': 'BSc Environmental Science',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers ecology, pollution, environmental monitoring, and environmental management.',
                'entry_requirements': KNUST_CORE + 'Biology (or Agricultural Science), Chemistry, and Physics or Elective Mathematics.' + KNUST_CONFIRM,
                'related_careers': ['Environmental Scientist / Officer'],
            },
            {
                'title': 'BSc Food Science and Technology',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers food chemistry, microbiology, processing, preservation, and quality control.',
                'entry_requirements': HEALTH_SCIENCE_CORE + KNUST_CONFIRM,
                'related_careers': ['Food Scientist / Technologist'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.PEOPLE,
        'title': 'Allied Health, Dental & Veterinary Sciences',
        'description': (
            'Health careers beyond medicine and nursing: laboratory science, physiotherapy, medical imaging, '
            'eye care, dentistry, nutrition, rehabilitation, and animal health.'
        ),
        'qualification_required': 'Degree in the relevant health or veterinary discipline, followed by professional registration',
        'institutions': [KNUST],
        'scholarships': [],
        'careers': [
            {
                'title': 'Medical Laboratory Scientist',
                'summary': 'Tests blood, tissue, and other samples so doctors can diagnose and treat illness.',
                'day_to_day': 'Runs laboratory tests, operates analysers, checks results for accuracy, and reports findings to clinicians.',
            },
            {
                'title': 'Physiotherapist',
                'summary': 'Helps people recover movement and strength after injury, illness, or surgery.',
                'day_to_day': 'Assesses patients, plans exercise and treatment programmes, and tracks their recovery.',
            },
            {
                'title': 'Medical Imaging Technologist / Radiographer',
                'summary': 'Produces X-ray, ultrasound, and other medical images used to diagnose illness and injury.',
                'day_to_day': 'Positions patients, operates imaging equipment safely, and prepares images for doctors to interpret.',
            },
            {
                'title': 'Optometrist',
                'summary': 'Examines eyes, tests vision, and prescribes glasses or refers patients with eye disease.',
                'day_to_day': 'Carries out eye examinations, prescribes corrective lenses, and detects eye conditions early.',
            },
            {
                'title': 'Dentist',
                'summary': 'Diagnoses and treats problems with the teeth, gums, and mouth.',
                'day_to_day': 'Examines patients, fills and extracts teeth, treats gum disease, and teaches oral hygiene.',
            },
            {
                'title': 'Veterinarian',
                'summary': 'Keeps animals healthy and protects people from diseases that spread from animals.',
                'day_to_day': 'Examines and treats pets and farm animals, vaccinates livestock, and advises farmers on animal health.',
            },
            {
                'title': 'Dietitian / Nutritionist',
                'summary': 'Advises people and communities on healthy eating and uses diet to help manage illness.',
                'day_to_day': 'Assesses clients’ diets, plans meals for patients, and runs nutrition education in communities and hospitals.',
            },
            {
                'title': 'Rehabilitation & Disability Support Professional',
                'summary': 'Supports people with disabilities to live independently and take part fully in society.',
                'day_to_day': 'Assesses needs, plans rehabilitation and support services, and works with families and communities.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Medical Laboratory Science',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers clinical chemistry, haematology, microbiology, and other laboratory diagnostics.',
                'entry_requirements': HEALTH_SCIENCE_CORE + KNUST_CONFIRM,
                'related_careers': ['Medical Laboratory Scientist'],
            },
            {
                'title': 'BSc Physiotherapy and Sports Science',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers anatomy, exercise science, and physiotherapy treatment for injury and illness.',
                'entry_requirements': HEALTH_SCIENCE_CORE + KNUST_CONFIRM,
                'related_careers': ['Physiotherapist'],
            },
            {
                'title': 'BSc Medical Imaging',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers diagnostic imaging such as radiography and ultrasound, and radiation safety.',
                'entry_requirements': HEALTH_SCIENCE_CORE + KNUST_CONFIRM,
                'related_careers': ['Medical Imaging Technologist / Radiographer'],
            },
            {
                'title': 'Doctor of Optometry (OD)',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'A professional first degree in eye and vision care.',
                'entry_requirements': KNUST_CORE + 'Biology, Physics, and Chemistry or Elective Mathematics. Shortlisted applicants must pass an interview.' + KNUST_CONFIRM,
                'related_careers': ['Optometrist'],
            },
            {
                'title': 'Bachelor of Dental Surgery (BDS)',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'A professional degree in dentistry that may be followed by a clinical programme. Offered on a fee-paying basis only.',
                'entry_requirements': HEALTH_SCIENCE_CORE + ' Shortlisted applicants must pass an entrance examination and an interview.' + KNUST_CONFIRM,
                'related_careers': ['Dentist'],
            },
            {
                'title': 'Doctor of Veterinary Medicine (DVM)',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'A professional degree in animal health, disease, and veterinary public health.',
                'entry_requirements': KNUST_CORE + 'Biology (Animal Husbandry is accepted in its place), Chemistry, and Physics or Elective Mathematics.' + KNUST_CONFIRM,
                'related_careers': ['Veterinarian'],
            },
            {
                'title': 'BSc Dietetics',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers clinical nutrition and using diet to prevent and manage illness.',
                'entry_requirements': KNUST_CORE + 'either Biology, Chemistry, and Physics or Elective Mathematics, or Food & Nutrition, Management in Living, and Chemistry or Biology.' + KNUST_CONFIRM,
                'related_careers': ['Dietitian / Nutritionist'],
            },
            {
                'title': 'BSc Human Nutrition',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers nutrition science, community nutrition, and food and health.',
                'entry_requirements': KNUST_CORE + 'either Biology, Chemistry, and Physics or Elective Mathematics, or Food & Nutrition, Management in Living, and Chemistry or Biology.' + KNUST_CONFIRM,
                'related_careers': ['Dietitian / Nutritionist'],
            },
            {
                'title': 'BSc Disability and Rehabilitation Studies',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers disability, inclusion, and community-based rehabilitation.',
                'entry_requirements': KNUST_CORE + 'three electives from General Science, General Arts, Business, Visual Art, or Home Economics.' + KNUST_CONFIRM,
                'related_careers': ['Rehabilitation & Disability Support Professional'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.PEOPLE,
        'title': 'Law, Governance & Social Sciences',
        'description': (
            'Careers in law, public service, policy, economics, and social research for people who want to '
            'understand society and help it work better.'
        ),
        'qualification_required': "Bachelor's degree in Law, Political Studies, Public Administration, Economics, or a social science",
        'institutions': [KNUST],
        'scholarships': [],
        'careers': [
            {
                'title': 'Lawyer',
                'summary': 'Advises people and organisations on the law and represents them in legal matters. Practising in Ghana requires further professional legal training and being called to the Bar after the LLB.',
                'day_to_day': 'Researches the law, drafts contracts and legal documents, advises clients, and represents them in court or negotiations.',
            },
            {
                'title': 'Public Administrator / Civil Servant',
                'summary': 'Runs and improves the government services and programmes that citizens depend on.',
                'day_to_day': 'Manages public programmes and budgets, prepares reports and memos, and coordinates between departments.',
            },
            {
                'title': 'Policy Analyst',
                'summary': 'Studies public problems and recommends policies to governments, NGOs, and think tanks.',
                'day_to_day': 'Researches issues, analyses data and laws, writes policy briefs, and presents recommendations.',
            },
            {
                'title': 'Economist',
                'summary': 'Studies how money, resources, and markets work, and advises on economic decisions.',
                'day_to_day': 'Analyses economic data, builds forecasts, and advises governments, banks, and businesses.',
            },
            {
                'title': 'Social Researcher / Sociologist',
                'summary': 'Studies communities and social issues to inform programmes and policy.',
                'day_to_day': 'Designs surveys and interviews, analyses findings, and writes reports for NGOs, government, and researchers.',
            },
            {
                'title': 'Rural Development Officer',
                'summary': 'Plans and supports development projects that improve life in rural communities.',
                'day_to_day': 'Works with communities to identify needs, plans and monitors projects, and links communities with services.',
            },
        ],
        'courses': [
            {
                'title': 'Bachelor of Laws (LLB)',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'A first degree in law. Becoming a practising lawyer in Ghana requires further professional training after the LLB.',
                'entry_requirements': KNUST_CORE + 'three electives from General Arts, Business, Visual Art, or General Science.' + KNUST_CONFIRM,
                'related_careers': ['Lawyer', 'Policy Analyst'],
            },
            {
                'title': 'BA Political Studies',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers government, politics, public policy, and international relations.',
                'entry_requirements': KNUST_CORE_WITH_SOCIAL_STUDIES + 'three electives from General Arts, Business, General Science, Home Economics, or Visual Art.' + KNUST_CONFIRM,
                'related_careers': ['Policy Analyst', 'Public Administrator / Civil Servant'],
            },
            {
                'title': 'Bachelor of Public Administration',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers public management, governance, and how government organisations are run.',
                'entry_requirements': KNUST_CORE + 'three electives from General Arts, Business, General Science, Home Economics, or Visual Art.' + KNUST_CONFIRM,
                'related_careers': ['Public Administrator / Civil Servant'],
            },
            {
                'title': 'BA Economics',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers micro- and macroeconomics, development economics, and quantitative analysis.',
                'entry_requirements': KNUST_CORE + 'Elective Mathematics and any two electives from General Arts, Business, General Science, Technical, Home Economics, or Visual Arts.' + KNUST_CONFIRM,
                'related_careers': ['Economist', 'Policy Analyst'],
            },
            {
                'title': 'BA Sociology',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers how societies, communities, and institutions work, and social research methods.',
                'entry_requirements': KNUST_CORE_WITH_SOCIAL_STUDIES + 'three electives from General Arts, General Science, or Business.' + KNUST_CONFIRM,
                'related_careers': ['Social Researcher / Sociologist'],
            },
            {
                'title': 'BA Geography and Rural Development',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers human and physical geography and the planning of rural development.',
                'entry_requirements': KNUST_CORE + 'Geography and any two of Economics, Government, French, Literature in English, Religious Studies, History, Elective Mathematics, Akan, or another General Arts elective.' + KNUST_CONFIRM,
                'related_careers': ['Rural Development Officer', 'Social Researcher / Sociologist'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.CREATIVE,
        'title': 'Languages, Media & Humanities',
        'description': (
            'Careers working with words, languages, communication, and history, including translation, editing, '
            'public relations, and heritage work.'
        ),
        'qualification_required': "Bachelor's degree in English, a language, Linguistics, Communication, History, or a related field",
        'institutions': [KNUST],
        'scholarships': [],
        'careers': [
            {
                'title': 'Translator',
                'summary': 'Converts written content from one language into another while preserving its meaning and tone.',
                'day_to_day': 'Translates documents, researches terminology, and reviews drafts for accuracy, clarity, and cultural context.',
            },
            {
                'title': 'Interpreter',
                'summary': 'Conveys spoken or signed communication between people who use different languages.',
                'day_to_day': 'Interprets at meetings, events, and appointments while listening carefully and communicating meaning clearly in real time.',
            },
            {
                'title': 'Editor / Publishing Professional',
                'summary': 'Prepares books, articles, and other content for publication.',
                'day_to_day': 'Edits and proofreads writing, works with authors, and manages content from draft to publication.',
            },
            {
                'title': 'Public Relations / Communications Officer',
                'summary': 'Manages how an organisation communicates with the public and the media.',
                'day_to_day': 'Writes press releases and social media content, handles media enquiries, and plans communication campaigns.',
            },
            {
                'title': 'Historian / Heritage Professional',
                'summary': 'Researches and preserves the past through archives, museums, and heritage sites.',
                'day_to_day': 'Researches records and sources, curates collections or exhibitions, and writes and teaches about history.',
            },
            {
                'title': 'Linguist / Language Specialist',
                'summary': 'Studies how languages work and applies that knowledge in education, documentation, and technology.',
                'day_to_day': 'Analyses and documents languages, develops teaching and reading materials, and supports translation and language work.',
            },
        ],
        'courses': [
            {
                'title': 'BA English',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers English language, literature, and writing.',
                'entry_requirements': KNUST_CORE + 'three of Literature in English, French, History, Government, Economics, Geography, Akan, Religious Studies, or another General Arts subject.' + KNUST_CONFIRM,
                'related_careers': ['Editor / Publishing Professional', 'Public Relations / Communications Officer'],
            },
            {
                'title': 'BA French and Francophone Studies',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers the French language and the cultures and literature of French-speaking countries.',
                'entry_requirements': KNUST_CORE + 'a good pass in French (A1-B3) and any two of History, Religious Studies, Economics, Geography, Government, Literature in English, Business Management, a Ghanaian Language, or another General Arts elective.' + KNUST_CONFIRM,
                'related_careers': ['Translator', 'Interpreter'],
            },
            {
                'title': 'BA Linguistics',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers the scientific study of language, including Ghanaian languages.',
                'entry_requirements': KNUST_CORE + (
                    'three electives: three from Group A (English Literature, a Ghanaian Language, a foreign language '
                    'such as French), or two from Group A and one from Group B (History, Geography, Economics, '
                    'Religious Studies, Government, Business Management), or one from Group A and two from Group B.'
                ) + KNUST_CONFIRM,
                'related_careers': ['Linguist / Language Specialist', 'Translator', 'Interpreter'],
            },
            {
                'title': 'BA Media and Communication Studies',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers media, journalism, public relations, and communication.',
                'entry_requirements': KNUST_CORE + 'any three elective subjects.' + KNUST_CONFIRM,
                'related_careers': ['Public Relations / Communications Officer', 'Editor / Publishing Professional'],
            },
            {
                'title': 'BA History',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers African and world history and historical research methods.',
                'entry_requirements': KNUST_CORE_WITH_SOCIAL_STUDIES + 'three electives from General Arts, Business, General Science, Home Economics, or Visual Art.' + KNUST_CONFIRM,
                'related_careers': ['Historian / Heritage Professional'],
            },
        ],
    },
    {
        'trait': CareerPath.Trait.BUSINESS,
        'title': 'Logistics, Hospitality & Agribusiness',
        'description': (
            'Careers moving goods, running hotels and tourism businesses, and managing the business side of '
            'agriculture.'
        ),
        'qualification_required': "Bachelor's degree in Logistics, Hospitality and Tourism, Agribusiness, or a related business field",
        'institutions': [KNUST],
        'scholarships': [],
        'careers': [
            {
                'title': 'Logistics / Supply Chain Officer',
                'summary': 'Makes sure goods and materials move efficiently from suppliers to customers.',
                'day_to_day': 'Plans shipments and deliveries, manages stock and warehouses, and tracks supply chain costs.',
            },
            {
                'title': 'Procurement Officer',
                'summary': 'Buys the goods and services an organisation needs, at the right quality and price.',
                'day_to_day': 'Sources suppliers, prepares tenders and contracts, and monitors supplier performance.',
            },
            {
                'title': 'Hotel / Hospitality Manager',
                'summary': 'Runs hotels, restaurants, and other hospitality businesses.',
                'day_to_day': 'Manages staff and guest services, oversees budgets and bookings, and keeps service quality high.',
            },
            {
                'title': 'Tourism / Travel Officer',
                'summary': 'Plans and promotes travel and tourism experiences.',
                'day_to_day': 'Organises tours and bookings, advises travellers, and markets tourist destinations.',
            },
            {
                'title': 'Agribusiness Manager',
                'summary': 'Runs the business side of farming and food production, from inputs to markets.',
                'day_to_day': 'Plans production and sales, manages finances, and connects farmers with buyers and suppliers.',
            },
        ],
        'courses': [
            {
                'title': 'BSc Business Administration (Logistics and Supply Chain Management / Business Information Technology)',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'A business degree with options in logistics and supply chain management or business information technology.',
                'entry_requirements': KNUST_CORE + 'three electives from Business, General Arts, or General Science.' + KNUST_CONFIRM,
                'related_careers': ['Logistics / Supply Chain Officer', 'Procurement Officer'],
            },
            {
                'title': 'BSc Hospitality and Tourism Management',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers hotel and restaurant management, tourism, and events.',
                'entry_requirements': KNUST_CORE + 'three electives from Business, General Arts, General Science, or Vocational/Home Economics.' + KNUST_CONFIRM,
                'related_careers': ['Hotel / Hospitality Manager', 'Tourism / Travel Officer'],
            },
            {
                'title': 'BSc Agribusiness Management',
                'institution': KNUST,
                'level': Course.Level.BACHELORS,
                'duration': None,
                'description': 'Covers the economics, management, and marketing of agricultural businesses.',
                'entry_requirements': KNUST_CORE + (
                    'three electives from one of: Science (Chemistry, Physics or Elective Mathematics, Biology or '
                    'General Agriculture); Business (e.g. Economics, Accounting, Business Management, Business '
                    'Mathematics, Elective Mathematics); General Arts (Economics, Geography, Elective Mathematics); or '
                    'General Agriculture. Business and General Arts applicants need at least B3 in Integrated Science.'
                ) + KNUST_CONFIRM,
                'related_careers': ['Agribusiness Manager'],
            },
        ],
    },
]

CAREER_PATHS += ADDITIONAL_CAREER_PATHS


class Command(BaseCommand):
    help = (
        'Seeds the career paths behind the 5 career-quiz trait buckets, links real institutions/scholarships '
        'to each, and seeds real specific careers and real course programmes (at real institutions) under each field.'
    )

    def handle(self, *args, **options):
        created_count = 0
        career_count = 0
        course_count = 0

        for cp in CAREER_PATHS:
            # Keyed on title, not trait: each trait bucket holds several paths.
            career_path, created = CareerPath.objects.update_or_create(
                title=cp['title'],
                defaults={
                    'trait': cp['trait'],
                    'description': cp['description'],
                    'qualification_required': cp['qualification_required'],
                },
            )
            if created:
                created_count += 1

            institutions = Institution.objects.filter(name__in=cp['institutions'])
            missing = set(cp['institutions']) - set(institutions.values_list('name', flat=True))
            if missing:
                self.stdout.write(self.style.WARNING(
                    f'  {career_path.title}: institution(s) not found (run seed_ghana_data first?): {missing}'
                ))
            career_path.institutions.set(institutions)

            if cp['scholarships']:
                Scholarship.objects.filter(title__in=cp['scholarships']).update(career_path=career_path)

            if cp['title'] == 'Languages, Media & Humanities':
                legacy_role = Career.objects.filter(
                    career_path=career_path,
                    title='Translator / Interpreter',
                ).first()
                if legacy_role and not Career.objects.filter(career_path=career_path, title='Translator').exists():
                    legacy_role.title = 'Translator'
                    legacy_role.save(update_fields=['title'])

            careers_by_title = {}
            for role in cp.get('careers', []):
                career, role_created = Career.objects.update_or_create(
                    career_path=career_path,
                    title=role['title'],
                    defaults={
                        'summary': role.get('summary', ''),
                        'day_to_day': role.get('day_to_day', ''),
                        'typical_earnings': role.get('typical_earnings'),
                    },
                )
                careers_by_title[career.title] = career
                if role_created:
                    career_count += 1

            for c in cp.get('courses', []):
                institution = Institution.objects.filter(name=c['institution']).first()
                if institution is None:
                    self.stdout.write(self.style.WARNING(
                        f'  {career_path.title}: course "{c["title"]}" skipped, institution not found: {c["institution"]}'
                    ))
                    continue

                course, course_created = Course.objects.update_or_create(
                    career_path=career_path,
                    institution=institution,
                    title=c['title'],
                    defaults={
                        'level': c['level'],
                        'duration': c.get('duration'),
                        'description': c.get('description', ''),
                        'entry_requirements': c.get('entry_requirements', ''),
                    },
                )
                official = match_knust_program(c['title']) if c['institution'] == KNUST else None
                if official:
                    course.title = official['title']
                    course.faculty = official['faculty']
                    course.department = official['department']
                    course.duration = official.get('duration') or course.duration
                    course.cutoff_point = official.get('cutoff_point', '')
                    course.cutoff_point_year = official.get('cutoff_point_year', '')
                    course.cutoff_point_system = official.get('cutoff_point_system', '')
                    course.core_requirements = official.get('core_requirements', '')
                    course.elective_requirements = official.get('elective_requirements', '')
                    course.additional_requirements = official.get('additional_requirements', '')
                    course.entry_requirements = (
                        f"{official.get('core_requirements', '')} "
                        f"{official.get('elective_requirements', '')}"
                    ).strip()
                    course.save()
                if course_created:
                    course_count += 1

                related = [careers_by_title[t] for t in c.get('related_careers', []) if t in careers_by_title]
                course.careers.set(related)

        self.stdout.write(
            f'Career paths created: {created_count} (total: {CareerPath.objects.count()}); '
            f'careers created: {career_count} (total: {Career.objects.count()}); '
            f'courses created: {course_count} (total: {Course.objects.count()})'
        )
