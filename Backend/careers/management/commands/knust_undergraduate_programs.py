"""
KNUST undergraduate programmes, WASSCE subject requirements, and 2024/2025
cut-off aggregates taken from KNUST's official "Entry Requirements and
Guidelines for Selecting an Undergraduate Programme" (Admission_Requirement.pdf).

Cut-off aggregates are published as a guide only and may change by cycle.
"""

from datetime import date

from careers.models import CareerPath, Course

KNUST_LOOKUP_NAME = "Kwame Nkrumah University of Science and Technology"
KNUST_VERIFIED_AT = date(2025, 8, 1)
KNUST_VERIFICATION_SOURCE = (
    "KNUST Entry Requirements and Guidelines for Selecting an Undergraduate Programme "
    "(cut-off aggregates for 2024/2025 admissions)"
)
KNUST_CORE = (
    "Credit passes (A1-C6 in WASSCE, A-D in SSSCE) in English Language, "
    "Core Mathematics, and Integrated Science."
)
KNUST_CUTOFF_YEAR = "2024/2025 Academic Year"
KNUST_CUTOFF_SYSTEM = (
    "WASSCE aggregate of three core subjects (English Language, Mathematics, "
    "Integrated Science) plus three relevant electives. Grade values: A1=1, B2=2, "
    "B3=3, C4–C6=4. KNUST publishes the previous cycle as a guide; cut-offs are not "
    "predetermined and may change with pass rates and programme quota."
)
KNUST_GENERAL_EXTRA = (
    "GTEC minimum for first-degree admission is aggregate 24 or better in six subjects. "
    "Fee-paying, once selected, applies for the entire duration of the programme. "
    "Confirm the current cycle on the KNUST admissions portal."
)
MATURE_EXTRA = (
    "Mature applicants must be at least 25 years at the time of application, satisfy "
    "the programme's WASSCE/SSSCE, A-Level, or HND/Diploma requirements, and may take "
    "an entrance examination and interview."
)
NO_CHEM_B3 = (
    "Applicants who do not offer Chemistry must obtain at least B3 in Integrated Science."
)

TECH = CareerPath.Trait.TECH
PEOPLE = CareerPath.Trait.PEOPLE
CREATIVE = CareerPath.Trait.CREATIVE
BUSINESS = CareerPath.Trait.BUSINESS
PRACTICAL = CareerPath.Trait.PRACTICAL


def _p(
    title,
    trait,
    faculty,
    department,
    electives,
    cutoff="",
    extra="",
    duration="4 Years",
    description="",
    aliases=(),
    level=Course.Level.BACHELORS,
):
    extras = [text for text in (extra, KNUST_GENERAL_EXTRA) if text]
    return {
        "title": title,
        "aliases": tuple(aliases),
        "career_path_trait": trait,
        "faculty": faculty,
        "department": department,
        "level": level,
        "duration": duration,
        "description": description,
        "cutoff_point": cutoff,
        "cutoff_point_year": KNUST_CUTOFF_YEAR if cutoff else "",
        "cutoff_point_system": KNUST_CUTOFF_SYSTEM if cutoff else "",
        "core_requirements": KNUST_CORE,
        "elective_requirements": electives,
        "additional_requirements": " ".join(extras),
        "career_opportunities": [],
    }


AGRIC = "College of Agriculture and Natural Resources"
BUILT = "College of Art and Built Environment"
ENG = "College of Engineering"
HEALTH = "College of Health Sciences"
HUM = "College of Humanities and Social Sciences"
SCI = "College of Science"

ENG_BASE = "Credit passes (A1-C6) in Physics, Elective Mathematics, and Chemistry."
HEALTH_SCI = (
    "Credit passes (A1-C6) in Biology, Chemistry, and Physics or Elective Mathematics."
)
BIOCHEM_ELECTIVES = (
    "Credit passes (A1-C6) in Biology, Chemistry, and either Physics or Elective Mathematics."
)

KNUST_PROGRAMS = [
    _p(
        "BSc Agriculture",
        PRACTICAL,
        AGRIC,
        "Faculty of Agriculture",
        "Credit passes in Chemistry and any two from Physics or Elective Mathematics, "
        "Biology or General Agriculture, Animal Husbandry, Crop Husbandry, or Horticulture.",
        cutoff="20",
        extra=MATURE_EXTRA,
        description="Crop and livestock science, agricultural economics, and extension, taught in the Faculty of Agriculture.",
        aliases=("BSc. Agriculture",),
    ),
    _p(
        "BSc Agricultural Biotechnology",
        PRACTICAL,
        AGRIC,
        "Faculty of Agriculture",
        "Credit passes in Chemistry and any two from Physics or Elective Mathematics, "
        "Biology or General Agriculture, Animal Husbandry, Crop Husbandry, or Horticulture.",
        cutoff="17",
        extra=MATURE_EXTRA,
        description="Applies biotechnology to crop and livestock production and agricultural research.",
        aliases=("BSc. Agricultural Biotechnology",),
    ),
    _p(
        "BSc Agribusiness Management",
        BUSINESS,
        AGRIC,
        "Faculty of Agriculture",
        "Credit passes in three electives from one of: Science (Chemistry, Physics or Mathematics, "
        "and Biology or General Agriculture); Business (Economics, Accounting, Business Management, "
        "Business Mathematics, Costing, Elective Mathematics — Business applicants need at least B3 "
        "in Integrated Science); General Arts (Economics, Geography, and Elective Mathematics — "
        "also need at least B3 in Integrated Science); or General Agriculture (Chemistry, Physics or "
        "Mathematics, and Biology or General Agriculture, Crop Husbandry, or Horticulture).",
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Economics, management, and marketing of agricultural businesses.",
        aliases=("BSc. Agribusiness Management",),
    ),
    _p(
        "BSc Landscape Design and Management",
        PRACTICAL,
        AGRIC,
        "Faculty of Agriculture",
        "Credit passes in three electives from one of: Science (Chemistry, Physics or Mathematics or "
        "Crop Husbandry, Biology or General Agriculture); General Arts (Mathematics, Geography, "
        "Economics, Technical Drawing, General Knowledge in Art); or Visual Art (General Knowledge "
        "in Art, Graphic Design, Chemistry, Picture Making, Painting, Sculpture).",
        cutoff="17",
        extra=MATURE_EXTRA,
        description="Designs and manages landscapes, parks, and outdoor environments.",
        aliases=("BSc. Landscape Design and Management",),
    ),
    _p(
        "BSc Natural Resource Management",
        PRACTICAL,
        AGRIC,
        "Faculty of Natural Resource Management",
        "Credit passes in Chemistry, Physics or Elective Mathematics, and Biology or General Agriculture.",
        cutoff="18",
        extra=MATURE_EXTRA + " Diploma holders need two years’ post-diploma field experience and an interview.",
        description="Manages forests, wildlife, and other natural resources.",
        aliases=("BSc Natural Resources Management", "BSc. Natural Resource Management", "BSc. Natural Resources Management"),
    ),
    _p(
        "BSc Forest Resources Technology",
        PRACTICAL,
        AGRIC,
        "Faculty of Natural Resource Management",
        "Credit passes in Chemistry, Physics or Elective Mathematics, and Biology or General Agriculture.",
        cutoff="24",
        extra=MATURE_EXTRA,
        description="Applied forestry, wood science, and forest operations.",
        aliases=("BSc. Forest Resources Technology", "BSc Forest Resource Technology"),
    ),
    _p(
        "BSc Aquaculture and Water Resource Management",
        PRACTICAL,
        AGRIC,
        "Faculty of Natural Resource Management",
        "Credit passes in Chemistry, Physics or Elective Mathematics, and Biology or General Agriculture.",
        cutoff="20",
        extra=MATURE_EXTRA,
        description="Fish farming, aquatic ecology, and water resource management.",
        aliases=("BSc. Aquaculture and Water Resource Management", "BSc Aquaculture and Water Resources Management"),
    ),
    _p(
        "BSc Packaging Technology",
        PRACTICAL,
        AGRIC,
        "Faculty of Natural Resource Management",
        "Credit passes in three electives from Science, General Arts, Visual Art, Technical, or Home Economics.",
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Designs and evaluates packaging materials and systems.",
        aliases=("BSc. Packaging Technology",),
    ),
    _p(
        "BSc Architecture",
        CREATIVE,
        BUILT,
        "Faculty of Built Environment",
        "Credit passes in Elective Mathematics and any two from: Technical (Technical Drawing or "
        "Engineering Science, Woodwork or Metalwork, Building Construction); General Science "
        "(Biology, Chemistry, Physics); Visual Art (General Knowledge in Art, Graphic Design, "
        "Picture Making); or General Arts (Economics, Geography, Government, History).",
        cutoff="07",
        extra=(
            "Mature applicants must show interest in architectural design; office experience or CAD "
            "skill is not a substitute for the subject requirements. A written and oral examination "
            "may be required. " + MATURE_EXTRA
        ),
        description="Architectural design, building technology, and environmental design.",
        aliases=("BSc. Architecture", "BSc Architecture"),
    ),
    _p(
        "BSc Construction Technology and Management",
        PRACTICAL,
        BUILT,
        "Faculty of Built Environment",
        "Credit passes in Elective Mathematics and any two from Technical Drawing or Engineering "
        "Science, Woodwork, Building Construction, Metalwork, Chemistry, Physics, Economics, or Geography.",
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Construction methods, site management, and building technology (Building Technology).",
        aliases=("BSc. Construction Technology and Management",),
    ),
    _p(
        "BSc Quantity Surveying and Construction Economics",
        PRACTICAL,
        BUILT,
        "Faculty of Built Environment",
        "Credit passes in Elective Mathematics and any two from Chemistry, Economics, Geography, "
        "Technical Drawing, Building Construction, and Physics.",
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Measurement, costing, and commercial management of construction projects.",
        aliases=("BSc. Quantity Surveying and Construction Economics",),
    ),
    _p(
        "BSc Development Planning",
        PRACTICAL,
        BUILT,
        "Faculty of Built Environment",
        "Credit passes in three electives: three from Group A, three from Group B, or two from one "
        "group and one from the other. Group A: Geography, Economics, Government or History, "
        "Elective Mathematics, General Knowledge in Art. Group B: Introduction to Business Management, "
        "Accounting, Business Mathematics and Costing.",
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Urban, regional, and development planning.",
        aliases=("BSc. Development Planning",),
    ),
    _p(
        "BSc Human Settlement Planning",
        PRACTICAL,
        BUILT,
        "Faculty of Built Environment",
        "Credit passes in three Group A subjects including Geography, or two Group A subjects "
        "including Geography plus one from Group B. Group A: Economics, Introduction to Business "
        "Management, Geography, Government, Mathematics, Financial Accounting, Cost Accounting, "
        "Graphic Design. Group B: Accounting, Technical Drawing, Graphic Design, Picture Making, "
        "Sculpture, Physics, Painting, History, Building Technology, Woodwork, Metalwork, General "
        "Knowledge in Art.",
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Planning of towns, settlements, and spatial development.",
        aliases=("BSc. Human Settlement Planning",),
    ),
    _p(
        "BSc Land Economy",
        BUSINESS,
        BUILT,
        "Faculty of Built Environment",
        "Credit passes in three electives: either Economics, Geography, and a third relevant subject "
        "(preferably Accounting, Business Management, Government, Business Mathematics, French, "
        "Literature in English, History, Building Construction, Technical Drawing, or Mathematics); "
        "or Economics and two others from Elective Mathematics, Geography, Accounting, Business "
        "Management, Business Mathematics, Government, French, Building Construction, Technical "
        "Drawing, and General Knowledge in Art.",
        cutoff="08",
        extra=MATURE_EXTRA + " HND/OND Estate Management holders may enter year 1 or 2 after interview, depending on CWA.",
        description="Valuation, land management, and property economics.",
        aliases=("BSc. Land Economy",),
    ),
    _p(
        "BSc Real Estate",
        BUSINESS,
        BUILT,
        "Faculty of Built Environment",
        "Same WASSCE electives as Land Economy: Economics with Geography and a relevant third subject, "
        "or Economics and two others from the listed business, arts, and technical subjects.",
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Property development, investment, and real estate management.",
        aliases=("BSc. Real Estate",),
    ),
    _p(
        "BFA Fine Art and Curatorial Practice",
        CREATIVE,
        BUILT,
        "Faculty of Art",
        "Credit passes in three electives including General Knowledge in Art plus two others from "
        "Visual Art, Home Economics, Technical, Science, General Arts, or Business.",
        cutoff="16",
        extra=MATURE_EXTRA + " HND Creative Art holders may enter year 2 or 3 after interview.",
        description="Studio practice in fine art with curatorial studies.",
        aliases=("BFA. Fine Art and Curatorial Practice", "BFA Painting and Sculpture"),
    ),
    _p(
        "BA Communication Design",
        CREATIVE,
        BUILT,
        "Faculty of Art",
        "Credit passes in Graphic Design, General Knowledge in Art, ICT, and any other Visual Arts "
        "elective except Leatherwork, Basketry, and Bead making.",
        cutoff="11",
        extra=MATURE_EXTRA + " Shortlisted mature applicants take a practical examination and interview.",
        description="Graphic design, branding, and visual communication (Communication Design).",
        aliases=("BA. Communication Design", "BA Communication Design (Graphic Design)", "BA. Communication Design (Graphic Design)"),
    ),
    _p(
        "BA Integrated Rural Art and Industry",
        CREATIVE,
        BUILT,
        "Faculty of Art",
        "Credit passes in three from Picture Making, Leatherwork, Graphic Design, Textiles, Jewellery, "
        "Basketry, Sculpture, Ceramics, General Knowledge in Art, Management in Living, Clothing & "
        "Textiles, Food and Nutrition, Physics, Chemistry, Mathematics, Biology, Religious Studies, "
        "Construction, Economics, History, Akan, Geography, Literature in English, Business Management, "
        "Accounting, Costing, and ICT. Technical-programme applicants may use three technical subjects "
        "such as Welding and Fabrication, Digital Design, Industrial Mechanics, Wood or Furniture "
        "Construction, Creative Art Technology, Building Construction, General Textiles, Fashion Design "
        "Technology, or Visual Communication Technology.",
        cutoff="15",
        extra=MATURE_EXTRA + " A portfolio of artworks and a practical examination may be required.",
        description="Craft, rural enterprise, and industrial art.",
        aliases=("BA. Integrated Rural Art and Industry",),
    ),
    _p(
        "BA Publishing Studies",
        CREATIVE,
        BUILT,
        "Faculty of Art",
        "Credit passes in three electives from Visual Arts (General Knowledge in Art, Picture Making "
        "and/or Graphic Design plus Textiles, Sculpture, or Leatherwork); General Arts; Business; "
        "Vocational/Home Economics; or Science (Biology, Chemistry, plus Mathematics or Physics).",
        cutoff="12",
        extra=MATURE_EXTRA,
        description="Editing, production, and the business of publishing.",
        aliases=("BA. Publishing Studies",),
    ),
    _p(
        "BA Metal Product Design Technology",
        CREATIVE,
        BUILT,
        "Faculty of Art",
        "Credit passes in three electives from Visual Art, Home Economics, Technical, or Science.",
        cutoff="16",
        extra=MATURE_EXTRA,
        description="Metal product design, jewellery, and related studio technology.",
        aliases=("BA. Metal Product Design Technology", "BSc Metal Product Design Technology", "BSc. Metal Product Design Technology"),
    ),
    _p(
        "BSc Textile Design and Technology",
        CREATIVE,
        BUILT,
        "Faculty of Art",
        "Credit passes in three electives from Visual Arts, Home Economics, Technical, Science, General Arts, or Business.",
        cutoff="13",
        extra=MATURE_EXTRA,
        description="Textile design, dyeing, weaving, and fabric technology.",
        aliases=("BSc. Textile Design and Technology",),
    ),
    _p(
        "BSc Fashion Design",
        CREATIVE,
        BUILT,
        "Faculty of Art",
        "Credit passes in three electives from Visual Arts, Home Economics, Technical, Science, General Arts, or Business.",
        cutoff="11",
        extra=MATURE_EXTRA,
        description="Fashion design, garment construction, and apparel technology.",
        aliases=("BSc. Fashion Design",),
    ),
    _p(
        "BFA Ceramics",
        CREATIVE,
        BUILT,
        "Faculty of Art",
        "Credit passes in three electives from Visual Art, Home Economics, or General Arts.",
        extra=MATURE_EXTRA,
        description="Studio ceramics and ceramic art practice.",
        aliases=("BFA. Ceramics",),
    ),
    _p(
        "BSc Ceramics Technology",
        PRACTICAL,
        BUILT,
        "Faculty of Art",
        "Credit passes in three electives from one grouping: Visual Art (Ceramics, General Knowledge "
        "in Art, and Chemistry or Mathematics or Physics); Science (Mathematics, Chemistry, Physics "
        "or Biology); or Technical (Technical Drawing, Building Construction, Applied Electricity, "
        "Auto Mechanics, Electronics, Physics).",
        cutoff="23",
        extra=MATURE_EXTRA,
        description="Industrial ceramics and ceramic materials technology.",
        aliases=("BSc. Ceramics Technology", "BSc Ceramic Technology"),
    ),
    _p(
        "BEd Junior High School Education",
        PEOPLE,
        BUILT,
        "Faculty of Educational Studies",
        "Credit passes in three electives from Science, General Agriculture, and ICT (Mathematics, "
        "Science, ICT, or Agricultural Science specialisms); Visual Art (Visual Art specialism); or "
        "General Arts including History or Geography (History or Geography specialisms).",
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Prepares teachers for JHS with specialisms in Mathematics, Science, ICT, Agricultural Science, Visual Art, History, or Geography.",
        aliases=("B.Ed. Junior High School Education", "B.Ed. Junior High School Specialism", "BEd Junior High School Specialism"),
    ),
    _p(
        "BSc Agricultural Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE + " Technical Drawing or Engineering Science, General Agriculture, Biology, Metalwork, "
        "Auto Mechanics, Applied Electricity, or Building Construction may replace Chemistry. " + NO_CHEM_B3,
        cutoff="13",
        extra=MATURE_EXTRA,
        description="Farm machinery, irrigation, and processing systems.",
        aliases=("BSc. Agricultural Engineering",),
    ),
    _p(
        "BSc Chemical Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE,
        cutoff="07",
        extra=MATURE_EXTRA,
        description="Process design, reaction engineering, and industrial chemistry.",
        aliases=("BSc. Chemical Engineering",),
    ),
    _p(
        "BSc Civil Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE,
        cutoff="07",
        extra=MATURE_EXTRA,
        description="Structures, transportation, water, and geotechnical engineering.",
        aliases=("BSc. Civil Engineering",),
    ),
    _p(
        "BSc Materials Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE,
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Structure, properties, and processing of engineering materials.",
        aliases=("BSc. Materials Engineering",),
    ),
    _p(
        "BSc Mechanical Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE + " Metalwork, Auto Mechanics, Applied Electricity, Technical Drawing, Building "
        "Construction, or Woodwork may replace Chemistry. " + NO_CHEM_B3,
        cutoff="07",
        extra=MATURE_EXTRA + " Mature applicants need at least three years’ relevant work experience.",
        description="Design, manufacture, and maintenance of mechanical systems.",
        aliases=("BSc. Mechanical Engineering",),
    ),
    _p(
        "BSc Aerospace Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE + " Metalwork, Auto Mechanics, Applied Electricity, Technical Drawing, Building "
        "Construction, or Woodwork may replace Chemistry. " + NO_CHEM_B3,
        cutoff="07",
        extra=MATURE_EXTRA,
        description="Aircraft structures, propulsion, and flight systems.",
        aliases=("BSc. Aerospace Engineering",),
    ),
    _p(
        "BSc Petroleum Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE,
        cutoff="06",
        extra=MATURE_EXTRA,
        description="Exploration, drilling, and production of oil and gas.",
        aliases=("BSc. Petroleum Engineering",),
    ),
    _p(
        "BSc Geological Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE,
        cutoff="08",
        extra=MATURE_EXTRA,
        description="Engineering applications of geology, including site investigation and mineral resources.",
        aliases=("BSc. Geological Engineering",),
    ),
    _p(
        "BSc Geomatic Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE + " Geography, Applied Electricity, or Electronics may replace Chemistry. " + NO_CHEM_B3,
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Surveying, mapping, GIS, and geodetic measurement (Geodetic Engineering).",
        aliases=("BSc. Geomatic Engineering", "BSc Geomatic (Geodetic) Engineering", "BSc. Geomatic (Geodetic) Engineering"),
    ),
    _p(
        "BSc Electrical and Electronic Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE + " Basic/Applied Electricity, Basic Electronics, or ICT may replace Chemistry. " + NO_CHEM_B3,
        cutoff="06",
        extra=MATURE_EXTRA,
        description="Power, electronics, and electrical systems engineering.",
        aliases=("BSc. Electrical and Electronic Engineering", "BSc Electrical/Electronic Engineering", "BSc. Electrical/Electronic Engineering"),
    ),
    _p(
        "BSc Computer Engineering",
        TECH,
        ENG,
        "College of Engineering",
        ENG_BASE + " Applied Electricity, Electronics, or ICT may replace Chemistry. " + NO_CHEM_B3,
        cutoff="06",
        extra=MATURE_EXTRA,
        description="Computer hardware, embedded systems, and software-hardware integration.",
        aliases=("BSc. Computer Engineering",),
    ),
    _p(
        "BSc Telecommunication Engineering",
        TECH,
        ENG,
        "College of Engineering",
        ENG_BASE + " Applied Electricity, Electronics, or ICT may replace Chemistry. " + NO_CHEM_B3,
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Telecommunications networks, signal processing, and wireless systems.",
        aliases=("BSc. Telecommunication Engineering", "BSc Telecommunications Engineering"),
    ),
    _p(
        "BSc Biomedical Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE + " Applied Electricity, Electronics, ICT, or Biology may replace Chemistry. " + NO_CHEM_B3,
        cutoff="06",
        extra=MATURE_EXTRA,
        description="Engineering applied to medical devices, imaging, and clinical systems.",
        aliases=("BSc. Biomedical Engineering",),
    ),
    _p(
        "BSc Petrochemical Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE,
        cutoff="07",
        extra=MATURE_EXTRA,
        description="Conversion of petroleum feedstocks into fuels and chemicals.",
        aliases=("BSc. Petrochemical Engineering",),
    ),
    _p(
        "BSc Metallurgical Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        ENG_BASE,
        cutoff="11",
        extra=MATURE_EXTRA,
        description="Extraction and processing of metals and alloys.",
        aliases=("BSc. Metallurgical Engineering",),
    ),
    _p(
        "BSc Automobile Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        "Credit passes in Physics, Elective Mathematics, and one of Chemistry, Metalwork, Auto Mechanics, "
        "Applied Electricity, Technical Drawing, Building Construction, or Woodwork. " + NO_CHEM_B3,
        cutoff="10",
        extra=MATURE_EXTRA + " Mature applicants need at least three years’ relevant work experience.",
        description="Vehicle design, automotive systems, and maintenance engineering.",
        aliases=("BSc. Automobile Engineering",),
    ),
    _p(
        "BSc Industrial Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        "Credit passes in Physics, Elective Mathematics, and one of Chemistry, Metalwork, Auto Mechanics, "
        "Applied Electricity, Technical Drawing, Building Construction, or Woodwork. " + NO_CHEM_B3,
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Process optimisation, quality, and production systems.",
        aliases=("BSc. Industrial Engineering",),
    ),
    _p(
        "BSc Marine Engineering",
        PRACTICAL,
        ENG,
        "College of Engineering",
        "Credit passes in Physics, Elective Mathematics, and one of Chemistry, Metalwork, Auto Mechanics, "
        "Applied Electricity, Technical Drawing, Building Construction, or Woodwork. " + NO_CHEM_B3,
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Ship propulsion, marine systems, and seagoing plant.",
        aliases=("BSc. Marine Engineering",),
    ),
    _p(
        "BSc Human Biology (Medicine)",
        PEOPLE,
        HEALTH,
        "School of Medicine and Dentistry",
        HEALTH_SCI,
        cutoff="06",
        duration="6 Years",
        extra=(
            "Followed by a three-year clinical programme for the MB ChB degree. "
            "Shortlisted applicants must pass an interview."
        ),
        description="Pre-clinical human biology leading to the MB ChB medicine programme.",
        aliases=("BSc. Human Biology (Medicine)", "Human Biology (Medicine) (MBChB)", "MB ChB Medicine and Surgery"),
    ),
    _p(
        "Bachelor of Dental Surgery (BDS)",
        PEOPLE,
        HEALTH,
        "School of Medicine and Dentistry",
        HEALTH_SCI,
        cutoff="06",
        duration="6 Years",
        extra="Fee-paying only. Followed by a three-year clinical programme. Shortlisted applicants must pass an interview.",
        description="Professional dental surgery training (fee-paying).",
        aliases=("Bachelor of Dental Surgery (BDS) (Fee-Paying Only)",),
    ),
    _p(
        "Doctor of Veterinary Medicine (DVM)",
        PEOPLE,
        HEALTH,
        "School of Veterinary Medicine",
        HEALTH_SCI + " Animal Husbandry is accepted in place of Biology.",
        cutoff="10",
        duration="6 Years",
        extra=MATURE_EXTRA + " Diploma holders from recognised veterinary schools need three years’ relevant experience.",
        description="Professional veterinary medicine training.",
        aliases=("Doctor of Veterinary Medicine", "Doctor of Veterinary MedicinE (DVM)"),
    ),
    _p(
        "BSc Medical Laboratory Science",
        PEOPLE,
        HEALTH,
        "Faculty of Allied Health Sciences",
        HEALTH_SCI,
        cutoff="07",
        extra=MATURE_EXTRA + " Relevant diploma/HND holders may enter year 2 or 3 after interview and post-qualification experience.",
        description="Clinical laboratory diagnosis across haematology, microbiology, and chemical pathology.",
        aliases=("BSc. Medical Laboratory Science",),
    ),
    _p(
        "BSc Nursing",
        PEOPLE,
        HEALTH,
        "Faculty of Allied Health Sciences",
        HEALTH_SCI + " Home Economics backgrounds are not eligible for BSc Nursing at KNUST.",
        cutoff="07",
        extra=(
            "Emergency option is for practising registered general nurses with a diploma, at least two "
            "years’ clinical experience, age 25+, and an interview. " + MATURE_EXTRA
        ),
        description="Professional nursing at degree level (also listed as BSc General Nursing).",
        aliases=("BSc. Nursing", "BSc General Nursing", "BSc. General Nursing"),
    ),
    _p(
        "BSc Midwifery",
        PEOPLE,
        HEALTH,
        "Faculty of Allied Health Sciences",
        HEALTH_SCI,
        cutoff="08",
        extra="Females only for the regular programme. Top-up and sandwich routes are for registered midwives with a diploma, two years’ clinical experience, age 25+, and an interview.",
        description="Professional midwifery at degree level.",
        aliases=("BSc. Midwifery",),
    ),
    _p(
        "BSc Physiotherapy and Sports Science",
        PEOPLE,
        HEALTH,
        "Faculty of Allied Health Sciences",
        HEALTH_SCI,
        cutoff="12",
        extra=(
            "Applicants must be declared medically fit by the University Hospital, complete a physical "
            "fitness assessment, and pass a written and/or oral interview. Relevant diploma holders with "
            "three years’ work may enter year two."
        ),
        description="Physiotherapy, exercise science, and sports performance.",
        aliases=("BSc. Physiotherapy and Sports Science",),
    ),
    _p(
        "Doctor of Pharmacy (PharmD)",
        PEOPLE,
        HEALTH,
        "Faculty of Pharmacy and Pharmaceutical Sciences",
        HEALTH_SCI,
        cutoff="06",
        duration="6 Years",
        extra=MATURE_EXTRA + " A two-year PharmD top-up is available for practising pharmacists (degree plus three years’ post-registration experience and interview).",
        description="Six-year clinical pharmacy doctorate.",
        aliases=("Doctor of Pharmacy (Pharm D)", "Pharm D (Doctor of Pharmacy)", "Doctor of Pharmacy"),
    ),
    _p(
        "Bachelor of Herbal Medicine (BHM)",
        PEOPLE,
        HEALTH,
        "Faculty of Pharmacy and Pharmaceutical Sciences",
        HEALTH_SCI,
        cutoff="14",
        extra=MATURE_EXTRA,
        description="Herbal and complementary medicine with a biomedical science foundation.",
        aliases=("Bachelor of Herbal Medicine",),
    ),
    _p(
        "BSc Medical Imaging",
        PEOPLE,
        HEALTH,
        "Faculty of Allied Health Sciences",
        HEALTH_SCI,
        cutoff="07",
        extra=MATURE_EXTRA,
        description="Diagnostic radiography and medical imaging.",
        aliases=("BSc. Medical Imaging",),
    ),
    _p(
        "BSc Disability and Rehabilitation Studies",
        PEOPLE,
        HEALTH,
        "School of Public Health",
        "Credit passes in three electives from General Science, General Arts, Business, Visual Art, or Home Economics.",
        cutoff="13",
        extra=MATURE_EXTRA,
        description="Disability studies, rehabilitation, and inclusive practice.",
        aliases=("BSc. Disability and Rehabilitation Studies",),
    ),
    _p(
        "BA History",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in History or Government and any one from Economics, Geography, French, "
        "Ghanaian Language, Literature in English, Religious Studies, or another General Arts elective, "
        "plus a pass in Social Studies.",
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Historical study with a Ghanaian and African focus.",
        aliases=("BA. History",),
    ),
    _p(
        "BA Political Studies",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in History or Government and any one from Economics, Geography, French, "
        "Ghanaian Language, Literature in English, Religious Studies, or another General Arts elective, "
        "plus a pass in Social Studies.",
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Politics, government, and public affairs.",
        aliases=("BA. Political Studies",),
    ),
    _p(
        "Bachelor of Public Administration",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in three electives from General Arts, Business, General Science, Home Economics, or Visual Art.",
        cutoff="11",
        extra=MATURE_EXTRA,
        description="Public sector administration and policy.",
        aliases=("Bachelor of Public Administration",),
    ),
    _p(
        "BA Geography and Rural Development",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in Geography and any two from Economics, Government, French, Literature in "
        "English, Religious Studies, History, Elective Mathematics, Akan, or another General Arts elective.",
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Human geography, rural development, and spatial analysis.",
        aliases=("BA. Geography and Rural Development",),
    ),
    _p(
        "BA English",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in three from Literature in English, French, History, Government, Economics, "
        "Geography, Akan, Religious Studies, or another General Arts subject.",
        cutoff="13",
        extra=MATURE_EXTRA,
        description="English language, literature, and related arts subjects.",
        aliases=("BA. English",),
    ),
    _p(
        "BA French and Francophone Studies",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "A good pass in French (A1-B3) plus any two from History, Religious Studies, Economics, "
        "Geography, Government, Literature in English, Business Management, Ghanaian Language, or "
        "another General Arts elective.",
        cutoff="14",
        extra=MATURE_EXTRA,
        description="French language and Francophone cultures.",
        aliases=("BA. French and Francophone Studies",),
    ),
    _p(
        "BA Akan Language and Culture",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in Akan (Asante Twi, Fante, or Akuapem Twi) and any two from History, Geography, "
        "Literature in English, French, Economics, Religious Studies, Government, and Business Management.",
        cutoff="22",
        extra=MATURE_EXTRA,
        description="Akan language, literature, and culture.",
        aliases=("BA. Akan Language and Culture",),
    ),
    _p(
        "BA Linguistics",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in three electives: three from Group A, two from A and one from B, or one from "
        "A and two from B. Group A: English Literature, Ghanaian Language, Foreign Language (e.g. French). "
        "Group B: History, Geography, Economics, Religious Studies, Government, Business Management.",
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Scientific study of language.",
        aliases=("BA. Linguistics",),
    ),
    _p(
        "BA Media and Communication Studies",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in any three elective subjects.",
        cutoff="09",
        extra=MATURE_EXTRA + " A relevant diploma (Second Class Lower or better) in communication-related studies may be considered.",
        description="Media, journalism, and communication studies.",
        aliases=("BA. Media and Communication Studies",),
    ),
    _p(
        "BA Sociology",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in three from History, Geography, Literature in English, French, Ghanaian "
        "Language, Government, Business Management, Elective Mathematics, Economics, other General "
        "Arts electives, or Science electives.",
        cutoff="11",
        extra=MATURE_EXTRA,
        description="Sociological theory and social research.",
        aliases=("BA. Sociology",),
    ),
    _p(
        "BA Social Work",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in three from History, Geography, Literature in English, French, Ghanaian "
        "Language, Government, Business Management, Elective Mathematics, Economics, other General "
        "Arts electives, or Science electives.",
        cutoff="11",
        extra=MATURE_EXTRA + " Relevant Social Work/Social Administration diplomas may enter year two after examination and interview.",
        description="Professional social work practice and social administration.",
        aliases=("BA. Social Work",),
    ),
    _p(
        "BA Religion and Human Development",
        PEOPLE,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in three General Arts subjects, including Christian Religious Studies or Islamic Religious Studies.",
        cutoff="20",
        extra=MATURE_EXTRA,
        description="Religion, ethics, and human development (also listed as Religious Studies).",
        aliases=("BA. Religion and Human Development", "BA Religious Studies", "BA. Religious Studies (BA. Religion and Human Development)"),
    ),
    _p(
        "BA Economics",
        BUSINESS,
        HUM,
        "Faculty of Social Sciences",
        "Credit passes in Elective Mathematics and any two from General Arts, Business, General Science, "
        "Technical, Home Economics, or Visual Arts electives listed in the KNUST guide.",
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Economic theory, policy, and quantitative methods.",
        aliases=("BA. Economics",),
    ),
    _p(
        "Bachelor of Laws (LLB)",
        PEOPLE,
        HUM,
        "Faculty of Law",
        "Credit passes in three electives from General Arts, Business, Visual Art, or General Science.",
        cutoff="06",
        extra=(
            "Mature non-degree applicants (25+) take an entrance examination and interview and follow "
            "the four-year programme. Degree holders may apply for the three-year parallel LLB after "
            "examination and interview."
        ),
        description="Undergraduate law degree.",
        aliases=("LLB", "Bachelor of Law (LLB)"),
    ),
    _p(
        "BSc Business Administration (Human Resource Management / Management)",
        BUSINESS,
        HUM,
        "KNUST School of Business",
        "Credit passes in three electives from Business, General Arts, General Science, or Vocational/Home Economics.",
        cutoff="07",
        extra=MATURE_EXTRA,
        description="Human resource management and general management options.",
        aliases=(
            "BSc. Business Administration (Human Resource Management / Management)",
            "BSc Business Administration (Human Resource Mgt./Management)",
            "BSc Business Administration",
        ),
    ),
    _p(
        "BSc Business Administration (Marketing / International Business)",
        BUSINESS,
        HUM,
        "KNUST School of Business",
        "Credit passes in three electives from Business, General Arts, General Science, or Vocational/Home Economics.",
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Marketing and international business options.",
        aliases=("BSc. Business Administration (Marketing/International Business)",),
    ),
    _p(
        "BSc Business Administration (Accounting / Banking and Finance)",
        BUSINESS,
        HUM,
        "KNUST School of Business",
        "Credit passes in three electives from Business, General Arts, or General Science.",
        cutoff="07",
        extra=MATURE_EXTRA,
        description="Accounting and banking & finance options.",
        aliases=("BSc. Business Administration (Accounting / Banking and Finance)", "BSc. Business Administration (Accounting/Banking and Finance)"),
    ),
    _p(
        "BSc Business Administration (Logistics and Supply Chain Management / Business Information Technology)",
        BUSINESS,
        HUM,
        "KNUST School of Business",
        "Credit passes in three electives from Business, General Arts, or General Science.",
        cutoff="08",
        extra=MATURE_EXTRA,
        description="Logistics/supply chain or business information technology options.",
        aliases=(
            "BSc. Business Administration (Logistics and Supply Chain Management/Business Information Technology)",
            "BSc Business Administration (Logistics and Supply Chain Management / Business Information Technology)",
        ),
    ),
    _p(
        "BSc Hospitality and Tourism Management",
        BUSINESS,
        HUM,
        "KNUST School of Business",
        "Credit passes in three electives from Business, General Arts, General Science, or Vocational/Home Economics.",
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Hotel, restaurant, tourism, and events management.",
        aliases=("BSc. Hospitality and Tourism Management",),
    ),
    _p(
        "BSc Biochemistry",
        PEOPLE,
        SCI,
        "Faculty of Biosciences",
        BIOCHEM_ELECTIVES,
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Molecular life sciences and biochemical processes.",
        aliases=("BSc. Biochemistry",),
    ),
    _p(
        "BSc Food Science and Technology",
        PRACTICAL,
        SCI,
        "Faculty of Biosciences",
        BIOCHEM_ELECTIVES,
        cutoff="11",
        extra=MATURE_EXTRA,
        description="Food chemistry, processing, and safety.",
        aliases=("BSc. Food Science and Technology", "Food Science and Technology"),
    ),
    _p(
        "BSc Dietetics",
        PEOPLE,
        SCI,
        "Faculty of Biosciences",
        "Credit passes in Biology, Chemistry, and Physics or Elective Mathematics; or Food & Nutrition, "
        "Management in Living, and Chemistry or Biology.",
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Clinical dietetics and therapeutic nutrition.",
        aliases=("BSc. Dietetics", "BSc Dietetics"),
    ),
    _p(
        "BSc Human Nutrition",
        PEOPLE,
        SCI,
        "Faculty of Biosciences",
        "Credit passes in Biology, Chemistry, and Physics or Elective Mathematics; or Food & Nutrition, "
        "Management in Living, and Chemistry or Biology.",
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Human nutrition science and community nutrition.",
        aliases=("BSc. Human Nutrition", "BSc Human Nutrition"),
    ),
    _p(
        "BSc Biological Sciences",
        PEOPLE,
        SCI,
        "Faculty of Biosciences",
        BIOCHEM_ELECTIVES,
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Broad biological sciences across organismal and molecular biology.",
        aliases=("BSc. Biological Science", "BSc Biological Science", "BSc. Biological Sciences"),
    ),
    _p(
        "BSc Environmental Science",
        PRACTICAL,
        SCI,
        "Faculty of Biosciences",
        BIOCHEM_ELECTIVES + " Agricultural Science is accepted in place of Biology.",
        cutoff="12",
        extra=MATURE_EXTRA,
        description="Environmental systems, pollution, and conservation science.",
        aliases=("BSc. Environmental Science", "BSc Environmental Sciences", "BSc. Environmental Sciences"),
    ),
    _p(
        "Doctor of Optometry (OD)",
        PEOPLE,
        SCI,
        "Faculty of Biosciences",
        "Credit passes in Biology, Physics, and either Chemistry or Elective Mathematics. Shortlisted applicants must pass an interview.",
        cutoff="06",
        duration="6 Years",
        extra=MATURE_EXTRA,
        description="Six-year professional optometry doctorate.",
        aliases=("Doctor of Optometry",),
    ),
    _p(
        "BSc Chemistry",
        TECH,
        SCI,
        "Faculty of Physical and Computational Sciences",
        "Credit passes in Chemistry, Physics, and Elective Mathematics or Biology.",
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Pure and applied chemistry.",
        aliases=("BSc. Chemistry",),
    ),
    _p(
        "BSc Physics",
        TECH,
        SCI,
        "Faculty of Physical and Computational Sciences",
        "Credit passes in Elective Mathematics, Physics, and Chemistry or Electronics.",
        cutoff="16",
        extra=MATURE_EXTRA,
        description="Classical and modern physics with laboratory training.",
        aliases=("BSc. Physics", "BSc. Physcics"),
    ),
    _p(
        "BSc Meteorology and Climate Science",
        TECH,
        SCI,
        "Faculty of Physical and Computational Sciences",
        "Credit passes in Elective Mathematics, Physics, and Chemistry or Electronics.",
        cutoff="17",
        extra=MATURE_EXTRA,
        description="Weather, climate systems, and atmospheric science.",
        aliases=("BSc. Meteorology and Climate Science",),
    ),
    _p(
        "BSc Mathematics",
        TECH,
        SCI,
        "Faculty of Physical and Computational Sciences",
        "Credit passes in Elective Mathematics, Physics, and Chemistry or Biology.",
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Pure and applied mathematics.",
        aliases=("BSc. Mathematics",),
    ),
    _p(
        "BSc Actuarial Science",
        TECH,
        SCI,
        "Faculty of Physical and Computational Sciences",
        "Credit passes in Elective Mathematics and any two other elective subjects.",
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Mathematical and statistical methods for insurance and financial risk.",
        aliases=("BSc. Actuarial Science",),
    ),
    _p(
        "BSc Statistics",
        TECH,
        SCI,
        "Faculty of Physical and Computational Sciences",
        "Credit passes in Elective Mathematics and any two other elective subjects.",
        cutoff="12",
        extra=MATURE_EXTRA,
        description="Probability, statistical methods, and data analysis.",
        aliases=("BSc. Statistics",),
    ),
    _p(
        "BSc Computer Science",
        TECH,
        SCI,
        "Faculty of Physical and Computational Sciences",
        "Credit passes in Elective Mathematics, Physics, and either Chemistry, Applied Electricity, or Electronics.",
        cutoff="07",
        extra=MATURE_EXTRA,
        description="Programming, algorithms, systems, and computing theory.",
        aliases=("BSc. Computer Science",),
    ),
    _p(
        "BSc Information Technology",
        TECH,
        SCI,
        "Faculty of Physical and Computational Sciences",
        "Credit passes in Elective Mathematics and any two subjects from General Science, General Arts, Business, Visual Art, Technical, or Home Economics.",
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Applied computing, systems, and information technology.",
        aliases=("BSc. Information Technology", "BSc Information Technology (IT)", "BSc. Information Technology (IT)"),
    ),
    # Obuasi campus — same subject requirements as the main-campus programme, different cut-off.
    _p(
        "BSc Civil Engineering (Obuasi Campus)",
        PRACTICAL,
        ENG,
        "Obuasi Campus",
        ENG_BASE,
        cutoff="11",
        extra=MATURE_EXTRA,
        description="Civil engineering offered at KNUST Obuasi Campus.",
    ),
    _p(
        "BSc Electrical and Electronic Engineering (Obuasi Campus)",
        PRACTICAL,
        ENG,
        "Obuasi Campus",
        ENG_BASE + " Basic/Applied Electricity, Basic Electronics, or ICT may replace Chemistry. " + NO_CHEM_B3,
        cutoff="10",
        extra=MATURE_EXTRA,
        description="Electrical/electronic engineering at KNUST Obuasi Campus.",
        aliases=("BSc Electrical/Electronic Engineering (Obuasi Campus)",),
    ),
    _p(
        "BSc Geological Engineering (Obuasi Campus)",
        PRACTICAL,
        ENG,
        "Obuasi Campus",
        ENG_BASE,
        cutoff="14",
        extra=MATURE_EXTRA,
        description="Geological engineering at KNUST Obuasi Campus.",
    ),
    _p(
        "BSc Geomatic Engineering (Obuasi Campus)",
        PRACTICAL,
        ENG,
        "Obuasi Campus",
        ENG_BASE + " Geography, Applied Electricity, or Electronics may replace Chemistry. " + NO_CHEM_B3,
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Geomatic/geodetic engineering at KNUST Obuasi Campus.",
        aliases=("BSc Geomatic (Geodetic) Engineering (Obuasi Campus)",),
    ),
    _p(
        "BSc Materials Engineering (Obuasi Campus)",
        PRACTICAL,
        ENG,
        "Obuasi Campus",
        ENG_BASE,
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Materials engineering at KNUST Obuasi Campus.",
    ),
    _p(
        "BSc Mechanical Engineering (Obuasi Campus)",
        PRACTICAL,
        ENG,
        "Obuasi Campus",
        ENG_BASE + " Technical subjects may replace Chemistry. " + NO_CHEM_B3,
        cutoff="12",
        extra=MATURE_EXTRA,
        description="Mechanical engineering at KNUST Obuasi Campus.",
    ),
    _p(
        "BSc Metallurgical Engineering (Obuasi Campus)",
        PRACTICAL,
        ENG,
        "Obuasi Campus",
        ENG_BASE,
        cutoff="16",
        extra=MATURE_EXTRA,
        description="Metallurgical engineering at KNUST Obuasi Campus.",
    ),
    _p(
        "BSc Medical Laboratory Science (Obuasi Campus)",
        PEOPLE,
        HEALTH,
        "Obuasi Campus",
        HEALTH_SCI,
        cutoff="09",
        extra=MATURE_EXTRA,
        description="Medical laboratory science at KNUST Obuasi Campus.",
    ),
    _p(
        "BSc Midwifery (Obuasi Campus)",
        PEOPLE,
        HEALTH,
        "Obuasi Campus",
        HEALTH_SCI,
        cutoff="13",
        extra="Females only for the regular programme.",
        description="Midwifery at KNUST Obuasi Campus.",
    ),
    _p(
        "BSc Nursing (Obuasi Campus)",
        PEOPLE,
        HEALTH,
        "Obuasi Campus",
        HEALTH_SCI + " Home Economics backgrounds are not eligible for BSc Nursing at KNUST.",
        cutoff="12",
        extra=MATURE_EXTRA,
        description="Nursing at KNUST Obuasi Campus.",
    ),
    _p(
        "BSc Business Administration (Human Resource Management / Management) (Obuasi Campus)",
        BUSINESS,
        HUM,
        "Obuasi Campus",
        "Credit passes in three electives from Business, General Arts, General Science, or Vocational/Home Economics.",
        cutoff="15",
        extra=MATURE_EXTRA,
        description="HRM/Management at KNUST Obuasi Campus.",
        aliases=("BBA ((HRM/Management) (Obuasi Campus)", "BBA (HRM/Management) (Obuasi Campus)"),
    ),
    _p(
        "BSc Business Administration (Marketing / International Business) (Obuasi Campus)",
        BUSINESS,
        HUM,
        "Obuasi Campus",
        "Credit passes in three electives from Business, General Arts, General Science, or Vocational/Home Economics.",
        cutoff="16",
        extra=MATURE_EXTRA,
        description="Marketing/International Business at KNUST Obuasi Campus.",
        aliases=("BBA (Marketing/International Business) (Obuasi Campus)",),
    ),
    _p(
        "BSc Business Administration (Accounting / Banking and Finance) (Obuasi Campus)",
        BUSINESS,
        HUM,
        "Obuasi Campus",
        "Credit passes in three electives from Business, General Arts, or General Science.",
        cutoff="12",
        extra=MATURE_EXTRA,
        description="Accounting/Banking and Finance at KNUST Obuasi Campus.",
        aliases=("BBA (Accounting/Banking and Finance) (Obuasi Campus)",),
    ),
    _p(
        "BSc Business Administration (Logistics and Supply Chain Management / Business Information Technology) (Obuasi Campus)",
        BUSINESS,
        HUM,
        "Obuasi Campus",
        "Credit passes in three electives from Business, General Arts, or General Science.",
        cutoff="15",
        extra=MATURE_EXTRA,
        description="Logistics/BIT at KNUST Obuasi Campus.",
        aliases=("BBA (Logistics & Supply Chain Mgt/Bus. Info. Tech.) (Obuasi Campus)",),
    ),
    _p(
        "BSc Environmental Science (Obuasi Campus)",
        PRACTICAL,
        SCI,
        "Obuasi Campus",
        BIOCHEM_ELECTIVES + " Agricultural Science is accepted in place of Biology.",
        cutoff="19",
        extra=MATURE_EXTRA,
        description="Environmental science at KNUST Obuasi Campus.",
        aliases=("BSc Environmental Sciences (Obuasi Campus)",),
    ),
]


def _norm(title):
    return " ".join(
        title.lower().replace(".", " ").replace("/", " ").replace("(", " ").replace(")", " ").split()
    )


_LOOKUP = None


def knust_program_lookup():
    global _LOOKUP
    if _LOOKUP is None:
        index = {}
        for prog in KNUST_PROGRAMS:
            index[_norm(prog["title"])] = prog
            for alias in prog.get("aliases") or ():
                index.setdefault(_norm(alias), prog)
        _LOOKUP = index
    return _LOOKUP


def match_knust_program(title):
    return knust_program_lookup().get(_norm(title))
