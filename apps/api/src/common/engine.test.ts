import {describe,expect,it} from 'vitest'
import { calculateCompetencies,eligibleForGrade,matchProgram,calculateTrackAffinities,matchTrackProgram } from './engine'
describe('local recommendation engine',()=>{
 it('distinguishes grade eligibility',()=>{
  expect(eligibleForGrade('ELEVEN',9)).toBe(false)
  expect(eligibleForGrade('NINE',11)).toBe(false)
  expect(eligibleForGrade('BOTH',9)).toBe(true)
  for(const grade of [5,6,7,8]){
   expect(eligibleForGrade('NINE',grade)).toBe(true)
   expect(eligibleForGrade('ELEVEN',grade)).toBe(true)
  }
  expect(eligibleForGrade('ELEVEN',10)).toBe(true)
  expect(eligibleForGrade('NINE',10)).toBe(false)
  expect(eligibleForGrade('BOTH',11)).toBe(true)
  expect(eligibleForGrade('ELEVEN',4)).toBe(false)
  expect(eligibleForGrade('BOTH',12)).toBe(false)
 })
 it('computes strengths from selected answers',()=>{
  const profile=calculateCompetencies([{options:[{impactJson:'{"analytics":3}'},{impactJson:'{"analytics":2,"technology":1}'}]}])
  expect(profile.analytics).toBe(100)
  expect(profile.technology).toBe(20)
 })
 it('uses track preferences for the eight BST fields, retaining legacy scoring',()=>{
  const answers=[{options:[{impactJson:'{"analytics":2,"track:bank-inspector":3}'}]}]
  const affinity=calculateTrackAffinities(answers)
  expect(affinity['bank-inspector']).toBe(100)
  expect(affinity.telecom).toBe(0)
  const profile=calculateCompetencies(answers)
  expect(matchTrackProgram(profile,profile,affinity,'bank-inspector')).toBeGreaterThan(matchTrackProgram(profile,profile,affinity,'telecom'))
  const legacy=calculateTrackAffinities([{options:[{impactJson:'{"analytics":2}'}]}])
  expect(matchTrackProgram(profile,profile,legacy,'bank-inspector')).toBe(matchProgram(profile,profile))
 })
 it('prefers similar competencies and bounds scores',()=>{
  const a={analytics:100,technology:0,communication:0,management:0,creativity:0,practice:0}
  const b={analytics:100,technology:10,communication:0,management:0,creativity:0,practice:0}
  const c={analytics:0,technology:100,communication:0,management:0,creativity:0,practice:0}
  expect(matchProgram(a,b)).toBeGreaterThan(matchProgram(a,c))
  expect(matchProgram(a,b)).toBeLessThanOrEqual(100)
 })
})
