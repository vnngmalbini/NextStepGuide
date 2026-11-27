import {writeFileSync} from 'node:fs'
import {PRIMARY_QUESTIONS,JHS_QUESTIONS,SHS_TERTIARY_QUESTIONS} from '../src/data/careerQuizContent.js'
const banks={PRIMARY:PRIMARY_QUESTIONS,JHS:JHS_QUESTIONS,SHS_TERTIARY:SHS_TERTIARY_QUESTIONS}
writeFileSync(new URL('../../Backend/careers/quiz_questions.json',import.meta.url),JSON.stringify(banks,null,2))
console.log('Server quiz question bank updated. Run check-career-quiz.mjs and backend tests before deployment.')
