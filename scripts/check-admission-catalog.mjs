import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ADMISSION_SCHOOLS,admissionSchoolOptions,isKnownSchool,schoolLabel,BUKHARA_SCHOOLS,OTHER_SCHOOL} from '../shared/bukhara-schools.ts'
const counts={}
for(const region of ['city','region'])for(const type of ['public','private']){
 const options=admissionSchoolOptions(region,type)
 assert.ok(options.length>1)
 assert.equal(options.filter(s=>s.other).length,1)
 for(const s of options){assert.equal(s.type,type);assert.equal(isKnownSchool(s.value),true);assert.ok(schoolLabel(s.value,'ru'));assert.ok(schoolLabel(s.value,'en'));if(!s.other)assert.equal(s.area==='Buxoro shahar',region==='city')}
 counts[region+'-'+type]=options.filter(s=>!s.other).length
}
assert.equal(new Set(ADMISSION_SCHOOLS.map(s=>s.value)).size,ADMISSION_SCHOOLS.length)
assert.deepEqual(counts,{"city-public": 45, "city-private": 8, "region-public": 486, "region-private": 22})
for(const s of [...BUKHARA_SCHOOLS,OTHER_SCHOOL])assert.ok(isKnownSchool(s))
assert.equal(isKnownSchool('FAKE SCHOOL'),false)
const form=readFileSync(new URL('../apps/web/src/components/AdmissionApplicationModal.vue',import.meta.url),'utf8')
assert.ok(!form.includes('schoolStatus'))
assert.ok(form.includes('schools.value.some'))
for(const path of ['cloudflare/api.ts','apps/api/src/index.ts','apps/api/src/routes/admissions.ts']){
 const api=readFileSync(new URL('../'+path,import.meta.url),'utf8')
 assert.ok(api.includes("default('unspecified')"))
}
console.log('PASS',counts)
