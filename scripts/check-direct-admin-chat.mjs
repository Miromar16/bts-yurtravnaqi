import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const cf = readFileSync(new URL('../cloudflare/api.ts', import.meta.url), 'utf8');
const msg = readFileSync(new URL('../cloudflare/telegram-menu.ts', import.meta.url), 'utf8');
const py = readFileSync(new URL('../telegram-python-bot/bot.py', import.meta.url), 'utf8');
const direct = 'tg://resolve?domain=SOKXIBOV';
// A signed analytics link is optional. Both paths must resolve to the same fixed account.
assert.ok(cf.includes("{text:keys[6],url:bstTgLink('support',id,lang)}"))
assert.ok(cf.includes("text:telegramMenu[lang][6],url:bstTgLink('support',id,lang)"))
assert.ok(cf.includes("if(workerEnv.BST_TELEGRAM_ANALYTICS!=='true')return kind==='site'?telegramTestLink(lang):'https://t.me/SOKXIBOV'"))
assert.ok(cf.includes("res.redirect(302,'https://t.me/SOKXIBOV')"))
assert.ok(!msg.includes('<b>@SOKXIBOV</b>'), 'No visible username in admin message');
assert.ok(py.includes(direct), 'Legacy Python fallback also uses deep link');
console.log('OK: main menu opens admin chat directly; fixed support destination verified');
