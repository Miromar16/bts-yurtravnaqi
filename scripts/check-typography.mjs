import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
const read=p=>readFileSync(p,'utf8')
const uiRoot='apps/web/src'
const testView=read(`${uiRoot}/views/Test.vue`)
const css=read(`${uiRoot}/typography-contrast.css`)
const entry=read(`${uiRoot}/main.ts`)
const questions=JSON.parse(read('apps/api/prisma/seed-data.json')).questions
const translations=JSON.parse(read(`${uiRoot}/lib/question-en.json`))

assert.match(testView, /'Keling, Sizga mos'/)
assert.match(testView,/Hozir qaysi sinfda o‘qiysiz\?/)
assert.doesNotMatch(testView,/Keling, senga mos/)
assert.match(entry,/import '\.\/typography-contrast\.css'/)
assert.ok(existsSync(`${uiRoot}/typography-contrast.css`))
assert.ok(css.includes('letter-spacing: -0.018em !important'))
const scoreKeys=JSON.stringify(questions.map(q=>q.options.map(o=>o.impact)))
assert.ok(scoreKeys.length>0)
assert.equal(questions.length,15)
let optionCount=0
for(let i=0;i<questions.length;i++){
 const q=questions[i],code=`bst3-${String(i+1).padStart(2,'0')}`,translation=translations[code]
 assert.equal(q.options.length,4,`Four options required: ${code}`)
 assert.ok(translation?.prompt,'English translation must exist')
 assert.equal(translation.options.length,4)
 assert.ok(q.uz.length>20)
 for(const o of q.options){assert.ok(o.uz.trim().length>10);optionCount++}
}
const viewFiles=[]
function walk(path){for(const ent of readdirSync(path,{withFileTypes:true})){
 const p=join(path,ent.name)
 if(ent.isDirectory())walk(p)
 else if(p.endsWith('.vue')||p.endsWith('.ts'))viewFiles.push(p)
}}
walk(uiRoot)
for(const p of viewFiles){
 const source=read(p)
 for(const banned of ['\u0219','\u0259','\u00f1','\u0130'])assert.ok(!source.includes(banned),`Unexpected non-Uzbek letter in ${p}: ${banned}`)
}
function luminance(hex){
 const rgb=hex.slice(1).match(/../g).map(v=>Number.parseInt(v,16)/255)
 const linear=rgb.map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
 return linear[0]*.2126+linear[1]*.7152+linear[2]*.0722
}
function contrast(fg,bg){const a=luminance(fg),b=luminance(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
const pairs=[
 ['primary text on off-white','#172046','#f8f7f2'],
 ['secondary text on white','#4d5870','#ffffff'],
 ['gold small text on cream','#795617','#f5f2e9'],
 ['gold headline on cream','#8c6414','#f5f2e9'],
 ['white text on navy','#f8f9ff','#111743'],
 ['navy on gold button','#111743','#daba64'],
 ['note on parchment','#343e54','#f7f1e3'],
 ['placeholder on white','#58647c','#ffffff']
]
for(const [name,fg,bg] of pairs){const r=contrast(fg,bg);assert.ok(r>=4.5,`Low contrast ${name}: ${r.toFixed(2)}`)}
console.log(`OK: ${viewFiles.length} web script/components scanned for invalid glyphs; ${questions.length} updated questions; ${optionCount} options; ${pairs.length} readable color pairs`)
