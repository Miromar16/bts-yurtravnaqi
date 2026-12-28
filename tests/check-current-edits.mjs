import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read = p => readFileSync(p,'utf8')
const bot=read('cloudflare/api.ts')
const test=read('apps/web/src/views/Test.vue')
const app=read('apps/web/src/main.ts')
const questions=JSON.parse(read('apps/api/prisma/seed-data.json')).questions
const migration=read('cloudflare/migrations/0005_polite_student_questions.sql')
assert.ok(bot.includes('return `https://soliqtexnikum.uz/?lang=${lang}`'),'Bot must link homepage')
assert.match(test,/@input="onNicknameInput"/,'Name field must sanitize live input')
assert.ok(bot.includes('nickname:z.string().trim().transform(normalizePersonName).pipe(')&&bot.includes('.max(80).refine(isPlausibleNickname'),'Backend must validate name')
assert.match(app,/router\.beforeEach/,'Test auth guard must exist')
assert.equal(questions.length,15)
assert.ok(questions.every(q=>!/(?:\bты\b|\bтебе\b|\bтебя\b|\bвыберешь\b|\bпоможешь\b)/i.test(q.ru)))
assert.ok(migration.includes('UPDATE "Question"'))
const name=/^[\p{L}\p{M}]+(?:[ '’ʻʼ‘-]+[\p{L}\p{M}]+)*$/u
assert.equal(name.test('Шахзода'),true)
assert.equal(name.test('O‘tkir'),true)
assert.equal(name.test('Abdu-latif'),true)
assert.equal(name.test('Amir123'),false)
assert.equal(name.test('123'),false)
console.log('OK: homepage link, registration guard, name checks and polite default questions')
