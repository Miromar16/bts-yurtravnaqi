import {compactCode} from './source-contract.mjs'
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
const read = (p) => readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const path of ['apps/api/src/routes/telegram.ts','cloudflare/api.ts']){
 const code=read(path);
 for(const needle of ['beginTelegramOtp','verifyTelegramOtp','telegramOtpHash','otp/verify','expiresAt:new Date(now.getTime()+300_000)','attempts:{lt:5}','phoneVerifiedAt:null','phoneVerifiedAt:now'])assert.ok(compactCode(code).includes(compactCode(needle)),path+' missing '+needle);
 const result=ts.transpileModule(code,{fileName:path,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
 assert.equal(result.diagnostics?.length||0,0,`${path} syntax errors`);
}
for(const path of ['apps/api/prisma/schema.prisma','cloudflare/prisma/schema.prisma']){
 const s=read(path);assert.ok(s.includes('model TelegramOtpChallenge'));assert.ok(s.includes('codeHash String'));
}
const bot=read('telegram-python-bot/bot.py');
for(const needle of ['ContactState.waiting_for_otp','otp/verify','contact.user_id != message.from_user.id'])assert.ok(bot.includes(needle));
const migration=read('cloudflare/migrations/0002_telegram_otp.sql');assert.ok(migration.includes('CREATE TABLE IF NOT EXISTS "TelegramOtpChallenge"'));
assert.ok(read('cloudflare/api.ts').includes("String(message.contact.user_id||'')!==id"));
assert.ok(read('cloudflare/api.ts').includes('bst_login='));
console.log('BST Telegram OTP: local + Cloudflare contracts and TypeScript syntax passed');
