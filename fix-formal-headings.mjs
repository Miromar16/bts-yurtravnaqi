import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=process.cwd()
const modern=s=>s.replace(/O[‘’ʻ']/g,'Ö').replace(/o[‘’ʻ']/g,'ö').replace(/G[‘’ʻ']/g,'Ğ').replace(/g[‘’ʻ']/g,'ğ').replace(/SH/g,'Ş').replace(/Sh/g,'Ş').replace(/sh/g,'ş').replace(/CH/g,'Ç').replace(/Ch/g,'Ç').replace(/ch/g,'ç')
const pairs=[
 ['KELAJAGINGIZNI BIZ BILAN BOSHLA','KELAJAGINGIZNI BIZ BILAN BOSHLANG'],
 ['Kelajagingizni biz bilan boshla','Kelajagingizni biz bilan boshlang'],
 ['TAXMIN QILMA','TAXMIN QILMANG'],['Taxmin qilma','Taxmin qilmang'],
 ['KASHF ET','KASHF ETING'],['Kashf et','Kashf eting'],['kashf et','kashf eting'],
 ['AQLING. XARITANG.','AQLINGIZ. XARITANGIZ.'],
 ['Yangi insonlar bilan tanish, loyihalarda qatnash va o‘z mahoratingizni rivojlantir.','Yangi insonlar bilan tanishing, loyihalarda qatnashing va o‘z mahoratingizni rivojlantiring.'],
 ['Kelajagingni bugundan boshla','Kelajagingizni bugundan boshlang'],['Kelajagingni bugun boshla','Kelajagingizni bugun boshlang'],['Kelajagingni bugun başla','Kelajagingizni bugun boşlang'],
 ['o‘z ta’lim yo‘nalishingni top','o‘z ta’lim yo‘nalishingizni toping'],
 ['Mos yo‘nalish topildi — ariza yubor','Mos yo‘nalish topildi — ariza yuboring'],
 ['Javoblaring asosidagi','Javoblaringiz asosidagi'],['KUCHLI TOMONLARING','KUCHLI TOMONLARINGIZ'],['Bu qiziqishlaringning bir qismi.','Bu qiziqishlaringizning bir qismi.'],
 ['Qiziqishlaring','Qiziqishlaringiz'],['Afzalliklaring','Afzalliklaringiz'],
 ['Относительные показатели по твоим ответам, не диагноз и не IQ-тест.','Относительные показатели по Вашим ответам, не диагноз и не IQ-тест.'],
 ['НЕ УГАДЫВАЙ','НЕ УГАДЫВАЙТЕ'],['ИССЛЕДУЙ.','ИССЛЕДУЙТЕ.'],
 ['O‘zingni yaxshiroq tushun.','O‘zingizni yaxshiroq tushuning.'],['Qobiliyatlaringni kashf et va 9- yoki 11-sinfdan keyingi yo‘lingni top.','Qobiliyatlaringizni kashf eting va 9- yoki 11-sinfdan keyingi yo‘lingizni toping.'],
]
// Whole phrase boundaries: never match already formal suffixes, infinitives, identifiers.
const variants=new Map()
for(const [a,b] of pairs){for(const ap of [a,a.replaceAll('‘','’'),a.replaceAll('‘',"'"),a.replaceAll('‘','ʻ')]){variants.set(ap,b);variants.set(modern(ap),modern(b))}}
const ordered=[...variants].sort((a,b)=>b[0].length-a[0].length)
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
function transform(s){for(const [a,b] of ordered)s=s.replace(new RegExp('(?<![\\p{L}\\p{N}_])'+esc(a)+'(?![\\p{L}\\p{N}_])','gu'),()=>b);return s}
const files=['apps/web/index.html','apps/web/src/components/DigitalPortalIntro.vue','apps/web/src/components/CampusHero.vue','apps/web/src/components/Footer.vue','apps/web/src/views/Home.vue','apps/web/src/views/Results.vue','apps/web/src/stores/app.ts','apps/web/src/lib/i18n.ts','apps/web/src/lib/en-ui.json']
assert.ok(existsSync(resolve(root,files[1])),'Run from bst-navigator root')
const staged=[]
for(const name of files){const p=resolve(root,name);if(!existsSync(p)){console.warn('Missing:',name);continue}const before=readFileSync(p,'utf8');let after
 if(name.endsWith('en-ui.json')){const data=JSON.parse(before),next={};for(const [k,v] of Object.entries(data)){const key=transform(k);if(Object.hasOwn(next,key)&&next[key]!==v){throw new Error('Conflicting translation key: '+key)}next[key]=v}after=Object.keys(next).some((k,i)=>k!==Object.keys(data)[i])?JSON.stringify(next,null,2)+'\n':before}
 else after=transform(before)
 if(before!==after)staged.push({p,name,after})
}
for(const {p,name,after} of staged){writeFileSync(p,after,'utf8');console.log('Updated:',name)}
console.log(`${staged.length} file(s) changed. Prisma, DB, alumni, styles and bot are untouched.`)
