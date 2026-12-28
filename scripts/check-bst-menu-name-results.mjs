import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isPlausibleNickname} from '../shared/person-name.ts'
import {BST_BOT_MENU,BST_BOT_UI} from '../cloudflare/telegram-menu.ts'
for(const name of ['Иван','Azizbek','Иван Иванов','Anzur','Toxirov Anzur','Азизбек Каримов','Azizbek Karimov','Александр Петров','Madina Sobirova','Рустам Урунов']){
 assert.equal(isPlausibleNickname(name),true,'Expected allowed: '+name)
}
for(const name of ['', '   ','оарорававраро','Иван AzhdjiefIsj','Azizbek Qwertyuiop','Маша 123','Иванов Иван Иванович']){
 assert.equal(isPlausibleNickname(name),false,'Expected rejected: '+name)
}
for(const lang of ['ru','uz','en']){
 assert.equal(BST_BOT_MENU[lang].length,8)
 assert.equal(BST_BOT_MENU[lang][0],BST_BOT_UI[lang].test_button)
}
const api=readFileSync(new URL('../cloudflare/api.ts',import.meta.url),'utf8')
assert(api.includes('await processTelegramUpdate(update)') && api.includes('TelegramWebhookReceipt'))
assert(api.includes("res.json({ok:true})\n}))"))
assert(api.includes('nickname:z.string().trim().transform(normalizePersonName).pipe('))
const view=readFileSync(new URL('../apps/web/src/views/Results.vue',import.meta.url),'utf8')
assert(!view.includes('ConsultationModal'))
assert(!view.includes('Консультация'))
console.log('Name, Telegram keyboard, webhook ACK and Results controls: OK')
