import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const api=readFileSync('cloudflare/api.ts','utf8')
const sql=readFileSync('cloudflare/migrations/0007_telegram_activity.sql','utf8')
for(const key of ['TelegramBotActivity','TelegramBotVisitor','/api/cf-admin/telegram-users','/api/cf-admin/telegram-activity','/api/telegram/support-link','support_link_opened','recordTelegramActivity','requireTelegramDetailsAccess']){
 assert.ok(api.includes(key),`Missing Telegram implementation: ${key}`)
}
assert.ok(api.includes("res.redirect(302,'https://t.me/SOKXIBOV')"),'Missing fixed support redirect')
assert.ok(api.includes("identity?.role==='director'"),'Missing personal-data role restriction')
assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS TelegramBotVisitor')&&sql.includes('CREATE TABLE IF NOT EXISTS TelegramBotActivity'))
assert.ok(!sql.includes('DROP TABLE')&&!sql.includes('DELETE FROM'))
console.log('OK: detailed Telegram logging endpoints, migrations, signed support redirect and access check')
