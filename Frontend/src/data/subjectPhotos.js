// A photo of what the course is about, from words in its title. Specific
// subjects come first; anything unmatched gets a lecture hall.
const SUBJECT_PHOTOS = [
  [/nurs|midwi/i, 'nurse-care'],
  [/medic|surg|health|pharm|physio|dent|optom|radiog/i, 'radiographer'],
  [/agri|crop|animal|farm|horticult|soil|fish|forest/i, 'young-farmer'],
  [/comput|software|information tech|cyber|data|\bict\b/i, 'computer-class'],
  [/touris|hospitality|hotel|cater/i, 'hospitality-manager'],
  [/engineer|mechan|electric|weld|automob/i, 'engineers-hivis'],
  [/architect|building|construct|quantity|survey|planning/i, 'construction-manager'],
  [/account|bank|financ|econom|actuar/i, 'finance-officer'],
  [/procure|logist|supply|transport/i, 'procurement'],
  [/estate|property|land/i, 'estate-surveyor'],
  [/human resource|personnel/i, 'human-resources'],
  [/market|sales/i, 'marketing-officer'],
  [/secretar|office/i, 'office-woman-laptop'],
  [/entrepre|small business/i, 'market-woman'],
  [/manage|admin/i, 'public-administrator'],
  [/business|commerce/i, 'entrepreneur'],
  [/teach|educat|early child|basic/i, 'teacher'],
  [/law|politic|public admin|governance/i, 'lawyer-jackson'],
  [/journal|communicat|media|film|broadcast/i, 'reporter-woman'],
  [/\bart|design|fashion|textile|music|theatre/i, 'fashion-designer'],
  [/scien|chem|physic|biolog|math|statist|laborat/i, 'lab-students'],
  [/language|english|french|linguist|literature/i, 'bookshop'],
]
export const subjectPhoto = (title = '') => SUBJECT_PHOTOS.find(([pattern]) => pattern.test(title))?.[1] ?? 'step-institutions'
