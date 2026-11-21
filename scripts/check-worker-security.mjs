// Local-only workerd + persisted D1. All accounts, keys and data are synthetic.
import {spawn,spawnSync} from 'node:child_process'
import {mkdtemp,mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {setTimeout} from 'node:timers/promises'
import assert from 'node:assert/strict'
const root=resolve(import.meta.dirname,'..'),cache=resolve(root,'.cache')
await mkdir(cache,{recursive:true})
const folder=await mkdtemp(join(cache,'worker-security-')),persist=join(folder,'state'),config=join(folder,'wrangler.json')
const require=createRequire(new URL('../apps/api/package.json',import.meta.url)),jwt=require('jsonwebtoken')
const secret='isolated-worker-audit-jwt-secret-not-for-production-123456789'
const source=JSON.parse(await readFile(resolve(root,'cloudflare/wrangler.jsonc'),'utf8'))
source.name='bst-security-local';source.main=resolve(root,'cloudflare/worker.ts');delete source.$schema;delete source.triggers
source.assets={...source.assets,directory:resolve(root,'cloudflare/dist')}
source.d1_databases=[{binding:'DB',database_name:'audit-db',database_id:'00000000-0000-0000-0000-000000000001',migrations_dir:resolve(root,'cloudflare/migrations')}]
source.vars={NODE_ENV:'production',JWT_SECRET:secret,BST_BOT_BRIDGE_SECRET:'isolated-worker-audit-bridge-secret-not-for-production',WEB_ORIGIN:'http://127.0.0.1:3310',ADMIN_ORIGIN:'https://admin.example.test',PUBLIC_SITE_ORIGIN:'https://site.example.test',TELEGRAM_BOT_TOKEN:'',TELEGRAM_WEBHOOK_SECRET:'isolated-audit-webhook-secret',CF_ACCESS_TEAM_DOMAIN:'audit.cloudflareaccess.com',CF_ACCESS_AUD:'audit-audience',CF_ADMIN_EMAILS:'admin@example.test'}
await writeFile(config,JSON.stringify(source,null,2))
const cli=resolve(root,'node_modules/wrangler/bin/wrangler.js')
const env={...process.env,WRANGLER_SEND_METRICS:'false'}
function wrangler(args){const result=spawnSync(process.execPath,[cli,...args,'--config',config],{cwd:root,env,encoding:'utf8',timeout:120000});if(result.status!==0)throw new Error('Local D1 setup failed: '+(result.stderr||result.stdout).slice(-1800))}
function sql(text,name='fixture.sql'){return writeFile(join(folder,name),text).then(()=>wrangler(['d1','execute','audit-db','--local','--persist-to',persist,'--file',join(folder,name)]))}
const cookie=(id,role='student')=>'bst_auth='+jwt.sign({id,role,authVersion:3},secret,{issuer:'bst-navigator',audience:'bst-web',subject:id,jwtid:'session-'+id,expiresIn:600})
let child,logs='',checks=0
const base='http://127.0.0.1:3310'
async function request(path,method='GET',auth,body){return fetch(base+path,{method,headers:{'x-bst-request':'1',...(auth?{cookie:auth}:{}),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)})}
async function status(path,method,auth,expected,body){const response=await request(path,method,auth,body);assert.equal(response.status,expected,method+' '+path+' '+(response.status!==expected?await response.clone().text():''));checks++;return response}
try{
 wrangler(['d1','migrations','apply','audit-db','--local','--persist-to',persist])
 wrangler(['d1','execute','audit-db','--local','--persist-to',persist,'--file',resolve(root,'cloudflare/seed.sql')])
 let fixture='',fixtureIndex=0
 for(const [id,role] of [['audit-student','student'],['audit-admin','admin'],['audit-consultant','consultant'],['audit-complete-user','student']]){
  fixture+=`INSERT INTO User(id,role,phone,phoneVerifiedAt,telegramId) VALUES ('${id}','${role}','+998${String(900000000+fixtureIndex++).padStart(9,'0')}','2026-01-01T00:00:00.000Z','${800000000+fixtureIndex}');\n`
  fixture+=`INSERT INTO AuthSession(id,userId,role,expiresAt) VALUES ('session-${id}','${id}','${role}','${new Date(Date.now()+3600000).toISOString()}');\n`
 }
 fixture+=`INSERT INTO TestSession(id,userId,testVersionId,grade,updatedAt) SELECT 'audit-assessment','audit-complete-user',id,9,CURRENT_TIMESTAMP FROM TestVersion WHERE isPublished=1 LIMIT 1;
 INSERT INTO StudentAnswer(id,sessionId,questionId,selectedIdsJson,updatedAt)
 SELECT 'audit-answer-'||q.id,'audit-assessment',q.id,json_array(o.id),CURRENT_TIMESTAMP FROM Question q JOIN AnswerOption o ON o.questionId=q.id
 WHERE q.testVersionId=(SELECT testVersionId FROM TestSession WHERE id='audit-assessment') AND o.position=(SELECT MIN(position) FROM AnswerOption WHERE questionId=q.id);`
 await sql(fixture)
 child=spawn(process.execPath,[cli,'dev','--local','--ip','127.0.0.1','--port','3310','--persist-to',persist,'--config',config],{cwd:root,env,windowsHide:true,stdio:'pipe'})
 child.stdout.on('data',data=>{logs=(logs+data).slice(-6000)});child.stderr.on('data',data=>{logs=(logs+data).slice(-6000)})
 let ready=false
 for(let i=0;i<100;i++){if(child.exitCode!==null)throw new Error('Local Worker exited');try{if((await request('/api/health')).ok){ready=true;break}}catch{}await setTimeout(500)}
 if(!ready)throw new Error('Local Worker did not become ready')
 const asset=await status('/','GET',undefined,200)
 assert.equal(asset.headers.get('x-frame-options'),'DENY');checks++
 assert.equal(asset.headers.get('referrer-policy'),'no-referrer');checks++
 assert.equal((await (await status('/api/programs','GET',undefined,200)).json()).programs.length,8)
 const routes=[['GET','/api/admin/dashboard'],['GET','/api/admin/consultations'],['GET','/api/admin/admissions'],['PATCH','/api/admin/admissions/missing'],['PATCH','/api/admin/consultations/missing'],['GET','/api/admin/questions'],['PATCH','/api/admin/questions/missing'],['GET','/api/admin/institutions'],['POST','/api/admin/institutions'],['PATCH','/api/admin/institutions/missing'],['GET','/api/admin/programs'],['POST','/api/admin/programs'],['PATCH','/api/admin/programs/missing'],['GET','/api/admin/groups'],['POST','/api/admin/groups'],['PATCH','/api/admin/groups/missing']]
 for(const [method,path] of routes){await status(path,method,undefined,401,method==='GET'?undefined:{});await status(path,method,cookie('audit-student'),403,method==='GET'?undefined:{})}
 for(const [method,path] of [['GET','/api/profile'],['PATCH','/api/profile'],['GET','/api/profile/results'],['GET','/api/profile/saved'],['POST','/api/profile/saved'],['DELETE','/api/profile/saved/missing'],['GET','/api/consultations/my'],['GET','/api/admissions/by-session/missing'],['DELETE','/api/auth/me']])await status(path,method,undefined,401,method==='GET'?undefined:{})
 for(const [method,path] of [['GET','/api/cf-admin/overview'],['PATCH','/api/cf-admin/admissions/missing'],['GET','/api/directions'],['POST','/api/directions'],['PATCH','/api/directions/1'],['DELETE','/api/directions/1']]){
  for(const auth of [undefined,cookie('audit-student'),cookie('audit-consultant','consultant')])await status(path,method,auth,401,method==='GET'?undefined:{})
 }
 await status('/api/admin/dashboard','GET',cookie('audit-admin','admin'),200)
 await status('/api/admin/dashboard','GET',cookie('audit-consultant','consultant'),200)
 await status('/api/admin/institutions','POST',cookie('audit-consultant','consultant'),403,{})
 const institutionsBefore=(await (await request('/api/admin/institutions','GET',cookie('audit-admin','admin'))).json()).institutions.length
 await sql("CREATE TRIGGER audit_failure BEFORE INSERT ON AdminAuditLog BEGIN SELECT RAISE(ABORT,'synthetic audit failure'); END",'audit-failure.sql')
 try{
  const failed=await request('/api/admin/institutions','POST',cookie('audit-admin','admin'),{nameRu:'Rollback College',nameUz:'Rollback College',city:'Buxoro',type:'COLLEGE'})
  assert(failed.status>=400&&![401,403].includes(failed.status));checks++
  const after=(await (await request('/api/admin/institutions','GET',cookie('audit-admin','admin'))).json()).institutions.length
  assert.equal(after,institutionsBefore);checks++
 }finally{await sql('DROP TRIGGER audit_failure','audit-restore.sql')}
 await sql("UPDATE User SET role='student' WHERE id='audit-admin'",'demote.sql')
 await status('/api/admin/dashboard','GET',cookie('audit-admin','admin'),401)
 const completed=await Promise.all([request('/api/tests/sessions/audit-assessment/complete','POST',cookie('audit-complete-user'),{}),request('/api/tests/sessions/audit-assessment/complete','POST',cookie('audit-complete-user'),{})])
 assert.deepEqual(completed.map(r=>r.status).sort(),[200,409]);checks++
 const recommendations=await (await status('/api/recommendations/audit-assessment','GET',cookie('audit-complete-user'),200)).json()
 assert.equal(recommendations.recommendations.length,4);checks++
 const cooldown=await Promise.all([request('/api/auth/phone/request','POST',undefined,{phone:'+998900000000'}),request('/api/auth/phone/request','POST',undefined,{phone:'+998900000000'})])
 assert.deepEqual(cooldown.map(response=>response.status).sort(),[200,429]);checks+=2
 const unknown=await request('/api/auth/phone/request','POST',undefined,{phone:'+998909999999'})
 assert.equal(unknown.status,200);checks++
 const knownPayload=await cooldown.find(response=>response.status===200).json(),unknownPayload=await unknown.json()
 assert.equal(typeof knownPayload.requestId,'string');assert.equal(typeof unknownPayload.requestId,'string');checks++
 delete knownPayload.requestId;delete unknownPayload.requestId
 assert.deepEqual(knownPayload,unknownPayload);checks++
 const webhook={update_id:10001,message:{from:{id:900000099},chat:{id:900000099,type:'group'},text:'/start'}}
 for(let i=0;i<2;i++){
  const response=await fetch(base+'/api/telegram/webhook',{method:'POST',headers:{'content-type':'application/json','X-Telegram-Bot-Api-Secret-Token':'isolated-audit-webhook-secret'},body:JSON.stringify(webhook)})
  assert.equal(response.status,200)
  const body=await response.json();assert.equal(body.duplicate===true,i===1);checks++
 }
 for(const identity of ['audit-student','audit-consultant']){
  const response=await request('/api/cf-admin/overview','GET',cookie(identity,identity.includes('consultant')?'consultant':'student'))
  assert.equal(response.status,401);checks++
 }
 await status('/api/auth/logout','POST',cookie('audit-student'),200,{})
 await status('/api/profile','GET',cookie('audit-student'),401)
 const csrf=await fetch(base+'/api/auth/logout',{method:'POST',headers:{origin:'https://attacker.example',cookie:cookie('audit-consultant','consultant'),'x-bst-request':'1'}})
 assert.equal(csrf.status,403);checks++
 await status('/api/cf-admin/overview','GET',undefined,401)
 for(let i=0;i<6;i++){
  const response=await fetch(base+'/api/recommendations/missing/recalculate',{method:'POST',headers:{'x-bst-request':'1','content-type':'application/json','x-forwarded-for':`198.51.100.${i}`,'x-bst-client-ip':`203.0.113.${i}`},body:'{}'})
  assert.equal(response.status,i===5?429:401);checks++
 }
 console.log(`PASS: ${checks} local Worker/D1 security checks; no remote D1 or Telegram calls.`)
}catch(error){await setTimeout(300);console.error(error.message);console.error(logs);process.exitCode=1}
finally{if(child&&child.exitCode===null){child.kill();await new Promise(resolve=>child.once('exit',resolve))}}
