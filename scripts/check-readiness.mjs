/** One-shot health probe for a scheduler; emits no bodies, cookies or credentials. */
const base=new URL(process.argv[2]||'http://127.0.0.1:3000')
if(!['http:','https:'].includes(base.protocol)||base.username||base.password||base.search||base.hash)throw new Error('Use a plain HTTP(S) base URL without credentials or query')
let failed=false
for(const path of ['/api/health','/api/ready']){
 const started=Date.now()
 try{
  const response=await fetch(new URL(path,base),{signal:AbortSignal.timeout(8000),redirect:'error'})
  const body=await response.json()
  const ok=response.ok&&body.ok===true
  failed ||= !ok
  console.log(JSON.stringify({time:new Date().toISOString(),path,status:response.status,ok,durationMs:Date.now()-started}))
 }catch{
  failed=true
  console.log(JSON.stringify({time:new Date().toISOString(),path,ok:false,error:'unreachable-or-invalid-response',durationMs:Date.now()-started}))
 }
}
if(failed)process.exitCode=1
