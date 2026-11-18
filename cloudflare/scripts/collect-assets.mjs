// Only the public student website belongs in this Worker. Admin lives in
// ../bst-navigator-admin, with a separate Cloudflare Worker and Access policy.
import {cp,mkdir,rm,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..')
const out=resolve(root,'cloudflare/dist')
const website=resolve(root,'apps/web/dist')
if(!(await stat(website).catch(()=>null))?.isDirectory())throw Error(`Missing website build: ${website}`)
await rm(out,{recursive:true,force:true})
await mkdir(out,{recursive:true})
await cp(website,out,{recursive:true})
console.log('Public BST website assets only (no admin panel)')
