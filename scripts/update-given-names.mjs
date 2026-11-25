// One-time generator. Run on a computer with internet access, NOT inside Workers.
// Downloads public Uzbek and Russian given-name lists and bundles them into a
// static TypeScript file. No requests are made for students' typed names.
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve, dirname} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const output=resolve(root,'shared/given-names.generated.ts')
const sources=[
 ['Uzbek boys','https://raw.githubusercontent.com/azamroziboyev/uzbek_names/main/male%20names%20%282%29.md',400],
 ['Uzbek girls','https://raw.githubusercontent.com/azamroziboyev/uzbek_names/main/female%20names%20%281%29.md',400],
 ['Russian boys','https://raw.githubusercontent.com/Raven-SL/ru-pnames-list/master/lists/male_names_rus.txt',400],
 ['Russian girls','https://raw.githubusercontent.com/Raven-SL/ru-pnames-list/master/lists/female_names_rus.txt',400]
]
const valid=/^[\p{L}]+(?:[-'’‘ʻʼ][\p{L}]+)*$/u
const all=new Set()
for(const [label,url,minimum] of sources){
 const response=await fetch(url,{signal:AbortSignal.timeout(30000),headers:{'User-Agent':'BST-Navigator-name-dictionary-builder'}})
 if(!response.ok)throw new Error(`${label}: HTTP ${response.status}; словарь оставлен без изменений`)
 const body=await response.text()
 const names=body.split(/\r?\n/).map(s=>s.trim()).filter(s=>s.length>=2&&s.length<=32&&valid.test(s))
 if(names.length<minimum)throw new Error(`${label}: найдено всего ${names.length} имён; словарь не изменён`)
 for(const name of names)all.add(name)
 console.log(`${label}: ${names.length}`)
}
// Common alternative spellings and short forms. These are names, not generated suffix patterns.
const extras=`Muhammad Muxammad Мухаммад Мухаммадали Muhammadali Muhammadyusuf
Otabek Azizbek Jasur Дилшод Gulchehra Гулнора Ulugbek Ulug'bek Sanjar
Muhammadjon Xusan Husan Sherzod Shaxzoda Shahzoda Madina Dilnura Shahnoza
Анастасия Иван Александр Мария Дмитрий Никита Анна Илья Фёдор Пётр
Саша Дима Ваня Маша Катя Настя Таня Лена Женя Вова Лёша Алёша Миша
Aleksandr Aleksey Dmitriy Ivan Anna Anastasiya Vladimir Mikhail Nikita Maria`.split(/\s+/)
for(const name of extras)if(valid.test(name))all.add(name)
// Preserve all source spellings; normalization to a case-insensitive search key is done in person-name.ts.
const names=[...all].sort((a,b)=>a.localeCompare(b,'ru'))
const groups=[]
for(let i=0;i<names.length;i+=16)groups.push(names.slice(i,i+16).join(' '))
const content=`// GENERATED via node scripts/update-given-names.mjs. Do not edit manually.\n`+
 `// Data: azamroziboyev/uzbek_names (public domain) and Raven-SL/ru-pnames-list.\n`+
 `export const KNOWN_GIVEN_NAMES: readonly string[] = \`\n${groups.join('\n')}\n\`.trim().split(/\\s+/)\n`
await writeFile(output,content,'utf8')
console.log(`Saved ${names.length} names to ${output}`)
