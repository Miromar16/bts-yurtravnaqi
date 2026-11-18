import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {eligibleForGrade,matchProgram,calculateCompetencies} from '../apps/api/src/common/engine.ts'
import {directionVisual} from '../apps/web/src/lib/program-photos.ts'
import {rankByMatch} from '../apps/web/src/lib/recommendation-sort.ts'
for(let grade=5;grade<=11;grade++){
 const available=['NINE','ELEVEN','BOTH'].filter(eligibility=>eligibleForGrade(eligibility,grade))
 assert.ok(available.length>0,`Grade ${grade} has no available exploratory directions`)
 if(grade<=8) assert.deepEqual(available,['NINE','ELEVEN','BOTH'])
 if(grade===9) assert.deepEqual(available,['NINE','BOTH'])
 if(grade>=10) assert.deepEqual(available,['ELEVEN','BOTH'])
}
for(const grade of [4,12])assert.equal(eligibleForGrade('BOTH',grade),false)
const recommendations=[{score:73,rank:1,program:{id:'a'}},{score:74,rank:2,program:{id:'b'}},{score:88,rank:3,program:{id:'c'}}]
assert.deepEqual(rankByMatch(recommendations).map(x=>x.score),[88,74,73])
assert.deepEqual(recommendations.map(x=>x.score),[73,74,88], 'Sorting must not mutate the original API payload')
for(const slug of ['bank-inspector','digital-data','it-networks','graphic-design','taxation','logistics','cybersecurity','telecom']){
 const v=directionVisual({specialty:{slug}})
 assert.ok(v.label.ru && v.label.uz && v.label.en,`Incomplete alt text: ${slug}`)
 assert.ok(existsSync(`apps/web/public${v.src}`),`Missing landscape photo: ${v.src}`)
 assert.ok(existsSync(`apps/web/public${v.portrait}`),`Missing portrait photo: ${v.portrait}`)
}
const profile=calculateCompetencies([{options:[{impactJson:'{"technology":3}'},{impactJson:'{"analytics":2}'}]}])
assert.equal(profile.technology,100)
assert.ok(matchProgram(profile,{...profile})>=90)
console.log('PASS: grades 5–11, early-grade discovery policy, score ranking, 8 mapped local photos, competency scores')
