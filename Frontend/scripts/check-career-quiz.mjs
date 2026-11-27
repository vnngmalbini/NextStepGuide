import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {PRIMARY_QUESTIONS,JHS_QUESTIONS,SHS_TERTIARY_QUESTIONS,computeRiasecProfile,computeTopTrait} from '../src/data/careerQuizContent.js'
const banks={PRIMARY:PRIMARY_QUESTIONS,JHS:JHS_QUESTIONS,SHS_TERTIARY:SHS_TERTIARY_QUESTIONS}
const imageSource=readFileSync(new URL('../src/data/careerImages.js',import.meta.url),'utf8').replace("import credits from './imageCredits.json'",'const credits = {}')
const {photo}=await import(`data:text/javascript;base64,${Buffer.from(imageSource).toString('base64')}`)
const stored=JSON.parse(readFileSync(new URL('../../Backend/careers/quiz_questions.json',import.meta.url)))
assert.deepEqual(banks,stored,'Server question bank must match client content')
for(const [track,questions] of Object.entries(banks)) {
 for(const question of questions) for(const option of question.options) {
  const image=photo(option.image)
  assert.ok(image,`Missing image description or mapping: ${option.image}`)
  assert.ok(existsSync(new URL(`../public${image.src}`,import.meta.url)),`Missing resolved image: ${image.src}`)
  assert.ok(option.image,`${track}: option needs an image`)
  for(const size of [384,640]) assert.ok(existsSync(new URL(`../public/images/careers/${option.image}-${size}.webp`,import.meta.url)),`Missing image: ${option.image}`)
 }
 const answers=Object.fromEntries(questions.map((_,i)=>[i,0]))
 assert.deepEqual(computeRiasecProfile(answers,questions),computeRiasecProfile({...answers},questions),'Scoring is deterministic')
}
for(let i=0;i<6;i++) {
 const answers=Object.fromEntries(SHS_TERTIARY_QUESTIONS.map((_,q)=>[q,i]))
 assert.equal(computeRiasecProfile(answers,SHS_TERTIARY_QUESTIONS).rankedTypes[0],'RIASEC'[i])
 assert.equal(computeTopTrait(answers,SHS_TERTIARY_QUESTIONS),['PRACTICAL','TECH','CREATIVE','PEOPLE','BUSINESS','BUSINESS'][i])
}
console.log('Quiz scoring, six interest recommendations, server content parity, and all local image variants verified.')
