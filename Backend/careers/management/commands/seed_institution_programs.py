"""
Seeds verified Ghanaian educational institution profiles, academic programs,
faculties, departments, cut-off points (2024/2025 cycle), detailed entry
requirements, and realistic career opportunities.

Run with: python manage.py seed_institution_programs
"""

from datetime import date
from django.core.management.base import BaseCommand
from accounts.models import Institution
from careers.models import Career, CareerPath, Course
from careers.management.commands.knust_undergraduate_programs import (
    KNUST_LOOKUP_NAME,
    KNUST_PROGRAMS,
    KNUST_VERIFICATION_SOURCE,
    KNUST_VERIFIED_AT,
)


INSTITUTIONS_DATA = [
    {
        "lookup_name": "University of Ghana",
        "description": (
            "Founded in 1948 as the University College of the Gold Coast, the University of Ghana "
            "is the premier and largest public university in Ghana. Situated on the picturesque Legon "
            "hills northeast of Accra, UG provides world-class education, cutting-edge research, and "
            "leadership development across basic sciences, humanities, health sciences, law, and business."
        ),
        "website_url": "https://www.ug.edu.gh",
        "location": "Legon, Accra, Greater Accra Region",
        "admissions_phone": "+233 302 213 850",
        "admissions_email": "admissions@ug.edu.gh",
        "application_url": "https://admission.ug.edu.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "University of Ghana Undergraduate Admissions Guide 2024/2025",
        "programs": [
            {
                "title": "BSc Computer Science",
                "career_path_trait": CareerPath.Trait.TECH,
                "faculty": "College of Basic and Applied Sciences",
                "department": "Department of Computer Science",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "A comprehensive four-year undergraduate curriculum covering software engineering, "
                    "algorithms, data structures, artificial intelligence, database systems, computer networks, "
                    "and cloud computing. Students build practical software projects alongside rigorous theoretical foundations."
                ),
                "cutoff_point": "09",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core subjects + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes (A1-C6) in Elective Mathematics and any two of Physics, Chemistry, Applied Electricity, or Geography.",
                "additional_requirements": "Mature applicants must be at least 25 years old and pass the UG Entrance Examination in English and Aptitude/Mathematics.",
                "career_opportunities": [
                    {
                        "job_title": "Software Engineer",
                        "job_description": "Architects, develops, tests, and deploys scalable web applications, microservices, and mobile platforms.",
                        "target_industries": ["Fintech", "Telecommunications", "Software Development", "Banking & Finance"],
                        "certifications_prerequisites": "Proficiency in modern languages (Python, TypeScript, Java, Go). AWS Certified Solutions Architect or Google Cloud Associate Engineer recommended for cloud roles."
                    },
                    {
                        "job_title": "Data Scientist & ML Specialist",
                        "job_description": "Applies statistical modeling, machine learning, and data engineering to extract predictive business insights from massive datasets.",
                        "target_industries": ["Banking", "Telecommunications", "Health Informatics", "E-commerce"],
                        "certifications_prerequisites": "Strong Python/R and SQL skills. Google Professional Data Engineer or IBM Data Science Professional Certificate advantageous."
                    },
                    {
                        "job_title": "Cybersecurity Analyst",
                        "job_description": "Monitors enterprise infrastructure for security breaches, analyzes vulnerabilities, and designs defensive protocols.",
                        "target_industries": ["Financial Institutions", "Government Intelligence", "Telecom Operators", "IT Security Consultancies"],
                        "certifications_prerequisites": "CompTIA Security+, CEH (Certified Ethical Hacker), or CISSP (Certified Information Systems Security Professional)."
                    }
                ]
            },
            {
                "title": "MB ChB Medicine and Surgery",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "College of Health Sciences",
                "department": "University of Ghana Medical School (UGMS)",
                "level": Course.Level.BACHELORS,
                "duration": "6 Years",
                "description": (
                    "Ghana's premier medical training curriculum. Combines pre-clinical biomedical sciences "
                    "with hands-on clinical clerkships at the Korle Bu Teaching Hospital across internal medicine, "
                    "general surgery, pediatrics, obstetrics, gynecology, and community health."
                ),
                "cutoff_point": "07",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Core English, Core Maths, Integrated Science + Chemistry, Physics, Biology)",
                "core_requirements": "Minimum grade of A1-B2 in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Minimum grade of A1 in Chemistry, Biology, and Physics or Elective Mathematics.",
                "additional_requirements": "Competitive shortlisting followed by a mandatory oral selection interview and medical examination at Korle Bu campus.",
                "career_opportunities": [
                    {
                        "job_title": "Medical Officer / General Practitioner",
                        "job_description": "Diagnoses physical illnesses, prescribes treatment regimens, conducts outpatient clinics, and oversees patient ward care.",
                        "target_industries": ["Public Teaching Hospitals", "Private Healthcare Centers", "Ministry of Health", "Military Hospitals"],
                        "certifications_prerequisites": "Must pass the Medical and Dental Council (MDC) of Ghana Licensure Examination and complete two years of mandatory housemanship."
                    },
                    {
                        "job_title": "Public Health Epidemiologist",
                        "job_description": "Monitors communicable disease trends, designs disease surveillance systems, and coordinates public health interventions.",
                        "target_industries": ["World Health Organization (WHO)", "Ghana Health Service (GHS)", "CDC", "International Health NGOs"],
                        "certifications_prerequisites": "Master of Public Health (MPH) or Field Epidemiology Training Program (FETP) credential recommended for senior leadership."
                    }
                ]
            },
            {
                "title": "BSc Administration (Accounting)",
                "career_path_trait": CareerPath.Trait.BUSINESS,
                "faculty": "University of Ghana Business School (UGBS)",
                "department": "Department of Accounting",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Delivers a rigorous grounding in financial accounting, auditing, taxation, cost and management accounting, "
                    "corporate finance, and enterprise systems. UGBS graduates receive substantial exemptions from major professional bodies."
                ),
                "cutoff_point": "11",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core subjects + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science or Social Studies.",
                "elective_requirements": "Credit passes (A1-C6) in Financial Accounting, Cost Accounting, Economics, Elective Mathematics, or Business Management.",
                "additional_requirements": "Selection is strictly aggregate-based from competitive pool.",
                "career_opportunities": [
                    {
                        "job_title": "Chartered Accountant / Statutory Auditor",
                        "job_description": "Conducts independent audits of corporate financial statements, assesses risk and internal controls, and advises on financial reporting.",
                        "target_industries": ["Big Four Audit Firms (PwC, EY, Deloitte, KPMG)", "Commercial Banking", "Public Audit Service"],
                        "certifications_prerequisites": "Institute of Chartered Accountants Ghana (ICAG) or ACCA qualification. UGBS provides direct exemptions for foundational papers."
                    },
                    {
                        "job_title": "Financial Analyst & Investment Advisor",
                        "job_description": "Analyzes market trends, builds financial projection models, and formulates asset allocation strategies for institutions.",
                        "target_industries": ["Investment Banking", "Asset Management", "Pension Funds", "Private Equity"],
                        "certifications_prerequisites": "CFA (Chartered Financial Analyst) Level 1 or Ghana Securities and Exchange Commission (SEC) Investment Representative License."
                    }
                ]
            },
            {
                "title": "Bachelor of Laws (LLB)",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "School of Law",
                "department": "Department of Public Law",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Ghana's premier undergraduate legal qualification. Covers constitutional law, criminal law, contract law, "
                    "torts, commercial transactions, property law, administrative law, public international law, and human rights jurisprudence."
                ),
                "cutoff_point": "07",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core subjects + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-B3) in Core Mathematics, English Language, and Social Studies/Science.",
                "elective_requirements": "Credit passes (A1-B3) in three General Arts, Business, or Science electives (Literature-in-English and Government strongly preferred).",
                "additional_requirements": "Competitive entrance examination followed by an oral interview administered by the UG School of Law Admissions Board.",
                "career_opportunities": [
                    {
                        "job_title": "Barrister and Solicitor (Legal Practitioner)",
                        "job_description": "Represents clients in civil and criminal litigation, drafts complex legal instruments, and negotiates commercial contracts.",
                        "target_industries": ["Private Law Firms", "Judicial Service of Ghana", "Corporate In-House Legal", "Attorney General's Department"],
                        "certifications_prerequisites": "Must gain admission to the Ghana School of Law (Makola) for the Professional Law Course and be called to the Ghana Bar (BL certificate)."
                    },
                    {
                        "job_title": "Corporate Compliance Officer",
                        "job_description": "Oversees corporate regulatory adherence, anti-money laundering (AML) controls, and environmental/governance legal obligations.",
                        "target_industries": ["Commercial Banking", "Telecommunications", "Extractive & Energy Sectors", "Regulatory Authorities"],
                        "certifications_prerequisites": "Certified Compliance Professional (CCP) or International Compliance Association (ICA) diploma."
                    }
                ]
            },
            {
                "title": "BSc Nursing",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "School of Nursing and Midwifery",
                "department": "Department of Nursing",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Equips nursing professionals with clinical nursing competence, patient pathophysiology assessment, "
                    "pharmacology, community healthcare, and healthcare management. Includes intensive hospital clinical practicum."
                ),
                "cutoff_point": "10",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core subjects + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes (A1-C6) in Chemistry, Biology, Physics or Elective Mathematics (General Arts / Home Economics with Chemistry & Food/Nutrition considered).",
                "additional_requirements": "Mandatory health clearance and immunization records check.",
                "career_opportunities": [
                    {
                        "job_title": "Registered Professional Nurse (RN)",
                        "job_description": "Administers acute patient medications, monitors vital clinical indicators, manages nursing care plans, and supports surgical procedures.",
                        "target_industries": ["Teaching Hospitals", "Regional Health Directorates", "Private Specialist Hospitals", "UN & Humanitarian Clinics"],
                        "certifications_prerequisites": "Must pass the Nursing and Midwifery Council (NMC) of Ghana Professional Licensure Examination to receive official Nurse PIN."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": KNUST_LOOKUP_NAME,
        "description": (
            "Established in 1951 in Kumasi, KNUST is Ghana's premier science, engineering, and technology university. "
            "Renowned across the African continent for innovative research, cutting-edge engineering laboratories, and "
            "entrepreneurial incubation, KNUST provides an exceptional academic environment spanning over 7 square kilometers."
        ),
        "website_url": "https://www.knust.edu.gh",
        "location": "Kumasi, Ashanti Region",
        "admissions_phone": "+233 3220 60331",
        "admissions_email": "admissions@knust.edu.gh",
        "application_url": "https://apps.knust.edu.gh/admissions/",
        "verified_at": KNUST_VERIFIED_AT,
        "verification_source": KNUST_VERIFICATION_SOURCE,
        "programs": KNUST_PROGRAMS,
    },
    {
        "lookup_name": "University of Cape Coast",
        "description": (
            "Established in 1962 overlooking the Atlantic Ocean in the historic city of Cape Coast, UCC is renowned "
            "as Ghana's foremost university for educational leadership, pedagogical research, and cutting-edge biomedical sciences."
        ),
        "website_url": "https://ucc.edu.gh",
        "location": "Cape Coast, Central Region",
        "admissions_phone": "+233 3321 32440",
        "admissions_email": "admissions@ucc.edu.gh",
        "application_url": "https://apply.ucc.edu.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "University of Cape Coast Admissions Directory 2024/2025",
        "programs": [
            {
                "title": "BSc Biomedical Sciences",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "School of Allied Health Sciences",
                "department": "Department of Biomedical Sciences",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Investigates the physiological and molecular mechanisms of human health and disease. "
                    "Encompasses medical microbiology, clinical biochemistry, hematology, immunology, and histology."
                ),
                "cutoff_point": "13",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Chemistry, Biology, Physics/Elective Maths)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes (A1-C6) in Chemistry, Biology, and Physics or Elective Mathematics.",
                "additional_requirements": "Competitive merit ranking.",
                "career_opportunities": [
                    {
                        "job_title": "Medical Diagnostic Laboratory Scientist",
                        "job_description": "Performs complex biochemical assays, blood banking screenings, and microbiological cultures to aid diagnostic medical care.",
                        "target_industries": ["Hospital Laboratories", "Noguchi Memorial Institute", "Public Health Reference Labs"],
                        "certifications_prerequisites": "Allied Health Professions Council (AHPC) Ghana registration and licensing examination."
                    }
                ]
            },
            {
                "title": "Doctor of Optometry (OD)",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "School of Allied Health Sciences",
                "department": "Department of Optometry and Visual Science",
                "level": Course.Level.BACHELORS,
                "duration": "6 Years",
                "description": (
                    "A specialized 6-year professional doctorate training eye care clinicians in refractive error management, "
                    "ocular pathology diagnosis, vision therapy, low vision rehabilitation, and contact lens fitting."
                ),
                "cutoff_point": "11",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Chemistry, Biology, Physics)",
                "core_requirements": "Credit passes (A1-B3) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes (A1-B3) in Chemistry, Biology, and Physics or Elective Mathematics.",
                "additional_requirements": "Mandatory entrance interview and visual acuity assessment.",
                "career_opportunities": [
                    {
                        "job_title": "Optometrist / Eye Care Specialist",
                        "job_description": "Conducts comprehensive eye examinations, prescribes corrective optical lenses, detects glaucoma/cataracts, and treats anterior segment disorders.",
                        "target_industries": ["Eye Care Clinics", "Teaching Hospitals", "Optical Retail Franchises", "Community Vision NGOs"],
                        "certifications_prerequisites": "Must pass the Optometry Council of Ghana Licensure Examination and obtain a practice license."
                    }
                ]
            },
            {
                "title": "BEd Mathematics",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "Faculty of Science and Technology Education",
                "department": "Department of Mathematics and ICT Education",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Combines high-level advanced mathematics with modern pedagogical strategies, educational psychology, "
                    "curriculum evaluation, and instructional technology."
                ),
                "cutoff_point": "19",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Elective Maths and 2 related electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit pass (A1-C6) in Elective Mathematics plus two of Physics, Chemistry, Economics, or Geography.",
                "additional_requirements": "Teaching internship placement required in final year.",
                "career_opportunities": [
                    {
                        "job_title": "Senior High School Mathematics Master / Teacher",
                        "job_description": "Instructs students in Core and Elective Mathematics, designs assessments, coaches math competition teams, and evaluates student progress.",
                        "target_industries": ["Ghana Education Service (GES) Senior High Schools", "International Baccalaureate Schools", "Private Academies"],
                        "certifications_prerequisites": "National Teaching Council (NTC) Ghana Teacher Licensure Examination (GTLE) certification."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "University of Education, Winneba",
        "description": (
            "Established in 1992, UEW is specifically charged with training professional educators, pedagogical researchers, "
            "and educational policy leaders for Ghana and West Africa. UEW has pioneered innovative adult and distance education."
        ),
        "website_url": "https://www.uew.edu.gh",
        "location": "Winneba, Central Region",
        "admissions_phone": "+233 3323 22036",
        "admissions_email": "admissions@uew.edu.gh",
        "application_url": "https://sip.uew.edu.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "UEW Admissions Guide 2024/2025",
        "programs": [
            {
                "title": "BEd Early Childhood Education",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "Faculty of Educational Studies",
                "department": "Department of Early Childhood Education",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Specialized pedagogy in cognitive, social, and emotional development of children from birth through age 8. "
                    "Emphasizes play-based learning methodologies, child psychology, special educational needs, and pre-school management."
                ),
                "cutoff_point": "24",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science or Social Studies.",
                "elective_requirements": "Credit passes (A1-C6) in three general subjects across General Arts, Home Economics, Business, or General Science.",
                "additional_requirements": "Child safeguarding background check and health certificate.",
                "career_opportunities": [
                    {
                        "job_title": "Early Childhood Education Director / Teacher",
                        "job_description": "Oversees nursery and kindergarten educational environments, develops age-appropriate curricula, and monitors early developmental milestones.",
                        "target_industries": ["Basic Schools", "Early Learning Centers", "UNICEF Education Programs", "Child Welfare NGOs"],
                        "certifications_prerequisites": "National Teaching Council (NTC) Teacher Licensure."
                    }
                ]
            },
            {
                "title": "BSc Information Technology Education",
                "career_path_trait": CareerPath.Trait.TECH,
                "faculty": "Faculty of Science Education",
                "department": "Department of ICT Education",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Combines information technology skills (programming, networking, databases, educational software development) "
                    "with secondary school pedagogical instructional methodologies."
                ),
                "cutoff_point": "20",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes (A1-C6) in Elective Maths, Physics, Chemistry, or Business electives.",
                "additional_requirements": "School-based teaching internship required.",
                "career_opportunities": [
                    {
                        "job_title": "ICT Educator & Educational Technologist",
                        "job_description": "Teaches computing at senior secondary schools, implements learning management systems (Moodle/Google Classroom), and supports school digital infrastructure.",
                        "target_industries": ["Senior High Schools", "Vocational Training Institutes", "EdTech Companies"],
                        "certifications_prerequisites": "NTC Teacher Licensure; CompTIA A+ or Google Certified Educator."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "Ashesi University",
        "description": (
            "Founded in 2002 by Patrick Awuah, Ashesi University is a pioneering private, non-profit liberal arts university "
            "situated on a hillside campus in Berekuso. Renowned for its strict student-run Honor Code, focus on ethics and leadership, "
            "and world-class engineering and computing education."
        ),
        "website_url": "https://www.ashesi.edu.gh",
        "location": "Berekuso, Eastern Region",
        "admissions_phone": "+233 302 610 330",
        "admissions_email": "admissions@ashesi.edu.gh",
        "application_url": "https://ashesi.edu.gh/admissions/",
        "verified_at": date(2024, 9, 1),
        "verification_source": "Ashesi University Admissions Committee Criteria 2024/2025",
        "programs": [
            {
                "title": "BSc Computer Science",
                "career_path_trait": CareerPath.Trait.TECH,
                "faculty": "Department of Computer Science and Information Systems",
                "department": "Department of Computer Science",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "A world-class liberal arts computer science curriculum emphasizing problem-solving, algorithms, "
                    "human-computer interaction, distributed systems, and entrepreneurship. Students complete real-world capstone software products."
                ),
                "cutoff_point": "Holistic Review (WASSCE Agg 12 or better recommended)",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "Holistic Admissions (WASSCE grades + essays + leadership record + interview)",
                "core_requirements": "Credit passes (A1-C6, A1-B3 strongly preferred) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes in Elective Mathematics and any two other electives in Science, General Arts, or Business.",
                "additional_requirements": "Personal statement essays, letters of recommendation, and admissions interview.",
                "career_opportunities": [
                    {
                        "job_title": "Full-Stack Software Engineer",
                        "job_description": "Builds high-performance user interfaces and backend APIs, designs microservices, and participates in agile engineering teams.",
                        "target_industries": ["Global Tech Giants (Google, Microsoft, Amazon)", "African Unicorns (Flutterwave, Paystack)", "Silicon Valley Startups"],
                        "certifications_prerequisites": "Mastery of JavaScript/TypeScript, React/Next.js, Python, and system architecture design."
                    },
                    {
                        "job_title": "Product Manager",
                        "job_description": "Defines product vision, gathers customer requirements, and leads cross-functional teams of engineers and designers to launch tech products.",
                        "target_industries": ["Fintech", "Software as a Service (SaaS)", "Digital Health", "Venture Incubators"],
                        "certifications_prerequisites": "Certified Scrum Product Owner (CSPO) or Pragmatic Institute Product Management certification."
                    }
                ]
            },
            {
                "title": "BSc Management Information Systems (MIS)",
                "career_path_trait": CareerPath.Trait.BUSINESS,
                "faculty": "Department of Business Administration & Computer Science",
                "department": "Department of MIS",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Bridges business strategy and computer technology. Covers enterprise databases, systems analysis and design, "
                    "business intelligence, digital marketing, and project management."
                ),
                "cutoff_point": "Holistic Review (WASSCE Agg 14 or better recommended)",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "Holistic Admissions (WASSCE grades + essays + leadership record + interview)",
                "core_requirements": "Credit passes in Core Mathematics, English Language, and Integrated Science or Social Studies.",
                "elective_requirements": "Credit passes in Elective Mathematics or Business/Science electives.",
                "additional_requirements": "Personal essay and admissions interview.",
                "career_opportunities": [
                    {
                        "job_title": "Enterprise IT Business Analyst",
                        "job_description": "Analyzes organizational workflows, defines functional IT specifications, and oversees digital transformation initiatives.",
                        "target_industries": ["Management Consulting", "Commercial Banking", "Telecommunications", "Global Logistics"],
                        "certifications_prerequisites": "Certified Business Analysis Professional (CBAP) or PMI Professional in Business Analysis (PMI-PBA)."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "Accra Technical University",
        "description": (
            "Founded in 1949 as Accra Technical Institute, ATU is Ghana's oldest technical institution. "
            "Located in the central business district of Accra, ATU specializes in competency-based technical training, "
            "hands-on engineering, applied sciences, and industrial technologies."
        ),
        "website_url": "https://atu.edu.gh",
        "location": "Barnes Road, Accra, Greater Accra Region",
        "admissions_phone": "+233 302 662 552",
        "admissions_email": "info@atu.edu.gh",
        "application_url": "https://application.atu.edu.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "ATU Admissions Criteria 2024/2025",
        "programs": [
            {
                "title": "BTech Computer Science",
                "career_path_trait": CareerPath.Trait.TECH,
                "faculty": "Faculty of Applied Sciences",
                "department": "Department of Computer Science",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Applied technology programme delivering hands-on skills in web development, database administration, "
                    "network engineering, mobile application construction, and computer systems support."
                ),
                "cutoff_point": "18",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes in Elective Mathematics and any two of Physics, Chemistry, Applied Electricity, or Economics.",
                "additional_requirements": "Direct entry available for HND holders into level 300.",
                "career_opportunities": [
                    {
                        "job_title": "Full-Stack Web Developer",
                        "job_description": "Builds and maintains responsive client websites, database-backed content systems, and REST APIs.",
                        "target_industries": ["Digital Agencies", "Financial Services", "E-commerce Platforms"],
                        "certifications_prerequisites": "JavaScript/Node.js, PHP/Laravel, and relational SQL database proficiency."
                    }
                ]
            },
            {
                "title": "HND Mechanical Engineering",
                "career_path_trait": CareerPath.Trait.PRACTICAL,
                "faculty": "Faculty of Engineering",
                "department": "Department of Mechanical Engineering",
                "level": Course.Level.HND,
                "duration": "3 Years",
                "description": (
                    "Provides practical shop-floor training in machining, welding and fabrication, thermodynamics, "
                    "fluid mechanics, automobile maintenance, and mechanical engineering drawing."
                ),
                "cutoff_point": "24",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE / CTVET Aggregate",
                "core_requirements": "Passes (A1-D7) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Passes in Elective Maths, Physics, Chemistry, Metalwork, Technical Drawing, or Applied Electricity.",
                "additional_requirements": "Industrial attachment required during vacation periods.",
                "career_opportunities": [
                    {
                        "job_title": "Mechanical Plant Maintenance Technician",
                        "job_description": "Maintains manufacturing machinery, performs preventative maintenance overhauls, and repairs pneumatic/hydraulic systems.",
                        "target_industries": ["Food & Beverage Processing", "Mining Operations", "Automotive Assembly Plants", "Power Generation"],
                        "certifications_prerequisites": "Institution of Engineering and Technology (IET Ghana) engineering technician registration."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "Kumasi Technical University",
        "description": (
            "Originally founded in 1954 as Kumasi Technical Institute, KsTU has evolved into an engineering powerhouse "
            "delivering competency-based technical degrees in electrical, civil, mechanical engineering, and applied sciences."
        ),
        "website_url": "https://kstu.edu.gh",
        "location": "Kumasi, Ashanti Region",
        "admissions_phone": "+233 3220 22387",
        "admissions_email": "admissions@kstu.edu.gh",
        "application_url": "https://apply.kstu.edu.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "KsTU Academic Prospectus 2024/2025",
        "programs": [
            {
                "title": "BTech Electrical & Electronic Engineering",
                "career_path_trait": CareerPath.Trait.PRACTICAL,
                "faculty": "Faculty of Engineering and Technology",
                "department": "Department of Electrical Engineering",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Competency-based technical degree covering power systems generation, transmission, industrial automation, "
                    "programmable logic controllers (PLCs), electrical machine drives, and domestic/commercial installation standards."
                ),
                "cutoff_point": "20",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes in Elective Mathematics, Physics, and Chemistry or Applied Electricity.",
                "additional_requirements": "CTVET HND graduates admitted into third year.",
                "career_opportunities": [
                    {
                        "job_title": "Industrial Automation & PLC Technician",
                        "job_description": "Programs and troubleshoots programmable logic controllers, automated conveyor belts, and SCADA monitoring systems in manufacturing factories.",
                        "target_industries": ["Fast-Moving Consumer Goods (FMCG)", "Mining Refineries", "Electricity Company of Ghana (ECG)"],
                        "certifications_prerequisites": "Siemens or Allen-Bradley PLC certified programmer; Energy Commission Ghana Electrical Wiring Inspector license."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "University of Mines and Technology",
        "description": (
            "Located in Tarkwa, Western Region, UMaT is Ghana's specialized engineering institution dedicated to mining, "
            "minerals processing, petroleum engineering, geomatics, and renewable energy technologies."
        ),
        "website_url": "https://umat.edu.gh",
        "location": "Tarkwa, Western Region",
        "admissions_phone": "+233 3123 20324",
        "admissions_email": "admissions@umat.edu.gh",
        "application_url": "https://portal.umat.edu.gh/apply",
        "verified_at": date(2024, 9, 1),
        "verification_source": "UMaT Admissions Guide 2024/2025",
        "programs": [
            {
                "title": "BSc Mining Engineering",
                "career_path_trait": CareerPath.Trait.PRACTICAL,
                "faculty": "Faculty of Mineral Resources Technology",
                "department": "Department of Mining Engineering",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Covers surface and underground mining techniques, drill-and-blast design, rock mechanics, "
                    "mine ventilation, mineral economics, and environmental mine reclamation."
                ),
                "cutoff_point": "14",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Core Math, English, Science + Elective Math, Physics, Chemistry)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes in Elective Mathematics, Physics, and Chemistry.",
                "additional_requirements": "Underground medical fitness clearance.",
                "career_opportunities": [
                    {
                        "job_title": "Mining Engineer / Mine Planning Specialist",
                        "job_description": "Designs open-pit and underground mine layouts, sequences ore extraction, and calculates explosive blast patterns.",
                        "target_industries": ["Gold Mining (Gold Fields, AngloGold Ashanti, Newmont)", "Bauxite & Manganese Mines", "Quarrying Operations"],
                        "certifications_prerequisites": "Inspectorate Division of Minerals Commission of Ghana Statutory Mine Captain / Shift Boss Certificate; GhIE Membership."
                    }
                ]
            },
            {
                "title": "BSc Petroleum Engineering",
                "career_path_trait": CareerPath.Trait.PRACTICAL,
                "faculty": "Faculty of Mineral Resources Technology",
                "department": "Department of Petroleum and Natural Gas Engineering",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Focuses on hydrocarbon reservoir evaluation, drilling engineering, well completion, offshore petroleum production, "
                    "and natural gas processing."
                ),
                "cutoff_point": "11",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Core Math, English, Science + Elective Math, Physics, Chemistry)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes in Elective Mathematics, Physics, and Chemistry.",
                "additional_requirements": "Competitive ranking.",
                "career_opportunities": [
                    {
                        "job_title": "Drilling & Reservoir Engineer",
                        "job_description": "Simulates oil and gas flow through porous reservoir formations and designs offshore deepwater well casings.",
                        "target_industries": ["Upstream Oil & Gas (Eni, Tullow, GNPC)", "Oilfield Services (SLB, Baker Hughes, Halliburton)"],
                        "certifications_prerequisites": "IWCF (International Well Control Forum) certification; Petrel/Eclipse simulation software proficiency."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "University for Development Studies",
        "description": (
            "Established in 1992 in Northern Ghana, UDS is pioneering practical, community-integrated education through its "
            "signature Third Trimester Field Practical Programme (TTFPP) addressing agriculture, medicine, and rural development."
        ),
        "website_url": "https://uds.edu.gh",
        "location": "Tamale, Northern Region",
        "admissions_phone": "+233 3720 93382",
        "admissions_email": "admissions@uds.edu.gh",
        "application_url": "https://admissions.uds.edu.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "UDS Admissions Handbook 2024/2025",
        "programs": [
            {
                "title": "BSc Agriculture Technology",
                "career_path_trait": CareerPath.Trait.PRACTICAL,
                "faculty": "Faculty of Agriculture, Food and Consumer Sciences",
                "department": "Department of Agronomy",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Blends agricultural science, precision farming technology, soil management, agronomy, animal husbandry, "
                    "and agribusiness management with extensive rural field research."
                ),
                "cutoff_point": "22",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes in General Agriculture, Chemistry, Biology, Physics, or Elective Mathematics.",
                "additional_requirements": "Participation in mandatory field immersion practicals (TTFPP).",
                "career_opportunities": [
                    {
                        "job_title": "Agronomist & Commercial Farm Manager",
                        "job_description": "Advises farmers on crop protection, oversees soil nutrition testing, and manages commercial grain and vegetable farming ventures.",
                        "target_industries": ["Ministry of Food and Agriculture (MOFA)", "Commercial Agribusinesses", "Food Processing Companies", "USAID/FAO Projects"],
                        "certifications_prerequisites": "Knowledge of precision farming sensors, irrigation scheduling, and crop protection chemicals."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "Ghana Institute of Management and Public Administration",
        "description": (
            "Established in 1961, GIMPA is Ghana's foremost public administration and executive management institution. "
            "Located at Greenhill, Achimota, GIMPA trains leaders in corporate business, governance, public policy, and law."
        ),
        "website_url": "https://www.gimpa.edu.gh",
        "location": "Greenhill, Achimota, Accra, Greater Accra Region",
        "admissions_phone": "+233 302 401 681",
        "admissions_email": "admissions@gimpa.edu.gh",
        "application_url": "https://admissions.gimpa.edu.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "GIMPA Academic Catalog 2024/2025",
        "programs": [
            {
                "title": "BSc Public Administration",
                "career_path_trait": CareerPath.Trait.BUSINESS,
                "faculty": "School of Public Service and Governance",
                "department": "Department of Public Administration",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Focuses on public sector management, administrative law, public policy formulation, municipal finance, "
                    "human resource administration, and public procurement ethics."
                ),
                "cutoff_point": "18",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science or Social Studies.",
                "elective_requirements": "Credit passes in three electives in General Arts, Business, or Science.",
                "additional_requirements": "Mature applicants must pass the GIMPA entrance examination.",
                "career_opportunities": [
                    {
                        "job_title": "Public Policy & Administration Officer",
                        "job_description": "Drafts policy briefs, evaluates governmental developmental programs, and implements civil service operational reforms.",
                        "target_industries": ["Civil Service of Ghana", "Metropolitan, Municipal, and District Assemblies (MMDAs)", "International NGOs"],
                        "certifications_prerequisites": "Certified Public Administrator or Project Management Professional (PMP) credential."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "University of Professional Studies",
        "description": (
            "Located in Madina, Accra, UPSA is the oldest public university in Ghana that combines academic degrees "
            "with internationally recognized professional business certifications (ICAG, ACCA, CIM, CIMA, ICSA)."
        ),
        "website_url": "https://upsa.edu.gh",
        "location": "Madina, Accra, Greater Accra Region",
        "admissions_phone": "+233 303 937 544",
        "admissions_email": "admissions@upsa.edu.gh",
        "application_url": "https://upsa.edu.gh/admissions/",
        "verified_at": date(2024, 9, 1),
        "verification_source": "UPSA Admissions Prospectus 2024/2025",
        "programs": [
            {
                "title": "BSc Marketing",
                "career_path_trait": CareerPath.Trait.BUSINESS,
                "faculty": "Faculty of Management Studies",
                "department": "Department of Marketing",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Comprehensive study of consumer behavior, brand management, digital marketing, marketing research, "
                    "channel distribution, and integrated marketing communications."
                ),
                "cutoff_point": "16",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science or Social Studies.",
                "elective_requirements": "Credit passes in three Business, General Arts, or Science electives.",
                "additional_requirements": "Merit aggregate calculation.",
                "career_opportunities": [
                    {
                        "job_title": "Brand Strategist & Digital Marketing Manager",
                        "job_description": "Executes data-driven customer acquisition campaigns, brand positioning, and social media marketing strategies.",
                        "target_industries": ["FMCG Multinationals (Unilever, Nestlé)", "Telecom Companies (MTN, Telecel)", "Advertising Agencies"],
                        "certifications_prerequisites": "Chartered Institute of Marketing (CIM UK/Ghana) qualification; Google Ads & Meta Certified Media Planner."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "Accra College of Education",
        "description": (
            "Established in 1909 as the Accra Teacher Training College, AcCE is the premier teacher training college "
            "in Greater Accra, affiliated with the University of Ghana, producing high-caliber basic school teachers."
        ),
        "website_url": "https://acce.edu.gh",
        "location": "East Legon, Accra, Greater Accra Region",
        "admissions_phone": "+233 302 500 120",
        "admissions_email": "info@acce.edu.gh",
        "application_url": "https://admission.coeportal.edu.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "Colleges of Education Secretariat Admission Guidelines 2024/2025",
        "programs": [
            {
                "title": "BEd Primary Education",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "Department of Education",
                "department": "Department of Primary Education",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Prepares dedicated teachers for primary grades 1 through 6. Emphasizes foundational literacy, "
                    "numeracy pedagogy, classroom behavior management, and inclusive education for diverse learning needs."
                ),
                "cutoff_point": "24",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Best 3 Electives)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science or Social Studies.",
                "elective_requirements": "Credit passes in any three electives across General Arts, Science, Business, or Home Economics.",
                "additional_requirements": "Mandatory year-long supported teaching in schools internship.",
                "career_opportunities": [
                    {
                        "job_title": "Primary School Educator / Grade Teacher",
                        "job_description": "Teaches fundamental reading, writing, and arithmetic skills, manages child welfare, and prepares students for basic school transitions.",
                        "target_industries": ["Ghana Education Service (GES) Public Schools", "Private International Academies"],
                        "certifications_prerequisites": "National Teaching Council (NTC) Ghana Teacher Licensure Certificate (GTLE)."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "Wesley College of Education",
        "description": (
            "Founded in 1922 in Kumasi, Wesley College of Education has a century-old tradition of preparing disciplined, "
            "ethical, and inspiring teachers for Ghana's basic education system, affiliated with KNUST."
        ),
        "website_url": "https://wesco.edu.gh",
        "location": "Tafo, Kumasi, Ashanti Region",
        "admissions_phone": "+233 3220 23412",
        "admissions_email": "info@wesco.edu.gh",
        "application_url": "https://admission.coeportal.edu.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "Colleges of Education Secretariat Guidelines 2024/2025",
        "programs": [
            {
                "title": "BEd Science and Mathematics Education (JHS)",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "Department of Science and Mathematics Education",
                "department": "Department of STEM Education",
                "level": Course.Level.BACHELORS,
                "duration": "4 Years",
                "description": (
                    "Focuses on junior high school mathematics and integrated science pedagogy, laboratory experiments, "
                    "educational assessment, and adolescent psychology."
                ),
                "cutoff_point": "20",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Best 3 Core + Best 3 Electives including Elective Maths/Science)",
                "core_requirements": "Credit passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Credit passes in Elective Mathematics, Physics, Chemistry, Biology, or General Science.",
                "additional_requirements": "Supported teaching in schools internship.",
                "career_opportunities": [
                    {
                        "job_title": "JHS Science and Mathematics Teacher",
                        "job_description": "Prepares junior high students for the BECE examinations, conducts hands-on science experiments, and coaches STEM clubs.",
                        "target_industries": ["GES Junior High Schools", "Private STEM Academies"],
                        "certifications_prerequisites": "NTC Ghana Teacher Licensure Certificate."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "Korle Bu Nursing and Midwifery Training College",
        "description": (
            "Located on the premises of Korle Bu Teaching Hospital, this is Ghana's premier nursing training college. "
            "It is celebrated for intensive clinical bed-side instruction and producing top-ranking registered general nurses and midwives."
        ),
        "website_url": "https://nmrckorlebu.edu.gh",
        "location": "Korle Bu, Accra, Greater Accra Region",
        "admissions_phone": "+233 302 665 401",
        "admissions_email": "info@nmrckorlebu.edu.gh",
        "application_url": "https://healthtraining.gov.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "Ministry of Health Health Training Institutions Portal 2024/2025",
        "programs": [
            {
                "title": "Diploma in Registered General Nursing (RGN)",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "School of Nursing",
                "department": "Department of General Nursing",
                "level": Course.Level.DIPLOMA,
                "duration": "3 Years",
                "description": (
                    "Three-year comprehensive diploma preparing students in bedside nursing care, medication administration, "
                    "wound care, patient triage, pediatric care, and surgical nursing at Korle Bu Teaching Hospital."
                ),
                "cutoff_point": "24",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Core English, Math, Science + 3 Electives)",
                "core_requirements": "Passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Passes (A1-C6) in three science, general arts, or home economics electives.",
                "additional_requirements": "Mandatory selection interview and physical fitness verification by Ministry of Health panel.",
                "career_opportunities": [
                    {
                        "job_title": "Registered General Nurse (Staff Nurse)",
                        "job_description": "Provides direct patient care on hospital wards, monitors clinical vital signs, administers intravenous medications, and comforts patients.",
                        "target_industries": ["Government Hospitals", "Teaching Hospitals", "Private Clinics", "Polyclinics"],
                        "certifications_prerequisites": "Must pass the Nursing and Midwifery Council (NMC) of Ghana Licensure Examination and obtain a Professional Nurse PIN."
                    }
                ]
            },
            {
                "title": "Diploma in Registered Midwifery (RM)",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "School of Midwifery",
                "department": "Department of Midwifery",
                "level": Course.Level.DIPLOMA,
                "duration": "3 Years",
                "description": (
                    "Focuses on antenatal care, labor and delivery management, neonatal resuscitation, postpartum recovery, "
                    "and maternal-child healthcare."
                ),
                "cutoff_point": "22",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Core English, Math, Science + 3 Electives)",
                "core_requirements": "Passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Passes (A1-C6) in Chemistry, Biology, Physics, Food & Nutrition, or General Arts subjects.",
                "additional_requirements": "Ministry of Health interview and health clearance.",
                "career_opportunities": [
                    {
                        "job_title": "Registered Midwife (Staff Midwife)",
                        "job_description": "Delivers babies safely, provides antenatal and postnatal care to mothers, and manages reproductive health clinics.",
                        "target_industries": ["Maternity Hospitals", "District Health Centers", "Private Maternity Homes"],
                        "certifications_prerequisites": "NMC of Ghana Midwifery Licensure Examination."
                    }
                ]
            }
        ]
    },
    {
        "lookup_name": "Ho Nurses' Training College",
        "description": (
            "Located in the serene capital of the Volta Region, Ho Nurses' Training College is a leading health "
            "training institution affiliated with the Ministry of Health, offering comprehensive clinical nursing instruction."
        ),
        "website_url": "https://nmtcho.edu.gh",
        "location": "Ho, Volta Region",
        "admissions_phone": "+233 3620 28145",
        "admissions_email": "info@nmtcho.edu.gh",
        "application_url": "https://healthtraining.gov.gh",
        "verified_at": date(2024, 9, 1),
        "verification_source": "Ministry of Health Health Training Institutions Portal 2024/2025",
        "programs": [
            {
                "title": "Diploma in Registered General Nursing (RGN)",
                "career_path_trait": CareerPath.Trait.PEOPLE,
                "faculty": "Department of Nursing",
                "department": "Department of Nursing",
                "level": Course.Level.DIPLOMA,
                "duration": "3 Years",
                "description": (
                    "Practical clinical training program equipping student nurses with essential skills in patient triage, "
                    "vital sign monitoring, infection control, wound dressing, and primary healthcare delivery."
                ),
                "cutoff_point": "24",
                "cutoff_point_year": "2024/2025 Academic Year",
                "cutoff_point_system": "WASSCE Aggregate (Core English, Math, Science + 3 Electives)",
                "core_requirements": "Passes (A1-C6) in Core Mathematics, English Language, and Integrated Science.",
                "elective_requirements": "Passes (A1-C6) in three electives in Science, General Arts, or Home Economics.",
                "additional_requirements": "Ministry of Health oral interview and medical examination.",
                "career_opportunities": [
                    {
                        "job_title": "Registered General Nurse",
                        "job_description": "Delivers inpatient and outpatient care, educates communities on hygiene and wellness, and collaborates with medical doctors.",
                        "target_industries": ["Ho Teaching Hospital", "District Hospitals in Volta/Oti Regions", "CHPS Compounds"],
                        "certifications_prerequisites": "Must pass the Nursing and Midwifery Council (NMC) of Ghana Licensure Examination."
                    }
                ]
            }
        ]
    }
]


class Command(BaseCommand):
    help = "Seeds verified institution profiles, academic programs, cut-off points, requirements, and career opportunities."

    def handle(self, *args, **options):
        institutions_updated = 0
        courses_updated = 0
        courses_created = 0

        # Pre-cache or create career paths by trait
        trait_to_path = {}
        for trait, display_name in CareerPath.Trait.choices:
            path = CareerPath.objects.filter(trait=trait).first()
            if not path:
                path = CareerPath.objects.create(
                    trait=trait,
                    title=f"{display_name} Field",
                    description=f"Educational and career opportunities in {display_name}."
                )
            trait_to_path[trait] = path

        # Clean up Catholic University of Ghana if it accidentally received UG data
        cug = Institution.objects.filter(name="Catholic University of Ghana").first()
        if cug and "Legon" in cug.description:
            cug.description = "Founded in 2003, Catholic University of Ghana (CUG) is a private university located at Fiapre, Sunyani in the Bono Region."
            cug.website_url = "https://cug.edu.gh"
            cug.location = "Fiapre, Sunyani, Bono Region"
            cug.admissions_phone = "+233 3520 94658"
            cug.admissions_email = "admissions@cug.edu.gh"
            cug.application_url = "https://admissions.cug.edu.gh"
            cug.save()
            # Remove UG programs accidentally attached to CUG
            cug.courses.filter(title__in=["BSc Computer Science", "MB ChB Medicine and Surgery", "BSc Administration (Accounting)", "Bachelor of Laws (LLB)", "BSc Nursing"]).delete()

        for inst_data in INSTITUTIONS_DATA:
            lookup = inst_data["lookup_name"]
            inst = (
                Institution.objects.filter(name=lookup).first()
                or Institution.objects.filter(name__iexact=lookup).first()
                or Institution.objects.filter(name__icontains=lookup).first()
            )
            if not inst:
                self.stdout.write(self.style.WARNING(f"Institution not found: {lookup}"))
                continue

            # Update institution details
            inst.description = inst_data["description"]
            inst.website_url = inst_data["website_url"]
            inst.location = inst_data["location"]
            inst.admissions_phone = inst_data["admissions_phone"]
            inst.admissions_email = inst_data["admissions_email"]
            if not inst.application_url:
                inst.application_url = inst_data["application_url"]
            inst.verified_at = inst_data["verified_at"]
            inst.verification_source = inst_data["verification_source"]
            inst.save()
            institutions_updated += 1

            # Seed programs
            for prog in inst_data["programs"]:
                trait = prog["career_path_trait"]
                career_path = trait_to_path.get(trait)
                titles = [prog["title"], *prog.get("aliases", ())]
                course = None
                for title in titles:
                    course = Course.objects.filter(institution=inst, title=title).first()
                    if course:
                        break

                defaults = {
                    # Replacing admissions data must also replace its evidence; never retain a stale source label.
                    'cutoff_source_name': prog.get('cutoff_source_name', ''),
                    'cutoff_source_url': prog.get('cutoff_source_url', ''),
                    'cutoff_source_kind': prog.get('cutoff_source_kind', 'unrecorded'),
                    "faculty": prog.get("faculty", ""),
                    "department": prog.get("department", ""),
                    "level": prog.get("level", Course.Level.BACHELORS),
                    "duration": prog.get("duration", "4 Years"),
                    "description": prog.get("description", ""),
                    "cutoff_point": prog.get("cutoff_point", ""),
                    "cutoff_point_year": prog.get("cutoff_point_year", ""),
                    "cutoff_point_system": prog.get("cutoff_point_system", ""),
                    "core_requirements": prog.get("core_requirements", ""),
                    "elective_requirements": prog.get("elective_requirements", ""),
                    "additional_requirements": prog.get("additional_requirements", ""),
                    "entry_requirements": f"{prog.get('core_requirements', '')} {prog.get('elective_requirements', '')}".strip(),
                }
                opportunities = prog.get("career_opportunities") or []
                if opportunities or course is None:
                    defaults["career_opportunities"] = opportunities
                if course is None or not course.career_path_id:
                    defaults["career_path"] = career_path

                if course is None:
                    course = Course.objects.create(institution=inst, title=prog["title"], **defaults)
                    courses_created += 1
                else:
                    for field, value in defaults.items():
                        setattr(course, field, value)
                    course.title = prog["title"]
                    course.save()
                    courses_updated += 1

                # Link career path to institution
                if career_path and not career_path.institutions.filter(id=inst.id).exists():
                    career_path.institutions.add(inst)

        self.stdout.write(self.style.SUCCESS(
            f"Successfully updated {institutions_updated} institutions; "
            f"created {courses_created} courses, updated {courses_updated} courses."
        ))
