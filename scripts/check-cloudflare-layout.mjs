// Lightweight, dependency-free preflight. Does not publish data or access Cloudflare.
import { DatabaseSync } from 'node:sqlite'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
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
const databaseId=config.match(/"database_id"\s*:\s*"([^"]+)"/)?.[1]
check('D1 database id is configured or explicitly templated', databaseId==='PUT_YOUR_D1_DATABASE_ID_HERE'||/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(databaseId||''))
check('Worker routes public API and keeps admin assets separate',worker.includes('/api/')&&worker.includes('ADMIN_ORIGIN')&&!worker.includes('checkAdminAccess'))
check('No embedded admin application',!existsSync(resolve(process.cwd(),'apps/admin')))
check('Signed Access JWT verification',api.includes('createVerify')&&api.includes('CF_ACCESS_AUD')&&api.includes('CF_ADMIN_EMAILS'))
check('Verified Telegram contact',api.includes('message.contact.user_id')&&api.includes('TELEGRAM_WEBHOOK_SECRET'))
check('Telegram notices queued and dispatched',api.includes('dispatchTelegramNotices')&&api.includes('telegramApplicationNotice'))
check('Admin API in backend with Access verification',api.includes('/api/cf-admin/overview')&&api.includes('cfIdentity'))
const expected=JSON.parse(f('apps/api/prisma/seed-data.json'))
const db=new DatabaseSync(':memory:')
try {
 for(const name of readdirSync(resolve('cloudflare/migrations')).filter(name=>name.endsWith('.sql')).sort())db.exec(f('cloudflare/migrations/'+name))
 db.exec(sql)
 const count=table=>db.prepare('SELECT COUNT(*) AS count FROM "'+table+'"').get().count
 const before=['EducationProgram','Question','AnswerOption'].map(count)
 check('BST programs match source data',before[0]===expected.programs.length)
 check('Test questions match source data',before[1]===expected.questions.length)
 check('Answer options match source data',before[2]===expected.questions.reduce((n,q)=>n+q.options.length,0))
 db.exec(sql)
 check('Seed can run twice without duplicate records',JSON.stringify(before)===JSON.stringify(['EducationProgram','Question','AnswerOption'].map(count)))
 check('D1 seed foreign keys remain valid',db.prepare('PRAGMA foreign_key_check').all().length===0)
} finally {db.close()}
console.log(failures?`FAILED: ${failures} Cloudflare layout checks`:'Cloudflare layout checks passed. Runtime deployment is NOT tested.')
if(failures)process.exitCode=1
