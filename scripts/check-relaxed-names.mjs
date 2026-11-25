import assert from 'node:assert/strict'
import {isPlausibleNickname, isPlausibleProfileName, isPlausibleFullName,normalizePersonName} from '../shared/person-name.ts'
const allowed = [
 'Anzur','Toxirov Anzur','Anzur Toxirov','Анзур','Тохиров Анзур','Анзур Тохиров',
 'Murodov Shoxrux','Shoxrux Murodov','Мурадов Шохрух','Шохрух Мурадов',
 'Dilnoza','Oʻgʻiloy','Abdulaziz','Azizbek Karimov','Иванов Иван','Li',
 'Gulchehra','Muhammad','Asadbek','Sasha','Саша','Yulduz'
]
for(const v of allowed) assert.equal(isPlausibleNickname(v),true,`Must accept ${v}`)
for(const v of ['', '  ', 'A', '123', 'Anzur123', 'Anzur Toxirov Toxirov',
 'aaaaaa', 'Аааааа', 'Ивааааан','Qwertyuiop','Йцукенгшщ','Привет',
 'test','Тесттест','Иван 123','Anzur Тохиров','AnzҒr','Anzur-','Anzur@@','оарорававраро'] ){
 assert.equal(isPlausibleNickname(v),false,`Must reject ${v}`)
}
assert.equal(isPlausibleFullName('Иванов Иван Иванович'),true)
assert.equal(isPlausibleProfileName('Toxirov Anzur'),true)
assert.equal(isPlausibleProfileName('Anzur'),true)
assert.equal(normalizePersonName('  tOXIROV  anzur  '),'Toxirov Anzur')
console.log('Relaxed name validation tests passed')
