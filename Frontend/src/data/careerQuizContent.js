// Career Discovery Quiz content, split by the young person's registered
// educational level (see accounts.YouthProfile.EducationLevel on the
// backend). SHS and Tertiary share one quiz (unchanged from the original
// single-quiz design) since both resolve to the same trait-keyed
// CareerPath/tertiary-institution recommendations; JHS and Primary get
// their own age-appropriate question banks and next-level guidance.
//
// Each option identifies one Holland RIASEC interest type. The legacy trait
// key is retained for compatibility with the existing career-path records.

export const SHS_TERTIARY_QUESTIONS = [
  {
    category: 'Realistic interests',
    question: 'Which activity would you most enjoy doing?',
    options: [
      { icon: 'handyman', title: 'Build, repair, or operate equipment', trait: 'PRACTICAL', riasec: 'R', image: 'aircraft-tech' },
      { icon: 'query_stats', title: 'Investigate why something works', trait: 'TECH', riasec: 'I', image: 'science-laboratory-technologist' },
      { icon: 'palette', title: 'Create a design, story, or performance', trait: 'CREATIVE', riasec: 'A', image: 'artist-canvas' },
      { icon: 'groups', title: 'Teach, support, or care for someone', trait: 'PEOPLE', riasec: 'S', image: 'registered-nurse' },
      { icon: 'trending_up', title: 'Persuade people or lead a project', trait: 'BUSINESS', riasec: 'E', image: 'project-operations-manager' },
      { icon: 'list_alt', title: 'Organize records or check details accurately', trait: 'BUSINESS', riasec: 'C', image: 'accountant' },
    ],
  },
  {
    category: 'Investigative interests',
    question: 'Which kind of question would you most enjoy exploring?',
    options: [
      { icon: 'handyman', title: 'How can a machine or structure be improved?', trait: 'PRACTICAL', riasec: 'R', image: 'civil-engineer' },
      { icon: 'query_stats', title: 'Why does a scientific or mathematical pattern occur?', trait: 'TECH', riasec: 'I', image: 'statistician-analytics' },
      { icon: 'palette', title: 'How could an idea be expressed in a new way?', trait: 'CREATIVE', riasec: 'A', image: 'graphics-designer' },
      { icon: 'groups', title: 'How can people learn, heal, or work better together?', trait: 'PEOPLE', riasec: 'S', image: 'guidance-counsellor' },
      { icon: 'trending_up', title: 'How could an idea attract support or customers?', trait: 'BUSINESS', riasec: 'E', image: 'marketing-officer' },
      { icon: 'list_alt', title: 'How can information be arranged and checked?', trait: 'BUSINESS', riasec: 'C', image: 'data-analyst' },
    ],
  },
  {
    category: 'Work preferences',
    question: 'Which result would make you feel most satisfied?',
    options: [
      { icon: 'handyman', title: 'A useful object or system that works well', trait: 'PRACTICAL', riasec: 'R', image: 'mechanical-engineer-fitter' },
      { icon: 'query_stats', title: 'A reliable answer to a difficult question', trait: 'TECH', riasec: 'I', image: 'data-scientist-analytics' },
      { icon: 'palette', title: 'An original piece of creative work', trait: 'CREATIVE', riasec: 'A', image: 'fashion-designer' },
      { icon: 'groups', title: 'Someone becoming healthier, safer, or more confident', trait: 'PEOPLE', riasec: 'S', image: 'physio-adult' },
      { icon: 'trending_up', title: 'A team or organisation achieving an ambitious goal', trait: 'BUSINESS', riasec: 'E', image: 'entrepreneur' },
      { icon: 'list_alt', title: 'A clear, accurate, well-organized result', trait: 'BUSINESS', riasec: 'C', image: 'finance-officer' },
    ],
  },
  {
    category: 'Problem-solving preferences',
    question: 'Which approach sounds most like you?',
    hint: 'Think about the last real problem you had. What did you actually do first?',
    options: [
      { icon: 'handyman', title: 'Test a practical solution and improve it', trait: 'PRACTICAL', riasec: 'R', image: 'electrical-engineer' },
      { icon: 'query_stats', title: 'Gather evidence and analyse the cause', trait: 'TECH', riasec: 'I', image: 'water-sampling' },
      { icon: 'palette', title: 'Generate several imaginative possibilities', trait: 'CREATIVE', riasec: 'A', image: 'artist-canvas' },
      { icon: 'groups', title: 'Listen to people and help them agree', trait: 'PEOPLE', riasec: 'S', image: 'community-social-worker' },
      { icon: 'trending_up', title: 'Take initiative and make a decision', trait: 'BUSINESS', riasec: 'E', image: 'policy-meeting' },
      { icon: 'list_alt', title: 'Follow a process and check each step', trait: 'BUSINESS', riasec: 'C', image: 'procurement' },
    ],
  },
  {
    category: 'Preferred activities',
    question: 'Which type of task would you choose for a free afternoon?',
    hint: 'Pick the one that sounds most like you on a normal day, not who you wish you were.',
    options: [
      { icon: 'handyman', title: 'Make, fix, or assemble something', trait: 'PRACTICAL', riasec: 'R', image: 'mechanic-car' },
      { icon: 'query_stats', title: 'Read, research, or solve a challenging puzzle', trait: 'TECH', riasec: 'I', image: 'software-engineer' },
      { icon: 'palette', title: 'Write, draw, design, or make music', trait: 'CREATIVE', riasec: 'A', image: 'graphics-designer' },
      { icon: 'groups', title: 'Volunteer, coach, or help someone learn', trait: 'PEOPLE', riasec: 'S', image: 'basic-school-teacher' },
      { icon: 'trending_up', title: 'Plan an event or bring people together', trait: 'BUSINESS', riasec: 'E', image: 'public-relations' },
      { icon: 'list_alt', title: 'Sort, plan, or manage information', trait: 'BUSINESS', riasec: 'C', image: 'data-analyst' },
    ],
  },
  {
    category: 'Work environment',
    question: 'Where would you most enjoy spending a working day?',
    hint: 'Where would you most like to spend your working day? Look at the photos for an idea of each place.',
    options: [
      { icon: 'handyman', title: 'Workshop, site, farm, or outdoor setting', trait: 'PRACTICAL', riasec: 'R', image: 'agricultural-engineer' },
      { icon: 'query_stats', title: 'Laboratory, research room, or technical workspace', trait: 'TECH', riasec: 'I', image: 'chemist-laboratory-analyst' },
      { icon: 'palette', title: 'Studio, theatre, or media workspace', trait: 'CREATIVE', riasec: 'A', image: 'film-crew' },
      { icon: 'groups', title: 'School, clinic, or community centre', trait: 'PEOPLE', riasec: 'S', image: 'medical-doctor' },
      { icon: 'trending_up', title: 'Business, sales, or leadership environment', trait: 'BUSINESS', riasec: 'E', image: 'entrepreneur' },
      { icon: 'list_alt', title: 'Office where records and schedules are managed', trait: 'BUSINESS', riasec: 'C', image: 'public-administrator' },
    ],
  },
  {
    category: 'Work values',
    question: 'Which kind of contribution would matter most to you?',
    hint: 'Imagine looking back after 10 years of work. Which result would make you proudest?',
    options: [
      { icon: 'handyman', title: 'Making or improving something people can use', trait: 'PRACTICAL', riasec: 'R', image: 'civil-engineer' },
      { icon: 'query_stats', title: 'Discovering knowledge or solving a complex problem', trait: 'TECH', riasec: 'I', image: 'meteorologist-climate-scientist' },
      { icon: 'palette', title: 'Giving people a new idea or creative experience', trait: 'CREATIVE', riasec: 'A', image: 'photographer' },
      { icon: 'groups', title: 'Helping people grow, recover, or succeed', trait: 'PEOPLE', riasec: 'S', image: 'midwife-care' },
      { icon: 'trending_up', title: 'Creating opportunity or leading positive change', trait: 'BUSINESS', riasec: 'E', image: 'development-planner' },
      { icon: 'list_alt', title: 'Making an organisation more reliable and efficient', trait: 'BUSINESS', riasec: 'C', image: 'logistics-supply-chain' },
    ],
  },
  {
    category: 'Preferred skills',
    question: 'Which skill would you most like to use every day?',
    options: [
      { icon: 'handyman', title: 'Using tools and practical techniques', trait: 'PRACTICAL', riasec: 'R', image: 'mechanical-engineer-fitter' },
      { icon: 'query_stats', title: 'Analysing information and drawing conclusions', trait: 'TECH', riasec: 'I', image: 'statistician-analytics' },
      { icon: 'palette', title: 'Imagining and expressing original ideas', trait: 'CREATIVE', riasec: 'A', image: 'fashion-designer' },
      { icon: 'groups', title: 'Communicating, teaching, and encouraging people', trait: 'PEOPLE', riasec: 'S', image: 'guidance-counsellor' },
      { icon: 'trending_up', title: 'Leading, negotiating, and making decisions', trait: 'BUSINESS', riasec: 'E', image: 'lawyers-group' },
      { icon: 'list_alt', title: 'Recording, checking, and arranging information', trait: 'BUSINESS', riasec: 'C', image: 'risk-analyst-dashboard' },
    ],
  },
  {
    category: 'Career interests',
    question: 'Which type of work would you be most willing to practise and improve at?',
    hint: 'Motivation is the reason you would keep going at work, even on a hard day.',
    options: [
      { icon: 'handyman', title: 'Installing, operating, or repairing equipment', trait: 'PRACTICAL', riasec: 'R', image: 'electrical-engineer' },
      { icon: 'query_stats', title: 'Researching, testing, or explaining how things work', trait: 'TECH', riasec: 'I', image: 'food-processing' },
      { icon: 'palette', title: 'Writing, designing, performing, or producing media', trait: 'CREATIVE', riasec: 'A', image: 'videographer' },
      { icon: 'groups', title: 'Counselling, teaching, caring, or supporting others', trait: 'PEOPLE', riasec: 'S', image: 'physio-child' },
      { icon: 'trending_up', title: 'Selling ideas, managing people, or starting a venture', trait: 'BUSINESS', riasec: 'E', image: 'entrepreneur' },
      { icon: 'list_alt', title: 'Planning budgets, schedules, or administrative systems', trait: 'BUSINESS', riasec: 'C', image: 'actuary' },
    ],
  },
]

export const SHS_TERTIARY_RESULTS = {
  TECH: {
    title: 'Technology, Science & Mathematics',
    icon: 'query_stats',
    desc: 'You enjoy logical thinking and solving complex problems. Explore computing, data science, mathematics and statistics, actuarial science, or the physical and climate sciences.',
  },
  PEOPLE: {
    title: 'Health, Education, Law & Social Services',
    icon: 'groups',
    desc: "You're driven to support and uplift others. Explore healthcare and allied health, teaching, counselling, law and public service, or community and social work.",
  },
  CREATIVE: {
    title: 'Arts, Media, Languages & Design',
    icon: 'palette',
    desc: 'You think imaginatively and enjoy creating and communicating. Explore design, media, writing, languages, history, or the arts.',
  },
  BUSINESS: {
    title: 'Business, Finance, Logistics & Hospitality',
    icon: 'trending_up',
    desc: "You're motivated by leading, organizing, and building. Explore entrepreneurship, business management, finance, marketing, logistics, hospitality, or agribusiness.",
  },
  PRACTICAL: {
    title: 'Engineering, Built Environment & Natural Resources',
    icon: 'handyman',
    desc: 'You like hands-on, practical work designing, building, and fixing real things. Explore engineering, architecture, planning and surveying, construction, agriculture, or natural resources and the environment.',
  },
}

export const JHS_QUESTIONS = [
  {
    category: 'Subjects You Enjoy',
    question: 'Which subject do you enjoy the most at school?',
    options: [
      { icon: 'query_stats', title: 'Mathematics, ICT, or Integrated Science', trait: 'TECH', image: 'mobile-app-developer' },
      { icon: 'groups', title: 'Social Studies or Religious & Moral Education', trait: 'PEOPLE', image: 'historian-heritage' },
      { icon: 'palette', title: 'English, Creative Arts, or French', trait: 'CREATIVE', image: 'translator' },
      { icon: 'trending_up', title: 'Business or Career Technology (trade-focused)', trait: 'BUSINESS', image: 'finance-officer' },
      { icon: 'handyman', title: 'Basic Design & Technology (BDT) or Pre-Technical Skills', trait: 'PRACTICAL', image: 'building-construction-technician' },
    ],
  },
  {
    category: 'Activities You Enjoy',
    question: 'What do you enjoy doing most in your free time?',
    options: [
      { icon: 'query_stats', title: 'Solving puzzles or exploring how gadgets and apps work', trait: 'TECH', image: 'it-support-specialist' },
      { icon: 'groups', title: 'Helping and spending time with friends and family', trait: 'PEOPLE', image: 'community-social-worker' },
      { icon: 'palette', title: 'Drawing, singing, or telling stories', trait: 'CREATIVE', image: 'artist-canvas' },
      { icon: 'trending_up', title: 'Organizing games or small trading with friends', trait: 'BUSINESS', image: 'entrepreneur' },
      { icon: 'handyman', title: 'Building, repairing, or making things with your hands', trait: 'PRACTICAL', image: 'mechanic-car' },
    ],
  },
  {
    category: 'Natural Strengths',
    question: 'What are you naturally good at?',
    options: [
      { icon: 'query_stats', title: 'Working with numbers and logical thinking', trait: 'TECH', image: 'statistician-analytics' },
      { icon: 'groups', title: 'Listening to and caring for people', trait: 'PEOPLE', image: 'registered-nurse' },
      { icon: 'palette', title: 'Imagination and creativity', trait: 'CREATIVE', image: 'fashion-designer' },
      { icon: 'trending_up', title: 'Leading and convincing others', trait: 'BUSINESS', image: 'public-relations' },
      { icon: 'handyman', title: 'Using your hands to make or fix things', trait: 'PRACTICAL', image: 'mechanical-engineer-fitter' },
    ],
  },
  {
    category: 'Problem-Solving Style',
    question: 'When you face a problem, what do you usually do?',
    hint: 'Think about a real problem at school or at home. What do you usually do first?',
    options: [
      { icon: 'query_stats', title: 'Think it through step by step', trait: 'TECH', image: 'software-engineer' },
      { icon: 'groups', title: 'Talk to someone about it and ask for help', trait: 'PEOPLE', image: 'guidance-counsellor' },
      { icon: 'palette', title: 'Come up with a new, creative idea', trait: 'CREATIVE', image: 'graphics-designer' },
      { icon: 'trending_up', title: 'Take charge and decide quickly', trait: 'BUSINESS', image: 'policy-meeting' },
      { icon: 'handyman', title: 'Try it out with your hands until it works', trait: 'PRACTICAL', image: 'electrical-engineer' },
    ],
  },
  {
    category: 'Technology Interest',
    question: 'How do you feel about computers and technology?',
    options: [
      { icon: 'query_stats', title: 'I love exploring how they work', trait: 'TECH', image: 'cybersecurity-analyst' },
      { icon: 'groups', title: 'I like using them to connect with people', trait: 'PEOPLE', image: 'public-relations' },
      { icon: 'palette', title: 'I like using them to create art, music, or videos', trait: 'CREATIVE', image: 'videographer' },
      { icon: 'trending_up', title: 'I like using them for business or selling things', trait: 'BUSINESS', image: 'accountant' },
      { icon: 'handyman', title: 'I prefer working with real tools and machines', trait: 'PRACTICAL', image: 'mechanic-engine' },
    ],
  },
  {
    category: 'Communication & Leadership',
    question: 'In a group project, what role do you usually take?',
    hint: 'In a group, everyone has a different job. Which one do you usually end up doing?',
    options: [
      { icon: 'query_stats', title: 'The one who figures out the tricky part', trait: 'TECH', image: 'data-analyst' },
      { icon: 'groups', title: 'The peacemaker who keeps everyone happy', trait: 'PEOPLE', image: 'basic-school-teacher' },
      { icon: 'palette', title: 'The one with creative ideas for how it should look', trait: 'CREATIVE', image: 'graphics-designer' },
      { icon: 'trending_up', title: 'The leader who organizes the group', trait: 'BUSINESS', image: 'project-operations-manager' },
      { icon: 'handyman', title: 'The one who builds or puts things together', trait: 'PRACTICAL', image: 'construction-manager' },
    ],
  },
  {
    category: 'Science & Maths',
    question: 'How do you feel about Science and Maths?',
    options: [
      { icon: 'query_stats', title: 'I enjoy them a lot', trait: 'TECH', image: 'chemist-laboratory-analyst' },
      { icon: 'groups', title: 'I prefer subjects about people and society', trait: 'PEOPLE', image: 'community-meeting' },
      { icon: 'palette', title: 'I prefer subjects where I can be creative', trait: 'CREATIVE', image: 'photographer' },
      { icon: 'trending_up', title: 'I prefer subjects about money and business', trait: 'BUSINESS', image: 'finance-officer' },
      { icon: 'handyman', title: 'I like the practical, hands-on parts best', trait: 'PRACTICAL', image: 'agricultural-extension-officer' },
    ],
  },
]

export const JHS_PROGRAMME_RESULTS = {
  TECH: {
    title: 'General Science / Technical (ICT)',
    icon: 'query_stats',
    desc: 'Your interest in technology and problem-solving points toward General Science or a Technical programme with a computing focus. These can lead to careers like Software Engineering, Computer Science, Cybersecurity, and Information Technology at the tertiary level.',
    suggestedProgrammes: ['General Science', 'Technical (Electrical/Electronics)', 'ICT-focused Technical/Vocational'],
  },
  PEOPLE: {
    title: 'General Arts / Home Economics',
    icon: 'groups',
    desc: 'You enjoy helping and connecting with people. General Arts (with Economics/Government) or Home Economics can lead toward Healthcare, Education, Social Work, and Counselling careers.',
    suggestedProgrammes: ['General Arts', 'Home Economics'],
  },
  CREATIVE: {
    title: 'Visual Arts / General Arts',
    icon: 'palette',
    desc: 'Your creativity and imagination suit Visual Arts or General Arts, opening paths into Design, Media, Fashion, and the Creative Arts.',
    suggestedProgrammes: ['Visual Arts', 'General Arts'],
  },
  BUSINESS: {
    title: 'Business',
    icon: 'trending_up',
    desc: 'Your leadership and organizing strengths point toward the Business programme, opening paths into Accounting, Marketing, Entrepreneurship, and Management.',
    suggestedProgrammes: ['Business (Accounting/Management-in-Living)'],
  },
  PRACTICAL: {
    title: 'Technical / Vocational / Agricultural Science',
    icon: 'handyman',
    desc: 'Your hands-on, practical strengths point toward Technical, Vocational, or Agricultural Science programmes, opening paths into Engineering, Construction Trades, and Agriculture.',
    suggestedProgrammes: ['Technical', 'Agricultural Science', 'Vocational (Home Economics/Visual Arts trade)'],
  },
}

// Ghana's most consistently top-performing SHS by WASSCE results/reputation,
// spanning multiple regions (not just wherever the quiz-taker lives) since
// these are aspirational, nationally-recognized schools every JHS student
// should know about, not a "nearest school" lookup. Names match exactly
// what's seeded in accounts.Institution (Wikipedia-sourced SHS list) so a
// counsellor cross-checking the admin institution list finds the same schools.
export const TOP_SHS_INSTITUTIONS = [
  { name: "Presbyterian Boys' Secondary School (PRESEC-Legon)", region: 'Greater Accra' },
  { name: "St. Augustine's College", region: 'Central' },
  { name: 'Achimota School', region: 'Greater Accra' },
  { name: 'Opoku Ware School', region: 'Ashanti' },
  { name: 'Adisadel College', region: 'Central' },
  { name: 'Mfantsipim School', region: 'Central' },
  { name: "Wesley Girls' High School", region: 'Central' },
  { name: 'Holy Child School', region: 'Central' },
  { name: 'Prempeh College', region: 'Ashanti' },
  { name: 'Ghana National College', region: 'Central' },
]

export const PRIMARY_QUESTIONS = [
  {
    category: 'Favourite Subject',
    question: 'Which subject do you enjoy most at school?',
    options: [
      { icon: 'query_stats', title: 'Numbers and Maths', trait: 'TECH', image: 'statistician-analytics' },
      { icon: 'groups', title: 'Learning about people and the world around us', trait: 'PEOPLE', image: 'basic-school-teacher' },
      { icon: 'palette', title: 'Art and Creative Writing', trait: 'CREATIVE', image: 'artist-canvas' },
      { icon: 'trending_up', title: 'Learning about money and trading', trait: 'BUSINESS', image: 'finance-officer' },
      { icon: 'handyman', title: 'Making and building things', trait: 'PRACTICAL', image: 'building-construction-technician' },
    ],
  },
  {
    category: 'Favourite Activity',
    question: 'What do you like doing most when you play?',
    options: [
      { icon: 'query_stats', title: 'Playing with numbers, puzzles, or games on a computer/phone', trait: 'TECH', image: 'mobile-app-developer' },
      { icon: 'groups', title: 'Playing and helping my friends', trait: 'PEOPLE', image: 'community-social-worker' },
      { icon: 'palette', title: 'Drawing, singing, or telling stories', trait: 'CREATIVE', image: 'artist-canvas' },
      { icon: 'trending_up', title: 'Playing "shop" or organizing games for my friends', trait: 'BUSINESS', image: 'entrepreneur' },
      { icon: 'handyman', title: 'Building things with blocks or fixing toys', trait: 'PRACTICAL', image: 'mechanic-car' },
    ],
  },
  {
    category: 'Numbers',
    question: 'How do you feel about counting and numbers?',
    options: [
      { icon: 'query_stats', title: 'I love numbers and solving number puzzles', trait: 'TECH', image: 'data-analyst' },
      { icon: 'groups', title: "I don't mind them, but I prefer talking to people", trait: 'PEOPLE', image: 'community-meeting' },
      { icon: 'palette', title: 'I prefer drawing pictures to counting numbers', trait: 'CREATIVE', image: 'graphics-designer' },
      { icon: 'trending_up', title: 'I like counting money and "buying and selling" games', trait: 'BUSINESS', image: 'accountant' },
      { icon: 'handyman', title: 'I like using numbers to measure and build things', trait: 'PRACTICAL', image: 'land-surveyor' },
    ],
  },
  {
    category: 'Science',
    question: 'How do you feel about learning how things work?',
    hint: 'This means being curious about machines, nature, or how things are made.',
    options: [
      { icon: 'query_stats', title: 'I love finding out how things work', trait: 'TECH', image: 'science-laboratory-technologist' },
      { icon: 'groups', title: 'I enjoy learning about people, animals, and plants', trait: 'PEOPLE', image: 'vet-team' },
      { icon: 'palette', title: 'I enjoy imagining and creating new things', trait: 'CREATIVE', image: 'fashion-designer' },
      { icon: 'trending_up', title: 'I enjoy learning how businesses work', trait: 'BUSINESS', image: 'entrepreneur' },
      { icon: 'handyman', title: 'I enjoy taking things apart and putting them back together', trait: 'PRACTICAL', image: 'mechanic-engine' },
    ],
  },
  {
    category: 'Helping Others',
    question: 'Do you enjoy helping people?',
    options: [
      { icon: 'query_stats', title: 'I prefer solving problems on my own', trait: 'TECH', image: 'software-engineer' },
      { icon: 'groups', title: 'Yes, I love helping and caring for others', trait: 'PEOPLE', image: 'registered-nurse' },
      { icon: 'palette', title: 'I like making things that make people happy', trait: 'CREATIVE', image: 'photographer' },
      { icon: 'trending_up', title: 'I like organizing and leading my friends', trait: 'BUSINESS', image: 'project-operations-manager' },
      { icon: 'handyman', title: 'I like helping by building or fixing things for people', trait: 'PRACTICAL', image: 'mechanical-engineer-fitter' },
    ],
  },
  {
    category: 'Drawing & Creativity',
    question: 'Do you enjoy drawing or creative activities?',
    options: [
      { icon: 'query_stats', title: 'Not really, I prefer working things out', trait: 'TECH', image: 'data-analyst' },
      { icon: 'groups', title: 'I enjoy creative activities with my friends', trait: 'PEOPLE', image: 'guidance-counsellor' },
      { icon: 'palette', title: 'Yes! I love drawing, painting, and making up stories', trait: 'CREATIVE', image: 'artist-canvas' },
      { icon: 'trending_up', title: 'I like designing posters for my "shop" or games', trait: 'BUSINESS', image: 'graphics-designer' },
      { icon: 'handyman', title: 'I like creating things with my hands, like models', trait: 'PRACTICAL', image: 'building-construction-technician' },
    ],
  },
  {
    category: 'Technology',
    question: 'Do you enjoy using computers, tablets, or phones?',
    options: [
      { icon: 'query_stats', title: 'Yes, I love exploring how apps and games work', trait: 'TECH', image: 'mobile-app-developer' },
      { icon: 'groups', title: 'I like using them to chat with family and friends', trait: 'PEOPLE', image: 'public-relations' },
      { icon: 'palette', title: 'I like using them to draw or make videos', trait: 'CREATIVE', image: 'videographer' },
      { icon: 'trending_up', title: 'I like using them to play trading or business games', trait: 'BUSINESS', image: 'actuary' },
      { icon: 'handyman', title: 'I prefer playing outside and building things', trait: 'PRACTICAL', image: 'tree-nursery' },
    ],
  },
  {
    category: 'Speaking & Leading',
    question: 'Do you enjoy speaking up or leading your friends?',
    hint: 'Leading means helping a group decide what to do together.',
    options: [
      { icon: 'query_stats', title: 'I prefer figuring things out quietly by myself', trait: 'TECH', image: 'chemist-laboratory-analyst' },
      { icon: 'groups', title: 'I enjoy talking and being kind to everyone', trait: 'PEOPLE', image: 'medical-doctor' },
      { icon: 'palette', title: 'I enjoy performing, singing, or acting in front of others', trait: 'CREATIVE', image: 'journalist-interview' },
      { icon: 'trending_up', title: 'Yes, I love being the leader and organizing my friends', trait: 'BUSINESS', image: 'lawyers-group' },
      { icon: 'handyman', title: 'I prefer showing people how to build or make things', trait: 'PRACTICAL', image: 'civil-engineer' },
    ],
  },
]

export const PRIMARY_GUIDANCE = {
  TECH: {
    title: 'Keep Building Your Number & Tech Skills',
    icon: 'query_stats',
    desc: "You enjoy numbers, puzzles, and figuring out how things work. As you move to JHS, pay close attention to Mathematics and Integrated Science/ICT classes. They'll open doors to exciting fields like technology and engineering later on.",
    focusAreas: ['Mathematics', 'Integrated Science', 'ICT/Computing'],
  },
  PEOPLE: {
    title: 'Keep Growing Your Care for Others',
    icon: 'groups',
    desc: 'You enjoy helping and connecting with people. As you move to JHS, subjects like Social Studies, English, and Religious & Moral Education will help you build skills for careers in healthcare, teaching, and community work later on.',
    focusAreas: ['Social Studies', 'English Language', 'Religious & Moral Education'],
  },
  CREATIVE: {
    title: 'Keep Exploring Your Creativity',
    icon: 'palette',
    desc: 'You enjoy drawing, storytelling, and imaginative play. At JHS, subjects like Creative Arts and English will help you build on your creative talents for the future.',
    focusAreas: ['Creative Arts', 'English Language'],
  },
  BUSINESS: {
    title: 'Keep Developing Your Leadership',
    icon: 'trending_up',
    desc: 'You enjoy organizing, leading, and trading games. At JHS, subjects like Mathematics and Social Studies (and Career Technology options) will help build a foundation for business and leadership later on.',
    focusAreas: ['Mathematics', 'Social Studies', 'Career Technology'],
  },
  PRACTICAL: {
    title: 'Keep Building With Your Hands',
    icon: 'handyman',
    desc: 'You enjoy building, fixing, and making things. At JHS, subjects like Basic Design & Technology and Integrated Science will help you build on these practical strengths.',
    focusAreas: ['Basic Design & Technology', 'Integrated Science'],
  },
}

export const RIASEC_TYPES = {
  R: { title: 'Realistic', description: 'hands-on, practical and technical work' },
  I: { title: 'Investigative', description: 'research, analysis and problem-solving' },
  A: { title: 'Artistic', description: 'creative expression and original ideas' },
  S: { title: 'Social', description: 'helping, teaching and supporting people' },
  E: { title: 'Enterprising', description: 'leadership, persuasion and enterprise' },
  C: { title: 'Conventional', description: 'organisation, structure and accurate information work' },
}

const RIASEC_TO_LEGACY_TRAIT = {
  R: 'PRACTICAL',
  I: 'TECH',
  A: 'CREATIVE',
  S: 'PEOPLE',
  E: 'BUSINESS',
  C: 'BUSINESS',
}

const TRAIT_TO_RIASEC = {
  TECH: ['I', 'C'],
  PEOPLE: ['S'],
  CREATIVE: ['A'],
  BUSINESS: ['E', 'C'],
  PRACTICAL: ['R', 'I'],
}

/**
 * Score answers using Holland's RIASEC interest model.
 *
 * The SHS/Tertiary bank records one RIASEC type per option. The age-specific
 * banks retain their simpler learner-friendly themes and use the legacy
 * crosswalk below until they receive their own RIASEC wording.
 */
export function computeRiasecProfile(answers, questions) {
  const tally = Object.fromEntries(Object.keys(RIASEC_TYPES).map((type) => [type, 0]))
  Object.entries(answers).forEach(([qIndex, optIndex]) => {
    const option = questions[qIndex]?.options[optIndex]
    const types = option?.riasec ? [option.riasec] : TRAIT_TO_RIASEC[option?.trait] || []
    types.forEach((type) => {
      tally[type] += 1
    })
  })
  const rankedTypes = Object.entries(tally)
    .sort((a, b) => b[1] - a[1] || Object.keys(RIASEC_TYPES).indexOf(a[0]) - Object.keys(RIASEC_TYPES).indexOf(b[0]))
    .map(([type]) => type)
  return {
    code: rankedTypes.slice(0, 3).join(''),
    rankedTypes,
    scores: tally,
  }
}

/** Return the existing backend field key for the strongest RIASEC interest. */
export function computeTopTrait(answers, questions) {
  const profile = computeRiasecProfile(answers, questions)
  return RIASEC_TO_LEGACY_TRAIT[profile.rankedTypes[0]] || 'PEOPLE'
}

/** Maps a YouthProfile.EducationLevel value to which quiz to show. Anything
 * not explicitly Primary or JHS (shs, shs_graduate, tertiary,
 * dropout_re_entry, teen_mother_program, unset, or a non-youth visitor)
 * keeps today's original SHS/Tertiary quiz unchanged. */
export function getQuizTrack(educationLevel) {
  if (educationLevel === 'primary') return 'PRIMARY'
  if (educationLevel === 'jhs') return 'JHS'
  return 'SHS_TERTIARY'
}
