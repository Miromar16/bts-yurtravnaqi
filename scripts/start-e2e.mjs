import { spawn, spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { resolve, join, sep } from 'node:path'
import { createRequire } from 'node:module'

const root=resolve(import.meta.dirname,'..')
const cache=resolve(root,'.cache')
await mkdir(cache,{recursive:true})
const directory=await mkdtemp(join(cache,'bst-e2e-'))
if(!directory.startsWith(cache+sep))throw new Error('Unexpected temporary database location')
await writeFile(join(directory,'test.db'),'')
const env={...process.env,DATABASE_URL:'file:'+join(directory,'test.db').replaceAll('\\','/'),NODE_ENV:'test',
 JWT_SECRET:'bst-e2e-only-jwt-secret-not-for-real-use-123456789',
 BST_BOT_BRIDGE_SECRET:'bst-e2e-only-bridge-secret-not-for-real-use-123456789',BST_DEV_OTP:'false',
 BST_ADMIN_PHONE:'',BST_ADMIN_EMAIL:'',BOT_TOKEN:'',TELEGRAM_BOT_TOKEN:'',PORT:'3296',BST_API_BIND_HOST:'127.0.0.1',WEB_ORIGIN:'http://127.0.0.1:3297',API_PROXY_TARGET:'http://127.0.0.1:3296'}
const apiRoot=resolve(root,'apps/api')
const require=createRequire(new URL('../apps/api/package.json',import.meta.url))
const children=[]
function run(args){const result=spawnSync(process.execPath,args,{cwd:apiRoot,env,stdio:'pipe'});if(result.status!==0)throw new Error('E2E database preparation failed')}
async function stop(code=0){for(const child of children)child.kill();await new Promise(resolve=>setTimeout(resolve,500));await rm(directory,{recursive:true,force:true}).catch(()=>{});process.exit(code)}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void stop()})
process.on('exit',()=>{for(const child of children)child.kill()})
try{
 run([require.resolve('prisma/build/index.js'),'migrate','deploy'])
 run(['--import','tsx','prisma/seed.ts'])
 run(['--import','tsx','--input-type=module','-e',"const {createPrismaClient}=await import('./src/database.ts');const db=createPrismaClient();try{if(await db.user.count())throw new Error('Unexpected non-synthetic E2E users')}finally{await db.$disconnect()}"])
 for(const [cwd,args] of [[apiRoot,['--import','tsx','src/index.ts']],[resolve(root,'apps/web'),[resolve(root,'node_modules/vite/bin/vite.js'),'--host','127.0.0.1','--port','3297','--strictPort']]]){
  const child=spawn(process.execPath,args,{cwd,env,stdio:'pipe',windowsHide:true});children.push(child)
  child.stdout.resume();child.stderr.resume()
  child.once('exit',code=>{if(code)process.exit(code)})
 }
 console.log('Isolated E2E services started with temporary SQLite.')
}catch(error){console.error(error.message);await stop(1)}
