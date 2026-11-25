import assert from 'node:assert/strict'
import {diagnoseNoRecommendations,studyModeMatches} from '../shared/recommendation-availability.ts'
import {calculateCompetencies} from '../apps/api/src/common/engine.ts'

const programs=[
 {eligibleAfter:'NINE',city:'Buxoro',mode:'day',admissionDetails:'Kunduzgi'},
 {eligibleAfter:'ELEVEN',city:'Buxoro',mode:'day',admissionDetails:'Kunduzgi - dual ta’lim'}
]
const selection={grade:9,city:'Buxoro',willingToMove:false,preferredMode:'dual'}
const diagnostic=diagnoseNoRecommendations(programs,selection)
assert.equal(diagnostic.reason,'mode')
assert.deepEqual(diagnostic.availableModes,['day'])
assert.equal(studyModeMatches(programs[0],'dual'),false)
assert.equal(studyModeMatches(programs[1],'dual'),true)
assert.equal(diagnoseNoRecommendations(programs,{...selection,grade:11}).reason,'catalog')
assert.equal(diagnoseNoRecommendations(programs,{...selection,preferredMode:'day'}).reason,'catalog')
assert.equal(diagnoseNoRecommendations(programs,{...selection,city:'Tashkent'}).reason,'city')
// The interest profile depends on answers, not on any matching EducationProgram.
const scores=calculateCompetencies([
 {options:[{impactJson:JSON.stringify({analytics:4,technology:2})}]},
 {options:[{impactJson:JSON.stringify({analytics:2,creativity:3})}]}
])
assert.equal(scores.analytics,100)
assert.equal(scores.creativity,50)
assert.equal(scores.technology,33)
assert.equal(scores.practice,0)
console.log('PASS: empty dual results explained; grade/city/mode filters preserved; interest scores independent of program matches')
