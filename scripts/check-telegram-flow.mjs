import {compactCode,matchCode} from './source-contract.mjs'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'

const text=p=>readFileSync(p,'utf8')
const api=['app.ts','routes/telegram.ts','routes/auth.ts','routes/admissions.ts','routes/admin.ts'].map(p=>text('apps/api/src/'+p)).join('\n')
const schema=text('apps/api/prisma/schema.prisma')
const bot=text('telegram-python-bot/bot.py')+'\n'+text('telegram-python-bot/bot_helpers.py')
const test=text('apps/web/src/views/Test.vue')
const results=text('apps/web/src/views/Results.vue')
const modal=text('apps/web/src/components/AdmissionApplicationModal.vue')
// Admin is a separate project; the site still provides the protected API.
const adminEmbedded=existsSync('apps/web/src/views/Admin.vue')
const admin=adminEmbedded?text('apps/web/src/views/Admin.vue'):null

for(const fragment of ['model TelegramLoginTicket','tokenHash String @id','expiresAt DateTime','telegramId String? @unique','model AdmissionApplication','sessionId String @unique','birthDate DateTime','schoolStatus String'])assert.ok(schema.includes(fragment),`Missing schema ${fragment}`)
for(const endpoint of ["'/api/telegram/bot/contact'","'/api/telegram/bot/handoff'","'/api/telegram/consume'","'/api/admissions'","'/api/admin/admissions'","'/api/admin/admissions/:id'"])assert.ok(compactCode(api).includes(compactCode(endpoint)),`Missing API endpoint ${endpoint}`)
matchCode(api,/timingSafeEqual\(expectedHash,providedHash\)/)
matchCode(api,/randomBytes\(32\)\.toString\('base64url'\)/)
matchCode(api,/telegramLoginTicket\.deleteMany\(\{where:\{tokenHash:key,expiresAt:/)
matchCode(api,/session\.userId!==user\.id\|\|!session\.completedAt/)
matchCode(api,/selected\.program\.isActive\|\|!isCurrentBSTProgram/)
matchCode(api,/user\?\.phoneVerifiedAt/)
for(const fragment of ['contact.user_id != message.from_user.id','request_contact=True','bst_start_test','bst_login'])assert.ok(bot.includes(fragment),'Missing Python bot contract '+fragment)
assert.match(test,/window\.history\.replaceState/)
assert.match(test,/await post\('\/telegram\/consume',\{token\}\)/)
assert.match(results,/rankedRecommendations\[0\]/)
assert.match(results,/AdmissionApplicationModal/)
assert.match(modal,/fullName/)
assert.match(modal,/birthDate/)
assert.doesNotMatch(modal,/schoolStatus/)
assert.match(modal,/admissionSchoolOptions/)
assert.match(modal,/consent/)
if(admin)assert.match(admin,/\/admin\/admissions/)
else assert.ok(existsSync('CLOUDFLARE-SPLIT-ADMIN-RU.md'),'Separate admin contract missing')
assert.ok(existsSync('apps/web/src/telegram-admissions.css'))
assert.ok(text('apps/web/index.html').includes('name="referrer" content="no-referrer"'))
assert.ok(!text('.env.example').includes('123456:'))
console.log('OK: Telegram contact ownership, one-use login, session ownership, recommendation validation, student application, admin list and privacy safeguards.')
