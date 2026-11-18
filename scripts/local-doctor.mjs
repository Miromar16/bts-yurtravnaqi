/** Friendly, secret-safe preflight for the Windows local website + Python bot. */
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {isIP} from 'node:net'
const root=resolve(import.meta.dirname,'..')
const file=name=>resolve(root,name)
function readEnv(name){
  if(!existsSync(file(name)))return {}
  const values={}
  for(const line of readFileSync(file(name),'utf8').replace(/^\uFEFF/,'').split(/\r?\n/)){
    const m=line.match(/^\s*(?:export\s+)?([A-Za-z_][\w]*)\s*=\s*(.*)$/)
    if(!m)continue
    const value=m[2].trim()
    const quoted=value.match(/^(?:"([^"]*)"|'([^']*)')(?:\s*(?:#.*)?)?$/)
    values[m[1]]=quoted?(quoted[1]??quoted[2]):value.replace(/\s+#.*$/,'').trim()
  }
  return values
}
const api=readEnv('apps/api/.env'),bot=readEnv('telegram-python-bot/.env')
const pythonExe=process.platform==='win32'?'telegram-python-bot/.venv/Scripts/python.exe':'telegram-python-bot/.venv/bin/python'
const token=bot.BOT_TOKEN||bot.TELEGRAM_BOT_TOKEN||api.BOT_TOKEN||api.TELEGRAM_BOT_TOKEN||''
const site=bot.BST_PUBLIC_WEB_URL||api.BST_PUBLIC_WEB_URL||''
const localMode=(bot.BST_LOCAL_TEST_MODE||api.BST_LOCAL_TEST_MODE||'').toLowerCase()==='true'
const statuses=[]
function check(ok,label,fix){
  console.log(`[${ok?' OK ':'FIX '}] ${label}`)
  statuses.push({ok,fix})
  return ok
}
function siteValid(raw){
  try{
    const url=new URL(raw)
    if(url.username||url.password)return false
    if(url.protocol==='https:')return !/(?:^|\.)example\.|your-real-domain|your-site|your-domain/i.test(url.hostname)
    if(url.protocol!=='http:'||!localMode||url.port!=='5173'||url.search||url.hash||url.pathname!=='/')return false
    if(['localhost','127.0.0.1'].includes(url.hostname))return true
    if(isIP(url.hostname)!==4)return false
    const o=url.hostname.split('.').map(Number)
    return o[0]===10||(o[0]===192&&o[1]===168)||(o[0]===172&&o[1]>=16&&o[1]<=31)
  }catch{return false}
}
const secretOk=(value,placeholders)=>!!value&&value.length>=32&&!placeholders.some(p=>value.startsWith(p))
console.log('\nBST Navigator / Local readiness (secrets are never printed)')
check(existsSync(file('node_modules/vite/package.json')),'JavaScript dependencies installed','Run npm install')
check(existsSync(file(pythonExe)),'Python bot virtual environment exists','Run SETUP-LOCAL-WINDOWS.cmd')
check(existsSync(file('apps/api/prisma/dev.db')),'SQLite database initialized','Run npm run db:upgrade')
check(secretOk(api.JWT_SECRET,['CHANGE_THIS_','REPLACE_WITH_']),'API JWT secret configured','Run node scripts/ensure-local-env.mjs; review apps/api/.env if the key is custom but too short')
check(secretOk(api.BST_BOT_BRIDGE_SECRET,['CHANGE_THIS_','REPLACE_WITH_']),'API Telegram bridge secret configured','Run node scripts/ensure-local-env.mjs')
check(/^\d{5,12}:[A-Za-z0-9_-]{30,}$/.test(token),'Telegram bot token has a valid format','Check BOT_TOKEN in telegram-python-bot/.env. Paste ONLY the BotFather token, not a URL; do not send it here.')
check(siteValid(site),'Website URL and local/HTTPS mode configured','For local tests set BST_LOCAL_TEST_MODE="true" and BST_PUBLIC_WEB_URL="http://127.0.0.1:5173" in telegram-python-bot/.env')
check(!bot.BST_BOT_BRIDGE_SECRET||bot.BST_BOT_BRIDGE_SECRET===api.BST_BOT_BRIDGE_SECRET,'Bot/API bridge secrets match','Remove BST_BOT_BRIDGE_SECRET from telegram-python-bot/.env to inherit it from apps/api/.env, or set exactly the same secret privately')
check(existsSync(file('apps/web/src/components/AdmissionApplicationModal.vue')),'Application form component exists','Install the Local Start Repair PATCH')
if(site.startsWith('http:'))console.log('Local mode: Telegram Desktop on this PC only; plain HTTP is NOT suitable for public use.')
const missing=statuses.filter(s=>!s.ok)
if(missing.length){
  console.log('\nFix these items before starting:')
  for(const x of missing)console.log(' - '+x.fix)
}
if(process.argv.includes('--require-bot')&&missing.length)process.exitCode=1
