// Restore the local API alongside an already running Vite; leave it running.
import {spawn} from 'node:child_process'
import {resolve} from 'node:path'
import {setTimeout} from 'node:timers/promises'
const root=resolve(import.meta.dirname,'..')
async function read(path){
 const response=await fetch(`http://127.0.0.1:3000${path}`,{signal:AbortSignal.timeout(1000)})
 if(!response.ok)throw new Error('API is not ready')
 return response.json()
}
let child
try{
 try{if((await read('/api/ready')).ok!==true)throw new Error('Not ready')}
 catch{
  child=spawn(process.execPath,['--import','tsx','src/index.ts'],{cwd:resolve(root,'apps/api'),env:{...process.env,PORT:'3000',BST_API_BIND_HOST:'127.0.0.1'},detached:true,windowsHide:true,stdio:'ignore'})
  let spawnError=false
  child.on('error',()=>{spawnError=true})
  child.unref()
  let ready=false
  for(let i=0;i<40;i++){
   if(spawnError||child.exitCode!==null)break
   try{if((await read('/api/ready')).ok===true){ready=true;break}}catch{}
   await setTimeout(250)
  }
  if(!ready)throw new Error('API could not start; run npm run start -w @bst/api in a terminal for diagnostics.')
 }
 const data=await read('/api/programs')
 const count=Array.isArray(data)?data.length:data.programs?.length
 if(count!==8)throw new Error('Unexpected catalog count; database was not changed.')
 console.log('API ready on 127.0.0.1:3000; catalog: 8 programs. API left running.')
 try{
  const response=await fetch('http://127.0.0.1:5173/api/programs',{signal:AbortSignal.timeout(3000)})
  const result=await response.json()
  const total=Array.isArray(result)?result.length:result.programs?.length
  if(!response.ok||total!==8)throw new Error('Proxy failed')
  console.log('Vite :5173 /api/programs: HTTP 200, 8 programs.')
 }catch{console.log('Vite :5173 proxy not confirmed; start the frontend with npm run dev -w @bst/web if needed.')}
}catch(error){console.error(error.message);process.exitCode=1}
