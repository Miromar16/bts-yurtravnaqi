// Run from bst-navigator-admin. No changes without the interactive confirmation.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve, join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { randomBytes } from 'node:crypto'

const database = 'bts'
const uuid = '843aba26-af43-40bd-a3c9-7584a8663dc7'
const config = resolve('wrangler.jsonc')
const cli = resolve('node_modules/wrangler/bin/wrangler.js')
function check(condition, message) {
  if (!condition) throw new Error(message)
}
function d1(action, ...args) {
  const json = args.includes('--json')
  const run = spawnSync(process.execPath, [cli, 'd1', action, database, '--config', config, ...args], {
    encoding: 'utf8', stdio: ['inherit', json ? 'pipe' : 'inherit', 'inherit'],
    maxBuffer: 16 * 1024 * 1024
  })
  if (run.error) throw run.error
  check(run.status === 0, 'Ошибка Wrangler. Проверьте доступ к Cloudflare и конфигурацию.')
  if (json) return JSON.parse(run.stdout)
}
function verifyDatabase() {
  const info = d1('info', '--json')
  check(info.uuid === uuid && info.name === database, 'Имя или UUID базы не совпадает с bts. Остановлено.')
}

// Match the account retention rule used by the deployed /api/auth/me endpoint.
const eligible = `u.role = 'student' COLLATE BINARY
  AND NOT EXISTS (SELECT 1 FROM AdminAuditLog a WHERE a.actorId = u.id)
  AND NOT EXISTS (SELECT 1 FROM AuthSession s WHERE s.userId = u.id AND s.role <> 'student')`
const users = `SELECT u.id FROM "User" u WHERE ${eligible}`
const telegram = `SELECT u.telegramId FROM "User" u WHERE ${eligible} AND u.telegramId IS NOT NULL AND u.telegramId <> ''`
const sessions = `SELECT id FROM TestSession WHERE userId IN (${users})`
const measures = {
  students: `SELECT count(*) FROM "User" u WHERE ${eligible}`,
  retained: `SELECT count(*) FROM "User" u WHERE u.role='student' AND NOT (${eligible})`,
  staff: `SELECT count(*) FROM "User" WHERE role <> 'student'`,
  tests: `SELECT count(*) FROM TestSession WHERE userId IN (${users})`,
  applications: `SELECT count(*) FROM AdmissionApplication WHERE userId IN (${users})`,
  ratings: `SELECT count(*) FROM TestFeedback WHERE sessionId IN (${sessions})`,
  visitors: `SELECT count(*) FROM TelegramBotVisitor WHERE telegramId IN (${telegram})`,
  mismatched: `SELECT count(*) FROM AdmissionApplication a WHERE a.sessionId IN (${sessions}) AND a.userId NOT IN (${users})`,
  audit: 'SELECT count(*) FROM AdminAuditLog',
  questions: 'SELECT count(*) FROM Question',
  programs: 'SELECT count(*) FROM EducationProgram'
}
function preview() {
  const sql = 'SELECT ' + Object.entries(measures).map(([name,q]) => '('+q+') AS '+name).join(', ')
  const result = d1('execute', '--remote', '--command', sql, '--json')
  const row = result?.[0]?.results?.[0]
  for (const k of Object.keys(measures)) check(Number.isSafeInteger(row?.[k]) && row[k]>=0, 'Не удалось проверить статистику D1.')
  return row
}
function cleanup(before) {
  const tag = randomBytes(6).toString('hex')
  const guard = 'bst_check_' + tag
  const target = 'bst_students_' + tag
  const ids = 'SELECT id FROM ' + target
  const tg = 'SELECT telegramId FROM ' + target + " WHERE telegramId IS NOT NULL AND telegramId <> ''"
  const assertSql = condition => `INSERT INTO ${guard} (ok) SELECT CASE WHEN ${condition} THEN 1 ELSE 0 END;`
  const confirmCounts = keys => assertSql(keys.map(k => '('+measures[k]+') = '+before[k]).join(' AND '))
  // One D1 file import. A failed constraint aborts the import.
  return `CREATE TABLE ${guard} (ok INTEGER NOT NULL CHECK(ok=1));
${confirmCounts(Object.keys(measures))}
CREATE TABLE ${target} (id TEXT PRIMARY KEY NOT NULL, telegramId TEXT);
INSERT INTO ${target} SELECT u.id, u.telegramId FROM "User" u WHERE ${eligible};
${assertSql('(SELECT count(*) FROM '+target+') = '+before.students)}
DELETE FROM TelegramBotActivity WHERE telegramId IN (${tg});
DELETE FROM TelegramFunnelEvent WHERE telegramId IN (${tg});
DELETE FROM TelegramBotPreference WHERE telegramId IN (${tg});
DELETE FROM TelegramBotVisitor WHERE telegramId IN (${tg});
DELETE FROM TelegramOtpChallenge WHERE userId IN (${ids});
DELETE FROM LearningTask WHERE pathId IN (SELECT id FROM LearningPath WHERE userId IN (${ids}));
DELETE FROM LearningPath WHERE userId IN (${ids});
DELETE FROM ConsultationRequest WHERE userId IN (${ids});
DELETE FROM TestSession WHERE userId IN (${ids});
DELETE FROM "User" WHERE role='student' COLLATE BINARY AND id IN (${ids});
${assertSql('NOT EXISTS (SELECT 1 FROM "User" WHERE id IN ('+ids+'))')}
${confirmCounts(['staff','retained','audit','questions','programs'])}
DROP TABLE ${target};
DROP TABLE ${guard};
`
}
async function main() {
  check(existsSync(config) && existsSync(cli), 'Запустите из папки bst-navigator-admin с установленным Wrangler и wrangler.jsonc.')
  verifyDatabase()
  const b = preview()
  console.log('Удалённая база bts (' + uuid + ')')
  console.log('К удалению: учеников — %d, тестов — %d, заявок — %d, оценок — %d, профилей бота — %d.', b.students,b.tests,b.applications,b.ratings,b.visitors)
  console.log('Останутся: другие роли — %d, защищённые ученики — %d, записи аудита — %d, вопросы — %d, программы — %d.', b.staff,b.retained,b.audit,b.questions,b.programs)
  check(b.mismatched === 0, 'Есть заявки других пользователей на тесты учеников. Удаление остановлено.')
  if (!b.students) return console.log('Удалять нечего.')
  console.log('Будут удалены также связанные ответы, рекомендации, профили, сессии входа, консультации, избранное, учебные планы и история бота этих учеников.')
  check(process.stdin.isTTY, 'Подтвердите запуск в интерактивном терминале.')
  const rl = createInterface({input:process.stdin,output:process.stdout})
  const phrase = 'DELETE bts ' + b.students
  let answer
  try { answer = await rl.question('Для удаления введите '+phrase+' и нажмите Enter. Пустой ввод отменяет операцию.\n> ') }
  finally { rl.close() }
  if (answer !== phrase) return console.log('Отменено. База не изменена.')
  verifyDatabase()
  const dir = mkdtempSync(join(homedir(),'BST-backup-'))
  const backup = join(dir,'bts-before.sql')
  console.log('Резервная копия содержит личные данные. Храните её в закрытом месте:',backup)
  d1('export','--remote','--output',backup)
  const dump = readFileSync(backup,'utf8')
  check(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?["`\[]?User["`\]]?\s*\(/i.test(dump) &&
        /INSERT INTO\s+["`\[]?User["`\]]?[\s(]/i.test(dump) && dump.includes('TestSession'),
        'Экспорт не содержит ожидаемых данных. Удаление отменено.')
  const path = join(dir,'once.sql')
  writeFileSync(path,cleanup(b),{flag:'wx',mode:0o600})
  try {
    verifyDatabase()
    console.log('Запускаю очистку. Если соединение прервётся, сначала перепроверьте число записей.')
    d1('execute','--remote','--file',path,'--yes')
  } finally { unlinkSync(path) }
  const after = preview()
  console.log('После операции: обычных учеников — %d, защищённых учеников — %d, других ролей — %d.',after.students,after.retained,after.staff)
  if(after.students) console.log('Остались пользователи. Проверьте новые регистрации перед повторным запуском.')
}
main().catch(e=>{ console.error(e.message); process.exitCode=1 })
