// Photos of what a course is about, chosen from words in its title. Specific
// subjects come first; anything unmatched gets students studying. Each subject
// has several photos so a page of similar courses doesn't repeat one.
const BUILDING = ['construction-manager', 'quantity-surveyor', 'construction-concrete', 'construction-formwork', 'civil-smile', 'site-notes', 'construction', 'architectural-technologist']
const NURSING = ['nurse-file', 'nurse-drip', 'nurse-bp', 'nurse-care', 'nurse-bedside', 'nurse-doctor', 'nurse-child']
const HEALTH = ['doctor-consult', 'doctor-ward', 'doctor-notes', 'doctors-xray', 'nurse-doctor', 'radiographer', 'nurse-bp']
const OFFICE = ['team-meeting', 'team-present', 'flipchart-lead', 'handshake', 'office-desk', 'desk-computer', 'ideas-board', 'speaker-mic', 'public-administrator', 'startup-pitch', 'policy-meeting', 'office-woman-laptop', 'data-present', 'human-resources']
const TEACHING = ['class-alphabet', 'teacher-desk', 'teacher', 'teacher-class', 'teacher-outdoor', 'kids-hands-up', 'student-smile', 'pupils-laptop', 'kids-uniform', 'guidance-counsellor']
const GENERAL = ['library-study', 'students-uniform', 'study-friends', 'step-institutions', 'study-pair', 'library-laptop', 'library-desk', 'library-read', 'women-laptop', 'student-smile']

const SUBJECT_PHOTOS = [
  [/midwi/i, ['midwife-care', 'midwife', 'newborn-mother']],
  [/veterin|animal|livestock|poultry/i, ['vet-dog', 'cattle-field', 'cattle-herder']],
  [/nurs/i, NURSING],
  [/pharm/i, ['pharmacist', 'chemist-flask', 'lab-pair']],
  [/dent|oral health/i, ['dentist-chair', 'dentist-navy']],
  [/optom|eye|ophthal/i, ['optician-glasses', 'doctor-consult']],
  [/physio|rehab|occupational therap|sport|exercise/i, ['physio-care', 'wheelchair-support', 'nurse-care']],
  [/radiog|imaging|x-ray/i, ['radiographer', 'doctors-xray']],
  [/medical lab|biomedical|microbio|biochem|molecular/i, ['microscope-woman', 'biomedical-engineer', 'lab-pair', 'science-laboratory-technologist', 'scientist-lab']],
  [/nutrit|dietet/i, ['nutrition-students', 'harvest-woman', 'food-processing']],
  [/psycholog|counsel|mental/i, ['counselling-talk', 'guidance-counsellor', 'step-next']],
  [/medic|surg|health|disease|epidemi/i, HEALTH],
  [/estate|property|valuation/i, ['house-keys', 'estate-surveyor', 'handshake']],
  [/fish|aquac|marine|ocean/i, ['fishermen-nets', 'fish-farmer', 'fishing-boat']],
  [/forest|wildlife|natural resource|conserv/i, ['tree-nursery', 'ranger-field', 'seedlings']],
  [/environ|climate|meteor|water|sanitation/i, ['water-sampling', 'meteorologist-climate-scientist', 'seedlings', 'meteorologist', 'tree-nursery']],
  [/agri|agro|crop|farm|horticult|soil|plant/i, ['young-farmer', 'greenhouse-man', 'harvest-woman', 'farmer', 'agricultural-extension-officer', 'seedlings', 'greenhouse-check', 'agric-team', 'farmer-tomatoes', 'shea-processing', 'agricultural-engineer']],
  [/food|cater|culin|cook/i, ['cook-stall', 'chef', 'food-processing', 'hospitality-manager']],
  [/touris|hospitality|hotel/i, ['hospitality-manager', 'hotel-reception', 'tour-guide', 'heritage-guide', 'chef']],
  [/cyber|network|security/i, ['cybersecurity-analyst', 'network-engineer', 'software-engineer']],
  [/data|statist|actuar|analytic/i, ['data-analyst', 'data-present', 'statistician-analytics', 'risk-analyst-dashboard', 'chart-board', 'actuary']],
  [/comput|software|information|web|programming|\bict\b|\bit\b/i, ['software-engineer', 'dev-desktop', 'computer-class', 'network-engineer', 'women-laptop', 'it-support-specialist', 'coders-team', 'app-sketch', 'mentor-laptop', 'student-laptop', 'phone-app']],
  [/electr|energy|solar|power/i, ['electrical-engineer', 'electrician', 'solar-panels', 'electronics-repair', 'solar-engineers']],
  [/automo|automob|vehicle/i, ['mechanic-smile', 'mechanic-car', 'car-engine']],
  [/weld|metal|material/i, ['welder', 'metallurgical-engineer', 'weld-workshop']],
  [/wood|carpent|furniture/i, ['carpenter', 'drill-wood']],
  [/mining|mineral|geolog|petrol|gas|oil/i, ['mining-engineer', 'mine-engineers', 'petroleum-engineer-refinery', 'red-pipes']],
  [/chemical eng|process/i, ['red-pipes', 'petroleum-engineer-refinery', 'factory-line']],
  [/mechan|manufactur|production|industrial|robot|aero/i, ['mechanical-engineer-fitter', 'robotics-bench', 'factory-line', 'aircraft-tech', 'metallurgical-engineer']],
  [/architect|building|construct|quantity|civil|highway/i, ['architect-model', ...BUILDING]],
  [/survey|geomatic|geodetic|geograph|land/i, ['land-surveyor', 'surveyor-total', 'surveyor-road', 'estate-surveyor']],
  [/planning|urban|rural|development/i, ['city-model', 'development-planner', 'water-pump', 'community-meeting']],
  [/engineer/i, ['engineers-hivis', 'robotics-bench', 'mechanical-engineer-fitter', 'civil-smile', 'solar-engineers', 'metallurgical-engineer', 'students-robotics']],
  [/account|bank|financ|econom|tax|audit|insur/i, ['finance-officer', 'accountant', 'banker-calculator', 'ledger-check', 'chart-board', 'money-trader', 'data-present', 'actuary', 'risk-analyst-dashboard', 'office-desk']],
  [/procure|logist|supply|transport|shipping|port\b/i, ['procurement', 'warehouse', 'truck-driver']],
  [/human resource|personnel|labour/i, ['human-resources', 'team-meeting', 'handshake']],
  [/public relation|advertis/i, ['press-interview', 'speaker-mic', 'marketing-officer', 'radio-guest']],
  [/market|sales|retail/i, ['marketing-officer', 'shop-oranges', 'market-woman', 'startup-pitch', 'team-present']],
  [/secretar|office|record/i, ['typist', 'office-woman-laptop', 'desk-computer', 'calendar-plan']],
  [/entrepre|small business/i, ['shop-oranges', 'startup-pitch', 'cloth-seller', 'shopkeeper']],
  [/teach|educat|child|pedagog/i, TEACHING],
  [/\blaw\b|legal|llb|llm|justice/i, ['law-books', 'lawyer-desk']],
  [/politic|governance|public admin|policy|peace|international|diplom[^a]/i, ['speech-podium', 'policy-meeting', 'press-interview', 'public-administrator', 'lawyer-desk']],
  [/journal|communicat|media|broadcast|radio/i, ['reporter-woman', 'journalist-interview', 'radio-guest', 'podcast-man', 'press-interview', 'photographer', 'video-editor']],
  [/film|television|video|photograph|animation/i, ['videographer', 'video-editor', 'photographer']],
  [/fashion|textile|cloth|garment/i, ['fashion-designer', 'seamstress', 'cloth-seller', 'street-tailor', 'clothes-stylist', 'shopkeeper']],
  [/ceramic|pottery|sculpt/i, ['potter-hands', 'potter-woman']],
  [/music|dance/i, ['guitar', 'dancers', 'singer', 'drummers', 'young-dancers', 'singer-woman']],
  [/theatre|drama|perform/i, ['theatre-practice', 'stage-singer', 'dancers']],
  [/\bart\b|fine art|design|graphic|paint|creative/i, ['artist-canvas', 'graphics-designer', 'potter-woman', 'ideas-board', 'app-sketch']],
  [/math/i, ['maths-board', 'maths-lecturer', 'maths-woman', 'chart-board']],
  [/physic/i, ['physics-lab', 'maths-lecturer', 'lab-students']],
  [/chem|biolog|scien|laborat/i, ['chemist-flask', 'lab-students', 'science-laboratory-technologist', 'microscope-woman', 'lab-women', 'scientist-lab', 'chem-students', 'lab-pair', 'physics-lab']],
  [/histor|archae|heritage|museum|african stud/i, ['archive-reader', 'heritage-guide', 'drummers', 'library-desk']],
  [/social|sociolog|community|welfare|gender/i, ['community-social-worker', 'volunteers-read', 'donations', 'water-pump', 'community-meeting']],
  [/language|english|french|arabic|linguist|literature|translat|writing/i, ['library-read', 'writing-notes', 'bookshop', 'translator', 'interpreter', 'study-friends', 'archive-reader', 'linguist-language']],
  [/manage|admin|business|commerce|leader|\bmba\b/i, OFFICE],
]

// Whole pages can be one course at many schools. When a subject's own photos
// are used up, borrow from the closest wider group before repeating.
const RELATED = [
  [/nurs|midwi|medic|health|pharm|dent|optom|physio|radiog/i, [...NURSING, ...HEALTH, 'newborn-mother', 'midwife-care', 'nutrition-students', 'lab-pair', 'microscope-woman']],
  [/engineer|build|construct|electr|mechan|architect/i, ['engineers-hivis', 'site-notes', 'solar-engineers', 'robotics-bench', 'mechanical-engineer-fitter', 'students-robotics', ...BUILDING]],
  [/business|account|bank|financ|econom|manage|admin|market|procure|human resource/i, OFFICE],
  [/teach|educat|child/i, [...TEACHING, ...GENERAL]],
]

const poolFor = (title) => SUBJECT_PHOTOS.find(([pattern]) => pattern.test(title))?.[1] ?? GENERAL
const relatedFor = (title) => RELATED.find(([pattern]) => pattern.test(title))?.[1] ?? GENERAL

function hash(text) {
  let value = 0
  for (const letter of text) value = (value * 31 + letter.charCodeAt(0)) >>> 0
  return value
}

/** The photo for one course on its own. */
export const subjectPhoto = (title = '') => {
  const pool = poolFor(title)
  return pool[hash(title) % pool.length]
}

/** Photos for a list of course titles, repeating one only when its subject has run out. */
export function subjectPhotos(titles) {
  const used = new Map()
  return titles.map((title = '') => {
    const pool = poolFor(title)
    const start = hash(title) % pool.length
    const inOrder = [...pool.slice(start), ...pool.slice(0, start), ...relatedFor(title)]
    const pick = inOrder.reduce((best, slug) => ((used.get(slug) ?? 0) < (used.get(best) ?? 0) ? slug : best))
    used.set(pick, (used.get(pick) ?? 0) + 1)
    return pick
  })
}
