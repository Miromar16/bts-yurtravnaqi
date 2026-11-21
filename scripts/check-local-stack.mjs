import {compactCode,matchCode} from './source-contract.mjs'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8')
const bot=read('telegram-python-bot/bot.py')
const helper=read('telegram-python-bot/bot_helpers.py')
const api=['index.ts','app.ts','routes/telegram.ts','routes/admissions.ts'].map(p=>read('apps/api/src/'+p)).join('\n')
const front=read('apps/web/src/views/Test.vue')
const vite=read('apps/web/vite.config.ts')
const pkg=JSON.parse(read('package.json'))
for(const path of ['SETUP-LOCAL-WINDOWS.cmd','START-LOCAL-WINDOWS.cmd','scripts/setup-local.mjs',
'scripts/local-doctor.mjs','scripts/start-python-bot.mjs','telegram-python-bot/.env.example']){
 assert.ok(existsSync(path),`Missing local launch file ${path}`)
}
assert.match(helper,/def require_local_site\(/)
assert.match(helper,/local_test: bool = False/)
assert.match(helper,/ipaddress.IPv4Network\("192\.168\.0\.0\/16"\)/)
assert.match(bot,/contact\.user_id != message\.from_user\.id/)
assert.match(bot,/local_test=LOCAL_TEST/)
assert.match(bot,/BST_CLEAR_WEBHOOK_ON_START/)
matchCode(api,/app\.post\('\/api\/telegram\/bot\/contact'/)
matchCode(api,/app\.post\('\/api\/telegram\/bot\/handoff'/)
matchCode(api,/app\.post\('\/api\/telegram\/consume'/)
matchCode(api,/app\.post\('\/api\/admissions'/)
matchCode(api,/process\.env\.BST_API_BIND_HOST/)
assert.match(vite,/http:\/\/127\.0\.0\.1:3000/)
assert.match(front,/url\.searchParams\.get\('bst_login'\)/)
assert.match(pkg.scripts['dev:local'],/concurrently/)
assert.match(pkg.scripts['telegram:dev'],/start-python-bot/)
for(const cmd of ['SETUP-LOCAL-WINDOWS.cmd','START-LOCAL-WINDOWS.cmd']){
 assert.doesNotMatch(read(cmd),/prisma migrate reset|rmdir.*dev\.db|del\s+dev\.db/i)
}
console.log('OK: local setup, bot token safety, private-only test links, /api proxy, one-use handoff and Windows scripts.')
