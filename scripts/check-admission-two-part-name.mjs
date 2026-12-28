import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isPlausibleFullName,normalizePersonName} from '../shared/person-name.ts'

const examples=[
 'Toxirov Anzur', 'Anzur Toxirov', 'Murodov Shoxrux', 'Shoxrux Murodov',
 'Тохиров Анзур', 'Анзур Тохиров', 'Мурадов Шохрух', 'Шохрух Мурадов',
 'Иванов Иван', 'Li Yu', 'Иванов Иван Иванович', 'Aliyev Muhammad Tolib O‘g‘li',
]
for(const value of examples){
 assert.equal(isPlausibleFullName(value),true,`Should accept full name: ${value}`)
}
for(const value of ['Anzur','Анзур','A','123','Тест Тест','Anzur123 Toxirov', 'Anzur Тохиров', 'Oaroravraro Ivanov', 'Aaaa Aa', 'Иванов']){
 assert.equal(isPlausibleFullName(value),false,`Should reject: ${value}`)
}
assert.equal(normalizePersonName('  tOXIROV   anzur  '),'Toxirov Anzur')
const root=new URL('../',import.meta.url)
const read=path=>readFileSync(new URL(path,root),'utf8')
const form=read('apps/web/src/components/AdmissionApplicationModal.vue')
for(const expected of ["isPlausibleFullName(data.fullName)","required minlength=\"5\"", "'Фамилия и имя'", "'Фамилия Имя'"]){
 assert.ok(form.includes(expected),`Missing form validation/label: ${expected}`)
}
for(const path of ['cloudflare/api.ts','apps/api/src/routes/admissions.ts']){
 const src=read(path)
 assert.match(src,/fullName:z\.string\(\)\.trim\(\)\.min\(5\)\.max\(120\)\.transform\(normalizePersonName\)\.refine\(isPlausibleFullName/,
  `${path} must validate two-part names on the server`)
}
console.log('Admission form now accepts surname + first name, with optional patronymic; both APIs checked.')
