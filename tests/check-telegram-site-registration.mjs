import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const load=(name)=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const api=load('cloudflare/api.ts')
const app=load('apps/web/src/App.vue')
const testVue=load('apps/web/src/views/Test.vue')
const router=load('apps/web/src/main.ts')
const botMenu=load('cloudflare/telegram-menu.ts')

test('Telegram button opens custom domain; website still requires verified login',()=>{
 assert.match(api, /return `https:\/\/soliqtexnikum\.uz\/\?lang=\$\{lang\}`/)
 assert.doesNotMatch(api, /return [^\n]*\?bst_login=/)
 assert.match(botMenu,/🌐 Перейти на сайт/)
 assert.match(router,/return \{path:'\/login'/)
})
test('legacy Telegram session handoff is blocked',()=>{
 assert.match(api, /app\.post\('\/api\/telegram\/consume',[^\n]*status\(410\)/)
 assert.doesNotMatch(app,/post\('\/telegram\/consume'/)
 assert.doesNotMatch(testVue,/post\('\/telegram\/consume'/)
 assert.doesNotMatch(router,/if\(typeof to\.query\.bst_login/)
})
test('only website OTP can make a current student session',()=>{
 assert.match(api,/authVersion:3/)
 assert.match(api,/createSessionSecurity\(/)
 assert.match(load('apps/api/src/security/sessions.ts'),/c\.authVersion!==3/)
 assert.match(api,/setAuthCookie\(res,\{id:user\.id,role:'student',authVersion:3\}\)/)
 assert.match(api,/app\.post\('\/api\/auth\/phone\/verify'/)
 assert.match(api,/await telegramSend\(user\.telegramId,notice,undefined,true\)/)
})
test('test guarded on frontend and API; results remain private',()=>{
 assert.match(router,/to\.path!=='\/test' && !to\.path\.startsWith\('\/results\/'\)/)
 assert.match(router,/return \{path:'\/login'/)
 assert.match(testVue,/if\(!store\.user \|\| store\.user\.role!=='student'\)/)
 for(const route of ['current','versions/:id','sessions']){
  const pos=api.indexOf(`app.${route==='sessions'?'post':'get'}('/api/tests/${route}'`)
  assert.ok(pos>=0,route)
  assert.match(api.slice(pos,pos+200),/requireVerifiedStudent\(req\)/)
 }
})
test('server-side admin login integration remains in the main worker',()=>{
 assert.match(api,/function adminServiceIdentity\(/)
 assert.match(api,/const staff=adminServiceIdentity\(req\)/)
 assert.match(load('cloudflare/worker.ts'),/ADMIN_SERVICE_SECRET\?:string/)
})

test('Telegram /start is processed before webhook acknowledgement; callbacks are answered',()=>{
 assert.match(api,/await processTelegramUpdate\(update\)/)
 assert.match(api,/async function telegramAnswerCallback\(callbackId:string\)/)
 assert.match(api,/answerCallbackQuery/)
})
