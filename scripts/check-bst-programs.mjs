import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {calculateCompetencies,calculateTrackAffinities,matchTrackProgram,eligibleForGrade,TRACK_SLUGS} from '../apps/api/src/common/engine.ts'
import {directionVisual} from '../apps/web/src/lib/program-photos.ts'
const data=JSON.parse(readFileSync('apps/api/prisma/seed-data.json','utf8'))
const en=JSON.parse(readFileSync('apps/web/src/lib/question-en.json','utf8'))
assert.equal(data.programs.length,8)
assert.equal(data.specialties.length,8)
assert.equal(data.questions.length,15)
assert.deepEqual(data.programs.map(p=>p.specialty), [...TRACK_SLUGS])
assert.equal(data.programs.filter(p=>p.grade==='NINE').length,4)
assert.equal(data.programs.filter(p=>p.grade==='ELEVEN').length,4)
assert.equal(data.programs.filter(p=>p.dual).length,2)
assert.ok(data.programs.every(p=>p.mode==='day'&&p.language==='uz'))
assert.deepEqual(data.programs.filter(p=>p.dual).map(p=>p.specialty),['cybersecurity','telecom'])
for(let i=0;i<15;i++){
 const q=data.questions[i]; assert.equal(q.code,`bst3-${String(i+1).padStart(2,'0')}`)
 assert.equal(q.options.length,4)
 assert.equal(en[q.code].options.length,4)
 for(const opt of q.options){assert.ok(Object.keys(opt.tracks).length===1);assert.ok(Object.values(opt.impact).some(n=>n>0))}
}
for(const slug of TRACK_SLUGS){
 const v=directionVisual({specialty:{slug}})
 assert.ok(existsSync(`apps/web/public${v.src}`),`Missing card photo for ${slug}`)
 assert.ok(existsSync(`apps/web/public${v.portrait}`),`Missing recommendation photo for ${slug}`)
 // A student who consistently chose this field should see it first in the appropriate grade.
 const inputs=data.questions.filter(q=>q.options.some(o=>o.tracks[slug])).map(q=>({options:[{impactJson:JSON.stringify({ ...q.options.find(o=>o.tracks[slug]).impact,[`track:${slug}`]:3})}]}))
 const profile=calculateCompetencies(inputs),affinity=calculateTrackAffinities(inputs)
 const results=data.specialties.map(s=>({slug:s.slug,score:matchTrackProgram(profile,s.dims,affinity,s.slug)})).sort((a,b)=>b.score-a.score)
 assert.equal(results[0].slug,slug,`Expected best match for ${slug}, got ${results[0].slug}`)
}
for(const grade of [5,6,7,8,9,10,11]){
 const eligible=data.programs.filter(p=>eligibleForGrade(p.grade,grade))
 assert.equal(eligible.length,grade<=8?8:4)
}
console.log('PASS: eight requested BST directions, day/dual groups, 15 multilingual questions, eight local images, grade filters and eight top-score scenarios')
