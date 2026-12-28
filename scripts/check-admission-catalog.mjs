// Checks the actual deployed validation expressions, not the obsolete source API.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {z} from 'zod'
import {isAdmissionSchool,ADMISSION_SCHOOLS,admissionSchoolOptions,admissionSchoolName,schoolAreaLabel} from '../apps/web/src/lib/admission-schools.ts'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const worker=read('cloudflare/frozen-production/worker.js')
const start=worker.indexOf('// ../shared/person-name.ts\n')
const end=worker.indexOf('// api.ts\n',start)
const schema=worker.match(/var admissionInput = external_exports\.object\(\{[\s\S]*?\n\}\);/)
assert.ok(start>=0&&end>start&&schema)
const {admissionInput,isKnownSchool}=runInNewContext(worker.slice(start,end)+'\n'+schema[0]+'\n;({admissionInput,isKnownSchool})',{external_exports:z,__name:x=>x})
const base={sessionId:'synthetic-session-0001',programId:'synthetic-program-0001',fullName:'Karimov Azizbek',birthDate:'2010-05-15',consent:true}
let count=0
for(const region of ['city','region'])for(const type of ['public','private']){
 const options=admissionSchoolOptions(region,type)
 assert.equal(options.filter(s=>s.other).length,1)
 const expected=region==='city'?(type==='public'?45:8):(type==='public'?486:22)
 assert.equal(options.length,expected+1)
 for(const s of options){
  assert.equal(s.type,type);assert.equal(isAdmissionSchool(s.value),true);assert.equal(isKnownSchool(s.value),true)
  for(const lang of ['uz','ru','en']){assert.ok(admissionSchoolName(s,lang));assert.ok(schoolAreaLabel(s.area,lang))}
  if(!s.other)assert.equal(s.area==='Buxoro shahar',region==='city')
  assert.equal(admissionInput.parse({...base,school:s.value}).schoolStatus,'unspecified');count++
 }
 console.log(region,type,expected)
}
assert.equal(ADMISSION_SCHOOLS.length,561)
assert.equal(new Set(ADMISSION_SCHOOLS.map(s=>s.value)).size,561)
assert.equal(isAdmissionSchool('FAKE SCHOOL'),false)
assert.equal(isAdmissionSchool('1-sonli umumiy o‘rta ta’lim maktabi'),true)
const school=ADMISSION_SCHOOLS[0].value
for(const schoolStatus of ['studying','graduated','unspecified'])assert.equal(admissionInput.parse({...base,school,schoolStatus}).schoolStatus,schoolStatus)
assert.ok(admissionInput.safeParse({...base,school:'1-sonli umumiy o‘rta ta’lim maktabi',schoolStatus:'studying'}).success)
for(const bad of [{school:'FAKE SCHOOL'},{school:''},{consent:false},{schoolStatus:'fake'},{fullName:'test test'},{birthDate:'not-a-date'}])assert.equal(admissionInput.safeParse({...base,school,...bad}).success,false)
const form=read('apps/web/src/components/AdmissionApplicationModal.vue')
assert.ok(!form.includes('schoolStatus'));assert.ok(form.includes('schools.value.some'));assert.ok(form.includes('v-model="region"'));assert.ok(form.includes('v-model="schoolType"'));assert.ok(form.includes('v-model="data.school"'))
assert.ok(form.includes("post('/admissions'"));assert.ok(form.includes('fieldErrors.school'));assert.ok(form.includes('Ariza yuborildi!'))
console.log(`PASS: ${count} accepted school choices, legacy status compatibility, omitted status, invalid input and frontend contract.`)
