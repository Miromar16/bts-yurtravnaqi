// Exercise recovered production code against temporary D1; no remote bindings.
import {spawn,spawnSync} from 'node:child_process'
import {mkdir,mkdtemp,writeFile,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {setTimeout} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
const jwt=createRequire(new URL('../apps/api/package.json',import.meta.url))('jsonwebtoken')
const root=resolve(import.meta.dirname,'..'),cli=resolve(root,'node_modules/wrangler/bin/wrangler.js')
const prepared=spawnSync(process.execPath,[resolve(root,'cloudflare/scripts/prepare-worker-deps.mjs'),root],{cwd:root,stdio:'inherit',windowsHide:true})
if(prepared.status!==0)throw new Error('Worker dependency preparation failed')
await mkdir(join(root,'.cache'),{recursive:true})
const dir=await mkdtemp(join(root,'.cache','production-baseline-')),config=join(dir,'wrangler.json'),persist=join(dir,'state')
const source=JSON.parse(await readFile(join(root,'production-backend/cloudflare/wrangler.local.json'),'utf8'))
source.main=resolve(root,'production-backend/cloudflare/worker.ts')
source.d1_databases[0].migrations_dir=resolve(root,'production-backend/cloudflare/migrations')
source.vars={...source.vars,JWT_SECRET:'synthetic-production-baseline-secret-123456789012345',TELEGRAM_BOT_TOKEN:'',ADMIN_SERVICE_SECRET:'synthetic-admin-service-secret-123456789012345',PUBLIC_SITE_ORIGIN:'https://example.invalid'}
await writeFile(config,JSON.stringify(source))
const env={...process.env,WRANGLER_SEND_METRICS:'false',BROWSER:'none'}
function run(args){const r=spawnSync(process.execPath,[cli,...args,'--config',config],{cwd:root,env,stdio:'pipe'});if(r.status!==0)throw new Error('Local temporary D1 preparation failed')}
run(['d1','migrations','apply','bst-backend-local','--local','--persist-to',persist])
run(['d1','execute','bst-backend-local','--local','--persist-to',persist,'--file',resolve(root,'cloudflare/seed.sql')])
const sql=command=>run(['d1','execute','bst-backend-local','--local','--persist-to',persist,'--command',command])
sql("INSERT INTO User(id,role,phone,telegramId,phoneVerifiedAt) VALUES ('baseline-student','student','+998900000001','990000001','2026-11-25T00:00:00.000Z')")
const challenge='00000000-0000-4000-8000-000000000001',code='123456'
const digest=createHash('sha256').update(`${challenge}:${code}:${source.vars.JWT_SECRET}`).digest('hex')
sql(`INSERT INTO WebsitePhoneOtp(requestId,userId,codeHash,issuedAt,expiresAt,attempts) VALUES ('${challenge}','baseline-student','${digest}',${Date.now()},${Date.now()+300000},0)`)
let workerDiagnostics=''
function launch(){workerDiagnostics='';const c=spawn(process.execPath,[cli,'dev','--local','--ip','127.0.0.1','--port','3391','--persist-to',persist,'--config',config],{cwd:root,env,windowsHide:true,stdio:'pipe'});for(const stream of [c.stdout,c.stderr])stream.on('data',chunk=>{workerDiagnostics=(workerDiagnostics+chunk.toString()).slice(-16000)});return c}
let child=launch()
const get=path=>fetch('http://127.0.0.1:3391'+path,{signal:AbortSignal.timeout(10000)})
let phase='startup'
try{
 let ready=false
 for(let i=0;i<80;i++){if(child.exitCode!==null)throw new Error('Local Worker exited');try{if((await get('/api/health')).ok){ready=true;break}}catch{}await setTimeout(500)}
 assert.ok(ready,'Worker must start')
 phase='security regression checks'
 assert.equal((await(await get('/api/programs')).json()).programs.length,8)
 assert.equal((await get('/api/tests/current')).status,401)
 const verifyLogin=await fetch('http://127.0.0.1:3391/api/auth/phone/verify',{method:'POST',headers:{'content-type':'application/json','x-bst-request':'1'},body:JSON.stringify({requestId:challenge,code})})
 assert.equal(verifyLogin.status,200,'website OTP still signs in')
 const cookie=verifyLogin.headers.getSetCookie().find(value=>value.startsWith('bst_auth=')).split(';')[0]
 const questions=await fetch('http://127.0.0.1:3391/api/tests/current',{headers:{cookie},signal:AbortSignal.timeout(2000)})
 assert.equal(questions.status,200)
 const assessment=await questions.json()
 assert.ok(assessment.questions.length>0)
 assert.equal((await get('/api/profile')).status,401)
 assert.equal((await get('/api/cf-admin/overview')).status,503)
 const invalid=await fetch('http://127.0.0.1:3391/api/cf-admin/overview',{headers:{'x-bst-admin-token':'invalid'},signal:AbortSignal.timeout(2000)})
 assert.equal(invalid.status,401)
 const serviceToken=(role,options={})=>jwt.sign({role},source.vars.ADMIN_SERVICE_SECRET,{algorithm:'HS256',subject:role,issuer:'bst-navigator-admin',audience:'bst-navigator',expiresIn:60,...options})
 const staffRequest=(token,path,method='GET',body)=>fetch('http://127.0.0.1:3391'+path,{method,headers:{'x-bst-admin-token':token,'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(5000)})
 // Execute the actual admin Worker signer, not only a hand-built JWT fixture.
 const ts=createRequire(import.meta.url)('typescript')
 const adminSource=await readFile(resolve(root,'production-backend/admin/worker.ts'),'utf8')
 const adminModule=ts.transpileModule(adminSource,{compilerOptions:{target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.CommonJS}}).outputText
 const adminContext=vm.createContext({exports:{},crypto,TextEncoder,TextDecoder,btoa,atob,Request,Response,Headers,fetch})
 vm.runInContext(adminModule+'\nexports.signService=makeServiceJwt;',adminContext)
 const actualAdminToken=await adminContext.exports.signService({username:'admin',role:'admin'},source.vars.ADMIN_SERVICE_SECRET)
 assert.equal((await staffRequest(actualAdminToken,'/api/cf-admin/overview')).status,200,'actual admin Worker token is compatible')
 for(const role of ['admin','director']){
  assert.equal((await staffRequest(serviceToken(role),'/api/cf-admin/overview')).status,200,role+' reads overview')
  assert.equal((await staffRequest(serviceToken(role),'/api/directions')).status,200,role+' reads directions')
 }
 assert.equal((await staffRequest(serviceToken('director'),'/api/cf-admin/admissions/synthetic-missing','PATCH',{status:'closed'})).status,403,'director cannot mutate')
 // Production permits five seconds of clock skew; expire outside that window.
 for(const options of [{issuer:'forged-issuer'},{audience:'other-service'},{expiresIn:-10}]){
  assert.equal((await staffRequest(serviceToken('admin',options),'/api/cf-admin/overview')).status,401,'invalid service claims denied')
 }
 assert.equal((await staffRequest(serviceToken('student'),'/api/cf-admin/overview')).status,401,'unrecognized staff role denied')
 const studentRequest=(path,method='GET',body,extra={})=>fetch('http://127.0.0.1:3391'+path,{method,headers:{cookie,'x-bst-request':'1','content-type':'application/json',...extra},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(5000)})
 assert.equal((await get('/api/ready')).status,200,'new schema is ready')
 const legacy='bst_auth='+jwt.sign({id:'baseline-student',role:'student',authVersion:3},source.vars.JWT_SECRET,{expiresIn:300})
 assert.equal((await fetch('http://127.0.0.1:3391/api/profile',{headers:{cookie:legacy}})).status,401,'legacy stateless cookie denied')
 assert.equal((await studentRequest('/api/auth/logout','POST',{}, {origin:'https://attacker.invalid'})).status,403,'untrusted browser origin denied')
 assert.equal((await studentRequest('/api/auth/me')).status,200)
 assert.equal((await(await studentRequest('/api/auth/me')).json()).user.id,'baseline-student','CSRF rejection did not log out student')
 const started=await studentRequest('/api/tests/sessions','POST',{grade:9,nickname:'Aziz Karimov',city:'Buxoro',language:'uz',preferredMode:'any'})
 assert.equal(started.status,201,'production student assessment starts')
 const session=(await started.json()).session
 for(const q of assessment.questions){
  const answer=await studentRequest(`/api/tests/sessions/${session.id}/answers`,'PUT',{questionId:q.id,selectedIds:[q.options[0].id]})
  assert.equal(answer.status,200,'answer persists')
 }
 const completions=await Promise.all([studentRequest(`/api/tests/sessions/${session.id}/complete`,'POST',{}),studentRequest(`/api/tests/sessions/${session.id}/complete`,'POST',{})])
 assert.deepEqual(completions.map(r=>r.status).sort(),[200,409],'only one concurrent completion commits')
 const results=await studentRequest(`/api/recommendations/${session.id}`)
 assert.equal(results.status,200)
 assert.equal((await results.json()).recommendations.length,4,'single recommendation batch')
 assert.equal((await studentRequest(`/api/tests/sessions/${session.id}/answers`,'PUT',{questionId:assessment.questions[0].id,selectedIds:[assessment.questions[0].options[0].id]})).status,409,'completed answers cannot change')
 if(process.argv.includes('--flood')){
  phase='input validation probes'
  const injection=await studentRequest('/api/tests/sessions/'+encodeURIComponent("' OR 1=1 --"))
  assert.equal(injection.status,404,'injection-like identifier cannot select another session')
  const invalidName=await studentRequest('/api/tests/sessions','POST',{grade:9,nickname:'<script>alert(1)</script>',language:'uz'})
  // Production deliberately normalizes names before structural validation.
  // Acceptance is safe here only if no markup survives in the stored value.
  assert.ok([201,400].includes(invalidName.status),'name input is rejected or normalized')
  if(invalidName.status===201){
   const sanitized=(await invalidName.json()).session
   const stored=await(await studentRequest(`/api/tests/sessions/${sanitized.id}`)).json()
   assert.ok(!/[<>]/.test(stored.session.nickname),'HTML syntax must not survive name normalization')
   assert.notEqual(stored.session.nickname,'<script>alert(1)</script>')
  }
 }
 const directions=await(await staffRequest(serviceToken('admin'),'/api/directions')).json()
 assert.ok(directions.length>0)
 const direction=directions[0],patch={name:direction.name+' audit',code:direction.code,description:direction.description,durationYears:direction.durationYears,educationForm:direction.educationForm,status:direction.status}
 sql("CREATE TRIGGER forced_audit_failure BEFORE INSERT ON AdminAuditLog BEGIN SELECT RAISE(ABORT,'synthetic audit failure'); END")
 const failure=await staffRequest(serviceToken('admin'),`/api/directions/${direction.id}`,'PATCH',patch)
 assert.ok(failure.status>=500,'audit failure denies entire update')
 const afterFailure=await(await staffRequest(serviceToken('admin'),'/api/directions')).json()
 assert.equal(afterFailure.find(row=>row.id===direction.id).name,direction.name,'audit failure rolled back direction')
 sql('DROP TRIGGER forced_audit_failure')
 assert.equal((await staffRequest(serviceToken('admin'),`/api/directions/${direction.id}`,'PATCH',patch)).status,200,'signed admin mutation succeeds without browser headers')
 const cooldown=await Promise.all([studentRequest('/api/auth/phone/request','POST',{phone:'+998900000001'}),studentRequest('/api/auth/phone/request','POST',{phone:'+998900000001'})])
 assert.deepEqual(cooldown.map(r=>r.status).sort(),[429,502],'atomic cooldown; delivery intentionally unconfigured')
 for(let i=0;i<6;i++){
  const response=await fetch('http://127.0.0.1:3391/api/recommendations/missing/recalculate',{method:'POST',headers:{'x-bst-request':'1','content-type':'application/json','x-forwarded-for':`198.51.100.${i}`,'x-bst-client-ip':`203.0.113.${i}`},body:'{}'})
  assert.equal(response.status,i===5?429:401,'forwarded IP spoofing cannot evade computation limit')
 }
 const stopped=new Promise(resolve=>child.once('exit',resolve));child.kill();await stopped
 phase='persistent limits after restart'
 child=launch()
 let restarted=false
 for(let i=0;i<80;i++){try{if((await get('/api/ready')).ok){restarted=true;break}}catch{}await setTimeout(500)}
 assert.ok(restarted,'Worker restarts with same temporary D1')
 assert.equal((await studentRequest('/api/profile')).status,200,'persistent session survives Worker restart')
 const limited=await fetch('http://127.0.0.1:3391/api/recommendations/missing/recalculate',{method:'POST',headers:{'x-bst-request':'1','content-type':'application/json','x-bst-client-ip':'203.0.113.200'},body:'{}'})
 assert.equal(limited.status,429,'D1 rate counter survives Worker restart')
 assert.equal((await studentRequest('/api/auth/logout','POST',{})).status,200)
 assert.equal((await studentRequest('/api/profile')).status,401,'logout revokes replayed cookie')
 const retired=await fetch('http://127.0.0.1:3391/api/telegram/consume',{method:'POST',headers:{'content-type':'application/json','x-bst-request':'1'},body:'{}',signal:AbortSignal.timeout(2000)})
 assert.equal(retired.status,410)
 if(process.argv.includes('--k6')){
  phase='k6 local workload'
  const executable=(await readFile(resolve(root,'.cache/k6-executable.txt'),'utf8')).trim()
  const result=await new Promise((resolveRun,reject)=>{
   const load=spawn(executable,['run','--no-usage-report',resolve(root,'tests/k6/local-api.js')],{
    cwd:root,windowsHide:true,stdio:'inherit',
    env:{...process.env,NO_PROXY:'127.0.0.1,localhost',BST_K6_SUMMARY:resolve(root,'.cache/k6-summary-latest.json')},
   })
   load.once('error',reject);load.once('exit',resolveRun)
  })
  assert.equal(result,0,'k6 thresholds must pass')
  assert.equal((await get('/api/ready')).status,200,'API healthy after k6')
 }
 if(process.argv.includes('--flood')){
  // Local address is deliberately fixed: there is no configurable remote target.
  const groups={}
  async function burst(name,total,operation){
   phase=name+' burst';console.log('Starting local burst:',name,total,'requests, concurrency 12')
   let next=0;const samples=[],statuses={};const started=performance.now()
   await Promise.all(Array.from({length:12},async()=>{
    while(next<total){const index=next++,begin=performance.now();const response=await operation(index);await response.arrayBuffer();samples.push(performance.now()-begin);statuses[response.status]=(statuses[response.status]||0)+1}
   }))
   samples.sort((a,b)=>a-b)
   groups[name]={requests:total,concurrency:12,durationMs:Math.round(performance.now()-started),p95ms:Math.round(samples[Math.ceil(samples.length*.95)-1]),statuses}
  }
  await burst('catalog',200,()=>get('/api/programs'))
  assert.equal(groups.catalog.statuses[200],200,'all public catalog requests succeed')
  await burst('invalid-login',180,index=>fetch('http://127.0.0.1:3391/api/auth/phone/verify',{method:'POST',headers:{'x-bst-request':'1','content-type':'application/json','x-forwarded-for':`198.51.100.${index}`,'x-bst-client-ip':`203.0.113.${index}`},body:'{}',signal:AbortSignal.timeout(10000)}))
  assert.ok(groups['invalid-login'].statuses[429]>0,'burst is limited despite forged IP headers')
  assert.ok(Object.keys(groups['invalid-login'].statuses).every(status=>['400','429'].includes(status)),'invalid login never succeeds or crashes API')
  assert.equal((await get('/api/ready')).status,200,'readiness survives burst')
  assert.equal((await(await get('/api/programs')).json()).programs.length,8,'catalog still intact')
  const floodReport={createdAt:new Date().toISOString(),target:'local workerd only; temporary D1',groups,readyAfter:true,noRemoteLoad:true}
  await writeFile(resolve(root,'.cache/flood-simulation-latest.json'),JSON.stringify(floodReport,null,2)+'\n')
  console.log('LOCAL FLOOD SIMULATION: '+JSON.stringify(floodReport))
 }
 console.log('PASS: OTP issues persistent session; logout blocks replay; legacy cookies denied; CSRF enforced; admin/director permissions preserved; concurrent completion 200/409; closed answers protected; audit rollback; durable OTP/IP limits; 8 programs; ticket login retired. Temporary D1 only; no Telegram delivery.')
}catch(error){console.error('Test failed in phase:',phase,'error:',error.name);if(phase==='startup')console.error('Local synthetic Worker startup diagnostics:',workerDiagnostics);throw error}
finally{const stopped=new Promise(resolve=>child.once('exit',resolve));child.kill();await Promise.race([stopped,setTimeout(3000)])}
