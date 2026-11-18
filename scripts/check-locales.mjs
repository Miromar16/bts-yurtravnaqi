import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const en=read('apps/web/src/lib/en-ui.json')
const questions=read('apps/web/src/lib/question-en.json')
const seed=read('apps/api/prisma/seed-data.json')
assert.equal(seed.questions.length,15)
assert.ok(Object.keys(questions).length>=30, 'Keep translations of prior test versions')
let count=0
for(let i=0;i<15;i++){
 const code=`bst3-${String(i+1).padStart(2,'0')}`
 assert.ok(questions[code]?.prompt?.trim(),`Missing English question ${code}`)
 assert.equal(questions[code].options.length,seed.questions[i].options.length,`${code} option count mismatch`)
 for(const option of questions[code].options){assert.ok(option.trim(),`Empty option in ${code}`);count++}
}
const files=[]
function walk(dir){for(const ent of readdirSync(dir,{withFileTypes:true})){const file=join(dir,ent.name);if(ent.isDirectory())walk(file);else if(file.endsWith('.vue'))files.push(file)}}
walk('apps/web/src')
let labeled=0
for(const file of files){
 const source=readFileSync(file,'utf8')
 const regex=/(?:store\.label|shortText)\(\s*'((?:\\.|[^'\\])*)'\s*,\s*'((?:\\.|[^'\\])*)'\s*\)/g
 for(const m of source.matchAll(regex)){
  assert.ok(en[m[1]],`Missing English UI translation for ${m[1]} in ${file}`)
  labeled++
 }
}
console.log(`OK: ${labeled} UI text uses; 15 English questions; ${count} translated answer options`)
console.log('New preference questions have four non-judgmental options per item.')

// Every option represents a valid preference (no negative points / "wrong" answer).
const dims=['analytics','technology','communication','management','creativity','practice']
const totals=Object.fromEntries(dims.map(x=>[x,0]))
const forbidden=/самоубий|суицид|депресси|тревож|паник|травм|унижен|стыд|глуп|неудачник|психическ|больн/i
for(const q of seed.questions){
 assert.equal(q.options.length,4,`${q.code} must have exactly four options`)
 assert.ok(!forbidden.test(q.ru),`Potentially harmful question: ${q.code}`)
 for(const o of q.options){
  assert.ok(!forbidden.test(o.ru),`Potentially harmful answer: ${q.code}`)
  assert.ok(Object.keys(o.impact).some(k=>dims.includes(k) && o.impact[k]>0),`Unscored option: ${q.code}`)
  for(const [k,v] of Object.entries(o.impact)){assert.ok(dims.includes(k));assert.ok(Number.isFinite(v)&&v>=0);totals[k]+=v}
 }
}
assert.ok(dims.every(k=>totals[k]>0),'All six career dimensions must be represented')
// Contrast checks on key solid color/text combinations from readability.css.
function luminance(hex){const h=hex.replace('#','');const v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
for(const [text,bg] of [['#19213d','#ffffff'],['#4a536b','#ffffff'],['#f8f9ff','#111649'],['#e0e4f5','#111649'],['#111941','#daba64'],['#f3d27c','#111649']]){
 assert.ok(contrast(text,bg)>=4.5,`Insufficient contrast: ${text} on ${bg} (${contrast(text,bg).toFixed(2)})`)
}
console.log('OK: six scored dimensions, nonjudgmental options and six representative contrast pairs (>=4.5:1)')
