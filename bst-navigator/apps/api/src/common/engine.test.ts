import {describe,expect,it} from 'vitest'
import { calculateCompetencies,eligibleForGrade,matchProgram } from './engine'
describe('local recommendation engine',()=>{
 it('distinguishes grade eligibility',()=>{
  expect(eligibleForGrade('ELEVEN',9)).toBe(false)
  expect(eligibleForGrade('NINE',11)).toBe(false)
  expect(eligibleForGrade('BOTH',9)).toBe(true)
 })
 it('computes strengths from selected answers',()=>{
  const profile=calculateCompetencies([{options:[{impactJson:'{"analytics":3}'},{impactJson:'{"analytics":2,"technology":1}'}]}])
  expect(profile.analytics).toBe(100)
  expect(profile.technology).toBe(20)
 })
 it('prefers similar competencies and bounds scores',()=>{
  const a={analytics:100,technology:0,communication:0,management:0,creativity:0,practice:0}
  const b={analytics:100,technology:10,communication:0,management:0,creativity:0,practice:0}
  const c={analytics:0,technology:100,communication:0,management:0,creativity:0,practice:0}
  expect(matchProgram(a,b)).toBeGreaterThan(matchProgram(a,c))
  expect(matchProgram(a,b)).toBeLessThanOrEqual(100)
 })
})
