import assert from 'node:assert/strict'
import {isPlausibleNickname,isPlausibleFullName} from '../shared/person-name.ts'
for(const name of ['Azizbek','Jasur','Madina','Muhammad','Gulchehra','Otabek','Александр','Иван','Анна','Мухаммад','Гулнора','Дилшод','Саша','Shoxrux','Шохрух','Anzur','Анзур','Toxirov Anzur','Anzur Toxirov','Тохиров Анзур','Анзур Тохиров']){
 assert.equal(isPlausibleNickname(name),true,`Must accept: ${name}`)
}
for(const name of ['оарорававраро','Qwertyuiop','Jaksdfdjl','Йцукенгшщ','Ивааааан','Hello','Тесттест','John Smith 123']){
 assert.equal(isPlausibleNickname(name),false,`Must reject: ${name}`)
}
assert.equal(isPlausibleNickname(''),false,'Test name is required; empty profile name is handled by profile API')
assert.equal(isPlausibleFullName('Иванов Иван Иванович'),true)
assert.equal(isPlausibleNickname('Иванов Иван'),true)
assert.equal(isPlausibleNickname('Karimov Azizbek'),true)
console.log('Relaxed name format (no dictionary): OK')
