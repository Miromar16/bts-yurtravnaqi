// Lightweight, dependency-free preflight. Does not publish data or access Cloudflare.
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
const f=(name)=>readFileSync(resolve(process.cwd(),name),'utf8')
let failures=0
function check(label,ok){console.log((ok?'[ OK ] ':'[FAIL] ')+label);if(!ok)failures++}
for(const name of ['cloudflare/worker.ts','cloudflare/api.ts','cloudflare/wrangler.jsonc','cloudflare/prisma/schema.prisma','cloudflare/migrations/0001_init.sql','cloudflare/seed.sql','CLOUDFLARE-SETUP-RU.md']){
 check(name,existsSync(resolve(process.cwd(),name)))
}
const config=f('cloudflare/wrangler.jsonc')
const worker=f('cloudflare/worker.ts')
const api=f('cloudflare/api.ts')
const sql=f('cloudflare/seed.sql')
check('D1 binding',config.includes('"binding": "DB"'))
check('No real D1 database id bundled',config.includes('PUT_YOUR_D1_DATABASE_ID_HERE'))
check('Worker routes public API and keeps admin assets separate',worker.includes('/api/')&&worker.includes('ADMIN_ORIGIN')&&!worker.includes('checkAdminAccess'))
check('No embedded admin application',!existsSync(resolve(process.cwd(),'apps/admin')))
check('Signed Access JWT verification',api.includes('createVerify')&&api.includes('CF_ACCESS_AUD')&&api.includes('CF_ADMIN_EMAILS'))
check('Verified Telegram contact',api.includes('message.contact.user_id')&&api.includes('TELEGRAM_WEBHOOK_SECRET'))
check('Telegram notices queued and dispatched',api.includes('dispatchTelegramNotices')&&api.includes('telegramApplicationNotice'))
check('Admin API in backend with Access verification',api.includes('/api/cf-admin/overview')&&api.includes('cfIdentity'))
check('Eight BST programs', (sql.match(/INSERT OR IGNORE INTO "EducationProgram"/g)||[]).length===8)
check('Fifteen test questions', (sql.match(/INSERT OR IGNORE INTO "Question"/g)||[]).length===15)
check('Sixty answer options', (sql.match(/INSERT OR IGNORE INTO "AnswerOption"/g)||[]).length===60)
console.log(failures?`FAILED: ${failures} Cloudflare layout checks`:'Cloudflare layout checks passed. Runtime deployment is NOT tested.')
if(failures)process.exitCode=1
