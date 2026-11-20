// Offline regression check; does not require npm modules or a running DB.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const schema=file('apps/api/prisma/schema.prisma')
const api=['app.ts','routes/telegram.ts','routes/auth.ts','routes/admissions.ts','routes/admin.ts'].map(p=>file('apps/api/src/'+p)).join('\n')
const scripts=JSON.parse(file('apps/api/package.json')).scripts
const rootScripts=JSON.parse(file('package.json')).scripts
const checker=file('scripts/verify-prisma-client.mjs')
for(const name of ['TelegramApplicationNotice','AdmissionApplication','TelegramLoginTicket']){
 assert.match(schema,new RegExp('model '+name+' \\{'))
 assert.match(checker,new RegExp(name))
}
assert.match(api,/prisma\.telegramApplicationNotice\.updateMany/)
assert.match(api,/tx\.telegramApplicationNotice\.create/)
assert.match(scripts['db:sync'],/prisma migrate deploy && prisma generate && node ..\/..\/scripts\/verify-prisma-client\.mjs/)
assert.match(scripts['db:upgrade'],/prisma migrate deploy && prisma generate && node ..\/..\/scripts\/verify-prisma-client\.mjs/)
assert.match(rootScripts['dev:local'],/npm run db:sync -w @bst\/api/)
console.log('PASS: Telegram notification schema, API, client generation and local startup are in sync.')
