// Exercise recovered production code against temporary D1; no remote bindings.
import {spawn,spawnSync} from 'node:child_process'
import {mkdir,mkdtemp,writeFile,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {setTimeout} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const jwt=createRequire(new URL('../apps/api/package.json',import.meta.url))('jsonwebtoken')
const root=resolve(import.meta.dirname,'..'),cli=resolve(root,'node_modules/wrangler/bin/wrangler.js')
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
run(['d1','execute','bst-backend-local','--local','--persist-to',persist,'--command',"INSERT INTO User(id,role,phone,phoneVerifiedAt) VALUES ('baseline-student','student','+998900000001','2026-11-25T00:00:00.000Z')"])
const child=spawn(process.execPath,[cli,'dev','--local','--ip','127.0.0.1','--port','3391','--persist-to',persist,'--config',config],{cwd:root,env,windowsHide:true,stdio:'pipe'})
child.stdout.resume();child.stderr.resume()
const get=path=>fetch('http://127.0.0.1:3391'+path,{signal:AbortSignal.timeout(2000)})
try{
 let ready=false
 for(let i=0;i<80;i++){if(child.exitCode!==null)throw new Error('Local Worker exited');try{if((await get('/api/health')).ok){ready=true;break}}catch{}await setTimeout(500)}
 assert.ok(ready,'Worker must start')
 assert.equal((await(await get('/api/programs')).json()).programs.length,8)
 assert.equal((await get('/api/tests/current')).status,401)
 const cookie='bst_auth='+jwt.sign({id:'baseline-student',role:'student',authVersion:3},source.vars.JWT_SECRET,{expiresIn:300})
 const questions=await fetch('http://127.0.0.1:3391/api/tests/current',{headers:{cookie},signal:AbortSignal.timeout(2000)})
 assert.equal(questions.status,200)
 assert.ok((await questions.json()).questions.length>0)
 assert.equal((await get('/api/profile')).status,401)
 assert.equal((await get('/api/cf-admin/overview')).status,503)
 const invalid=await fetch('http://127.0.0.1:3391/api/cf-admin/overview',{headers:{'x-bst-admin-token':'invalid'},signal:AbortSignal.timeout(2000)})
 assert.equal(invalid.status,401)
 const serviceToken=(role,options={})=>jwt.sign({role},source.vars.ADMIN_SERVICE_SECRET,{algorithm:'HS256',subject:role,issuer:'bst-navigator-admin',audience:'bst-navigator',expiresIn:60,...options})
 const staffRequest=(token,path,method='GET',body)=>fetch('http://127.0.0.1:3391'+path,{method,headers:{'x-bst-admin-token':token,'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(5000)})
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
 const retired=await fetch('http://127.0.0.1:3391/api/telegram/consume',{method:'POST',headers:{'content-type':'application/json'},body:'{}',signal:AbortSignal.timeout(2000)})
 assert.equal(retired.status,410)
 console.log('PASS: recovered Worker boots; 8 programs; student-only assessment; admin/director read; director writes denied; forged/expired/wrong-audience service tokens denied; ticket login retired. Temporary D1 only.')
}finally{const stopped=new Promise(resolve=>child.once('exit',resolve));child.kill();await Promise.race([stopped,setTimeout(3000)])}
