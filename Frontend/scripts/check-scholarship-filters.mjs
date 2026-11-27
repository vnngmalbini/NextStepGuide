import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { levelGroupsOf, matchesScholarship, scholarshipOptions, matchesDeadlineFilter } from '../src/utils/scholarshipFilters.js'
const today = new Date(2026, 9, 1)
const grants = [
 { id: 'jhs', title: 'School support', study_levels: ['jhs'], destination: 'ghana', funding_type: 'partial', fields_of_study: ['education'], deadline: '2026-10-20' },
 { id: 'degree', title: 'Engineering award', study_levels: ['undergraduate'], destination: 'uk', funding_type: 'full', fields_of_study: ['engineering'], deadline: '2026-10-10' },
 { id: 'general', title: 'Graduate award', study_levels: ['masters'], destination: 'usa', funding_type: 'tuition', fields_of_study: ['any'], deadline: '2026-11-20' },
 { id: 'closed', title: 'Law award', study_levels: ['shs'], destination: 'ghana', funding_type: 'full', fields_of_study: ['law'], deadline: '2026-09-10' },
 { id: 'unknown', title: 'Level not stated' },
]
const select = filters => grants.filter(s => matchesScholarship(s, filters, today)).map(s => s.id)
assert.deepEqual(select({ level:'jhs' }), ['jhs'])
assert.deepEqual(select({ level:'shs' }), ['closed'])
assert.deepEqual(select({ level:'tertiary' }), ['degree','general'])
assert.deepEqual(select({ level:'unspecified' }), ['unknown'])
assert.deepEqual(select({ field:'engineering', location:'uk', funding:'full', level:'tertiary' }), ['degree'])
assert.deepEqual(select({ field:'law' }), ['general','closed'])
assert.deepEqual(select({ deadline:'closing_soon' }), ['degree'])
assert.deepEqual(select({ deadline:'next_month' }), ['general'])
assert.deepEqual(select({ search:'Fully funded' }), ['degree','closed'])
assert.deepEqual(levelGroupsOf({ education_level:'SHS graduates applying for university' }), ['tertiary'])
assert.deepEqual(levelGroupsOf({ study_levels:['SHS','Undergraduate'] }), ['shs','tertiary'])
assert.deepEqual(levelGroupsOf({}), ['unspecified'])
assert.ok(scholarshipOptions([grants[2]]).fields.some(([key]) => key === 'engineering'))
assert.ok(scholarshipOptions([{ fields_of_study:['stem'] }]).fields.some(([key]) => key === 'engineering'))
assert.ok(matchesScholarship({ fields_of_study:['stem'] }, { field:'engineering' }, today))
assert.equal(matchesDeadlineFilter({ deadline:'2026-10-10',status_override:'closed' },'closing_soon',today),false)
assert.deepEqual(select({ location:'canada' }), [])
const catalogue = JSON.parse(await readFile(new URL('../../artifacts/scholarship-filter-catalogue.json', import.meta.url), 'utf8'))
const options = scholarshipOptions(catalogue)
for (const [name,key] of [['locations','location'],['funding','funding'],['fields','field']]) {
 for (const [value] of options[name]) assert.ok(catalogue.some(s => matchesScholarship(s,{ [key]:value }, today)), `${key}=${value} has no matching scholarship`)
}
console.log(`Passed filter checks for levels, combined criteria, fields, STEM, deadlines, closed results, search, empty results, and all offered options in ${catalogue.length} catalogue records.`)
