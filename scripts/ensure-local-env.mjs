/** Keep users' local secrets and SQLite data, repairing only absent/template secrets. */
import {randomBytes} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'

const root=resolve(import.meta.dirname,'..')
const dest=resolve(root,'apps/api/.env')
const secret=()=>randomBytes(48).toString('hex')
if(!existsSync(dest)){
  const template=readFileSync(resolve(root,'.env.example'),'utf8')
  mkdirSync(dirname(dest),{recursive:true})
  writeFileSync(dest,template,{mode:0o600,flag:'wx'})
  console.log('Created apps/api/.env from the local template.')
}

// Existing .env from old releases may already contain keys but still have
// CHANGE_THIS... / REPLACE_WITH... template values. Detect and fix ONLY those.
// Never rotate custom JWT keys, user-provided bot tokens or database URLs.
let contents=readFileSync(dest,'utf8')
const parsedValue=key=>{
  const pattern=new RegExp('^\\s*'+key+'\\s*=\\s*(.*)$','m')
  const match=contents.match(pattern)
  if(!match)return null
  const raw=match[1].trim()
  const quoted=raw.match(/^(?:"([^"]*)"|'([^']*)')/)
  return quoted?(quoted[1]??quoted[2]):raw.split(/\s+#/)[0].trim()
}
let repaired=false
function ensureSecret(key,isTemplate){
  const value=parsedValue(key)
  if(value!==null&&value!==''&&!isTemplate(value))return
  const replacement=`${key}="${secret()}"`
  const line=new RegExp('^\\s*'+key+'\\s*=.*$','m')
  if(line.test(contents))contents=contents.replace(line,replacement)
  else contents+=`${contents.endsWith('\n')?'':'\n'}${replacement}\n`
  repaired=true
  console.log(`${key}: generated a secure local value (not displayed).`)
}
ensureSecret('JWT_SECRET',value=>value.startsWith('CHANGE_THIS_')||value.startsWith('REPLACE_WITH_'))
ensureSecret('BST_BOT_BRIDGE_SECRET',value=>value.startsWith('REPLACE_WITH_')||value.startsWith('CHANGE_THIS_'))
if(repaired){
  // Sensitive configuration stays local; never include .env in patch archives.
  writeFileSync(dest,contents,{mode:0o600})
}
