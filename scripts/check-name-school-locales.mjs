// node --experimental-strip-types scripts/check-name-school-locales.mjs
import assert from 'node:assert/strict'
import {isPlausibleNickname,isPlausibleFullName} from '../shared/person-name.ts'
import {BUKHARA_SCHOOLS,OTHER_SCHOOL,isKnownSchool,schoolLabel} from '../shared/bukhara-schools.ts'
assert.equal(isPlausibleNickname('оарорававраро'),false)
assert.equal(isPlausibleNickname(''),false)
for(const name of ['Александр','Мухаммад','Abdurahmon','Гулнора','Диёрбек','Gulchehra'])assert.equal(isPlausibleNickname(name),true,name)
assert.equal(isPlausibleFullName('Оарорававраро Иван Иванович'),false)
assert.equal(isPlausibleFullName('Иванов Иван Иванович'),true)
for(const school of [...BUKHARA_SCHOOLS,OTHER_SCHOOL]){
 assert.equal(isKnownSchool(school),true)
 assert.ok(schoolLabel(school,'ru'))
 assert.ok(schoolLabel(school,'en'))
 assert.equal(schoolLabel(school,'uz'),school)
}
assert.equal(schoolLabel('25-sonli umumiy o‘rta ta’lim maktabi','ru'),'Общеобразовательная школа № 25')
console.log('Name checks and school localization: OK')
