import assert from 'node:assert/strict'
import {isPlausibleNickname,isPlausibleFullName,isPlausibleProfileName} from '../shared/person-name.ts'
for (const name of ['Amir Urunov','Urunov Amir','Иван Иванов','Иванов Иван','Азизбек Каримов','Каримов Азизбек','Azizbek Karimov','Karimov Azizbek','Мурадов Шохрух','Шохрух Мурадов','Murodov Shoxrux','Shoxrux Murodov','Мурадов Шоҳрух','Murodov Shohrux','Amir','Anzur','Toxirov Anzur','Anzur Toxirov','Анзур','Тохиров Анзур']){
 assert.equal(isPlausibleNickname(name),true,`Expected valid: ${name}`)
}
for (const name of ['Qwertyuiop Urunov','Urunov Qwertyuiop','123 Amir']){
 assert.equal(isPlausibleNickname(name),false,`Expected invalid: ${name}`)
}
assert.equal(isPlausibleProfileName('Иванов Иван Иванович'),true)
assert.equal(isPlausibleProfileName('Urunov Amir'),true)
assert.equal(isPlausibleProfileName(''),false)
console.log('Name order and profile validation checks passed.')
