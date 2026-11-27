import {readFileSync,writeFileSync,existsSync,readdirSync,rmSync,lstatSync} from 'node:fs'
import {join,resolve,extname} from 'node:path'
import assert from 'node:assert/strict'
const root=process.cwd()
assert.ok(existsSync(join(root,'apps/web/src/components/AlumniCarousel.vue')),'Run in BST project root')
assert.ok(readFileSync(join(root,'apps/web/src/components/AlumniCarousel.vue'),'utf8').includes('Профили выпускников появятся в скором времени.'),'Extract ZIP with file replacement first')
const pairs=[
 ['Войди, чтобы сохранять результаты','Войдите, чтобы сохранять результаты'],
 ['Для прохождения теста сначала войди по телефону.','Для прохождения теста сначала войдите по номеру телефона.'],
 ['Сохрани интересные направления из результатов теста.','Сохраните интересные направления из результатов теста.'],
 ['После какого класса выбираешь образование?','После какого класса Вы выбираете образование?'],
 ['Сделано для будущего, которое выбираешь Вы.','Сделано для будущего, которое Вы выбираете.'],
 ["'Natijalarni saqlash uchun kir'","'Natijalarni saqlash uchun tizimga kiring'"],
 ['Natijalardan yoqqan yo‘nalishni saqlab qo‘y.','Natijalardan Sizga yoqqan yo‘nalishlarni saqlab qo‘ying.'],
 ['5 ta bölim, 15 ta savol. Yakunda qiziqişlaringiz profili va tavsiyalarni olasan.','5 ta bo‘lim, 15 ta savol. Yakunda qiziqishlaringiz profili va tavsiyalarni olasiz.'],
 ['O‘zingiz qanday his qilsang, shunday javob ber.','O‘zingizni qanday his qilsangiz, shunday javob bering.'],
 ['Filtrlarni o‘zgartirib ko‘r.','Filtrlarni o‘zgartirib ko‘ring.'],
 ['Filtrlarni olib tashlab yoki qidiruv so‘zini o‘zgartirib ko‘r.','Filtrlarni olib tashlab yoki qidiruv so‘zini o‘zgartirib ko‘ring.'],
 ['Aloqa ma’lumotlarini faqat xohlasang qoldir.','Aloqa ma’lumotlarini faqat xohlasangiz qoldiring.'],
]
// Match both standard and the project's normalized Uzbek orthography.
const uz=s=>s.replace(/O[‘’ʻ']/g,'Ö').replace(/o[‘’ʻ']/g,'ö').replace(/G[‘’ʻ']/g,'Ğ').replace(/g[‘’ʻ']/g,'ğ').replace(/SH/g,'Ş').replace(/Sh/g,'Ş').replace(/sh/g,'ş').replace(/CH/g,'Ç').replace(/Ch/g,'Ç').replace(/ch/g,'ç')
const variants=new Map()
for(const [a,b] of pairs){variants.set(a,b);if(!/[А-Яа-яЁё]/.test(a)){variants.set(uz(a),uz(b));variants.set(a.replaceAll('‘','’'),b.replaceAll('‘','’'))}}
function* walk(dir){if(!existsSync(dir))return;for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isSymbolicLink())continue;if(e.isDirectory()){if(!['node_modules','.git','dist','generated','__pycache__'].includes(e.name))yield*walk(p)}else if(['.vue','.ts','.json','.py'].includes(extname(e.name)))yield p}}
const dirs=['apps/web/src','apps/api/src','cloudflare','telegram-python-bot'].map(p=>join(root,p))
const admin=resolve(root,'../bst-navigator-admin/src');if(existsSync(admin))dirs.push(admin)
let changed=0
for(const dir of dirs)for(const p of walk(dir)){
 if(/(?:polite-questions\.ts|question-en\.json|\.test\.ts|[\\/]tests[\\/])$/.test(p)||p.includes(`${join('','tests')}/`)||p.includes('\\tests\\'))continue
 const old=readFileSync(p,'utf8');let s=old
 // English lookup keys are changed along with the Russian source strings.
 if(p.endsWith('en-ui.json')){const data=JSON.parse(old);for(const [a,b] of variants){for(const k of Object.keys(data)){if(!k.includes(a))continue;const next=k.replaceAll(a,b);if(next!==k){if(!(next in data))data[next]=data[k];delete data[k]}}}s=JSON.stringify(data,null,2)+'\n'}else for(const [a,b] of variants)s=s.replaceAll(a,b)
 if(s!==old){writeFileSync(p,s,'utf8');console.log('Updated',p);changed++}
}
const alumni=join(root,'apps/web/public/alumni')
// Never remove outside the dedicated alumni assets directory.
if(existsSync(alumni)){
 assert.ok(!lstatSync(alumni).isSymbolicLink(),'Refusing to remove symlink')
 const references=[...walk(join(root,'apps/web/src'))].filter(p=>readFileSync(p,'utf8').includes('/alumni/'))
 assert.equal(references.length,0,'Other source references alumni assets: '+references.join(', '))
 const count=readdirSync(alumni).length
 rmSync(alumni,{recursive:true,force:true});console.log('Removed public alumni assets:',count)
}
console.log('Done. Text files changed:',changed,'; no database, migrations or secrets modified.')
