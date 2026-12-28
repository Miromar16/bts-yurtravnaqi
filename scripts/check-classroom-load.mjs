// Local-only, synthetic classroom workload. Never opens the user's database.
import {spawn,spawnSync} from 'node:child_process'
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {setTimeout as delay} from 'node:timers/promises'
const root=resolve(import.meta.dirname,'..'),apiRoot=resolve(root,'apps/api')
const require=createRequire(new URL('../apps/api/package.json',import.meta.url))
const students=Number(process.argv[2]||30)
if(!Number.isInteger(students)||students<1||students>60)throw new Error('Use 1–60 synthetic students')
await mkdir(resolve(root,'.cache'),{recursive:true})
const dir=await mkdtemp(join(root,'.cache','classroom-'))
await writeFile(join(dir,'test.db'),'')
const env={...process.env,DATABASE_URL:'file:'+join(dir,'test.db').replaceAll('\\','/'),NODE_ENV:'test',JWT_SECRET:'classroom-synthetic-jwt-secret-1234567890123456789',BST_BOT_BRIDGE_SECRET:'classroom-synthetic-bridge-secret-123456789012345',BST_ADMIN_PHONE:'',BST_ADMIN_EMAIL:'',BOT_TOKEN:'',TELEGRAM_BOT_TOKEN:'',BST_DEV_OTP:'false',PORT:'3388',BST_API_BIND_HOST:'127.0.0.1'}
function prepare(args){if(spawnSync(process.execPath,args,{cwd:apiRoot,env,stdio:'pipe'}).status!==0)throw new Error('Temporary DB preparation failed')}
prepare([require.resolve('prisma/build/index.js'),'migrate','deploy'])
prepare(['--import','tsx','prisma/seed.ts'])
const server=spawn(process.execPath,['--import','tsx','src/index.ts'],{cwd:apiRoot,env,windowsHide:true,stdio:'pipe'})
server.stdout.resume();server.stderr.resume()
let startupError=false;server.on('error',()=>{startupError=true})
const records=[],failures=[]
async function request(label,path,method='GET',body,cookie,bridge=false){
 const start=performance.now()
 let status=0
 try{
  const response=await fetch('http://127.0.0.1:3388/api'+path,{method,signal:AbortSignal.timeout(15000),headers:{'content-type':'application/json','x-bst-request':'1',...(cookie?{cookie}:{}),...(bridge?{'x-bst-bot-secret':env.BST_BOT_BRIDGE_SECRET}:{})},body:body===undefined?undefined:JSON.stringify(body)})
  status=response.status
  const data=await response.json()
  if(!response.ok)throw new Error('HTTP '+status)
  return {data,cookie:response.headers.getSetCookie().find(value=>value.startsWith('bst_auth='))?.split(';')[0]}
 }finally{records.push({label,status,ms:performance.now()-start})}
}
let report
try{
 let ready=false
 for(let i=0;i<80;i++){
  if(startupError||server.exitCode!==null)throw new Error('Isolated API startup failed; port may be occupied')
  try{const r=await fetch('http://127.0.0.1:3388/api/ready',{signal:AbortSignal.timeout(500)});if(r.ok){ready=true;break}}catch{}
  await delay(250)
 }
 if(!ready)throw new Error('Isolated API not ready')
 records.length=0
 const started=performance.now()
 await Promise.all(Array.from({length:students},async(_,i)=>{
  try{
   const telegramId=String(880000000+i)
   const contact=await request('contact','/telegram/bot/contact','POST',{telegramId,phone:'+99890'+String(1000000+i)},undefined,true)
   const verified=await request('verify','/telegram/bot/otp/verify','POST',{telegramId,code:contact.data.code},undefined,true)
   const consumed=await request('login','/telegram/consume','POST',{token:verified.data.token})
   const cookie=consumed.cookie
   if(!cookie)throw new Error('No session cookie')
   await request('catalog','/programs','GET',undefined,cookie)
   const test=(await request('questions','/tests/current','GET',undefined,cookie)).data
   const session=(await request('start','/tests/sessions','POST',{grade:i%2?11:9,nickname:'Azizbek',city:'Buxoro',language:'uz'},cookie)).data.session
   for(const q of test.questions)await request('answer',`/tests/sessions/${session.id}/answers`,'PUT',{questionId:q.id,selectedIds:[q.options[0].id]},cookie)
   await request('complete',`/tests/sessions/${session.id}/complete`,'POST',{},cookie)
   const results=(await request('results',`/recommendations/${session.id}`,'GET',undefined,cookie)).data
   if(results.recommendations.length!==4)throw new Error('Unexpected recommendations')
   const stored=(await request('saved-answers',`/tests/sessions/${session.id}`,'GET',undefined,cookie)).data.session
   if(!stored.completedAt||stored.answers.length!==test.questions.length)throw new Error('Incomplete stored session')
  }catch(error){failures.push({student:i,error:error.message})}
 }))
 const durationMs=performance.now()-started
 const percentile=(values,p)=>Math.round(values.sort((a,b)=>a-b)[Math.min(values.length-1,Math.ceil(values.length*p)-1)])
 const summary={}
 for(const label of new Set(records.map(r=>r.label))){const subset=records.filter(r=>r.label===label);summary[label]={requests:subset.length,p50ms:percentile(subset.map(r=>r.ms),.5),p95ms:percentile(subset.map(r=>r.ms),.95),maxMs:Math.round(Math.max(...subset.map(r=>r.ms)))}}
 report={createdAt:new Date().toISOString(),students,completed:students-failures.length,durationMs:Math.round(durationMs),requests:records.length,requestsPerSecond:Number((records.length/(durationMs/1000)).toFixed(1)),statuses:records.reduce((a,r)=>(a[r.status]=(a[r.status]||0)+1,a),{}),summary,failures,scope:'Single local Node process, temporary seeded SQLite, no think time, shared loopback IP; not production capacity or Telegram delivery benchmark'}
 await writeFile(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n')
 console.log(JSON.stringify(report,null,2))
 console.log('Private synthetic report: '+join(dir,'report.json'))
 if(failures.length)process.exitCode=1
}finally{
 const stopped=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([stopped,delay(3000)])
}
