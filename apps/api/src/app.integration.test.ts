import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { createHash, randomBytes } from 'node:crypto'
import type { Server } from 'node:http'
import type { PrismaClient } from '../generated/client/index.js'
import jwt from 'jsonwebtoken'
import { createApp } from './app'
import { createPrismaClient } from './database'

const require = createRequire(import.meta.url)
const secret = randomBytes(48).toString('hex')
const bridge = randomBytes(48).toString('hex')
let directory: string, prisma: PrismaClient, server: Server, base: string
let student: string, stranger: string, unverified: string, admin: string, consultant: string
let session: string, unfinished: string, program: string
const cookie = (id: string, role = 'student', expiresIn = 600) => `bst_auth=${jwt.sign({ id, role, authVersion: 2 }, secret, { expiresIn })}`
async function request(path: string, method = 'GET', body?: unknown, auth?: string) {
  return fetch(base + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(auth ? { cookie: auth } : {}) }, body: body ? JSON.stringify(body) : undefined })
}
const application = () => ({ sessionId: session, programId: program, fullName: 'Integration Student', birthDate: '2008-03-15', school: 'School 1', schoolStatus: 'studying', consent: true })

beforeAll(async () => {
  const cache = resolve('../../.cache')
  await mkdir(cache, { recursive: true })
  directory = await mkdtemp(join(cache, 'bst-api-test-'))
  const url = 'file:' + join(directory, 'test.db').replaceAll('\\', '/')
  await writeFile(join(directory, 'test.db'), '')
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy', '--schema', resolve('prisma/schema.prisma')], { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' })
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'diff', '--from-config-datasource', '--to-schema', resolve('prisma/schema.prisma'), '--exit-code'], { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' })
  prisma = createPrismaClient(url)
  for (const role of ['student', 'stranger', 'unverified', 'admin', 'consultant']) {
    const user = await prisma.user.create({ data: { phone: '+99890000000' + ['student', 'stranger', 'unverified', 'admin', 'consultant'].indexOf(role), role: ['admin', 'consultant'].includes(role) ? role : 'student', phoneVerifiedAt: role === 'unverified' ? null : new Date(), telegramId: role === 'student' ? '123456789' : null } })
    if (role === 'student') student = user.id
    if (role === 'stranger') stranger = user.id
    if (role === 'unverified') unverified = user.id
    if (role === 'admin') admin = user.id
    if (role === 'consultant') consultant = user.id
  }
  const institution = await prisma.institution.create({ data: { nameRu: 'BST', nameUz: 'Buxoro soliq texnikumi', city: 'Buxoro', type: 'TECHNIKUM', descriptionRu: '', descriptionUz: '' } })
  const specialty = await prisma.specialty.create({ data: { slug: 'digital-data', nameRu: 'Data', nameUz: 'Data', descriptionRu: '', descriptionUz: '', dimensionsJson: '{}' } })
  program = (await prisma.educationProgram.create({ data: { institutionId: institution.id, specialtyId: specialty.id, nameRu: 'Data', nameUz: 'Data', eligibleAfter: 'NINE' } })).id
  const version = await prisma.testVersion.create({ data: { version: 1, isPublished: true } })
  session = (await prisma.testSession.create({ data: { userId: student, testVersionId: version.id, grade: 9, completedAt: new Date() } })).id
  unfinished = (await prisma.testSession.create({ data: { userId: student, testVersionId: version.id, grade: 9 } })).id
  await prisma.recommendation.create({ data: { sessionId: session, programId: program, score: 90, rank: 1, explanationJson: '{}', competencyJson: '{}' } })
  const app = createApp(prisma, { NODE_ENV: 'production', JWT_SECRET: secret, BST_BOT_BRIDGE_SECRET: bridge })
  server = app.listen(0, '127.0.0.1')
  await new Promise<void>(resolve => server.once('listening', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('No HTTP test port')
  base = `http://127.0.0.1:${address.port}`
}, 30000)

afterAll(async () => {
  if (server) await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  if (prisma) await prisma.$disconnect()
  if (directory) await rm(directory, { recursive: true, force: true })
})

describe('Authorization over HTTP', () => {
  it('reads legacy numeric timestamps and preserves their storage format', async () => {
    const timestamp=Date.UTC(2020,0,2)
    await prisma.$executeRaw`INSERT INTO User (id,role,createdAt) VALUES ('legacy-timestamp-user','student',${timestamp})`
    const user=await prisma.user.findUniqueOrThrow({where:{id:'legacy-timestamp-user'}})
    expect(user.createdAt.getTime()).toBe(timestamp)
    const values=await prisma.$queryRaw<Array<{storage:string}>>`SELECT typeof(createdAt) AS storage FROM User WHERE id=${student}`
    expect(values[0].storage).toBe('integer')
  })
  it('reports readiness without exposing database errors', async () => {
    expect((await request('/api/ready')).status).toBe(200)
    const unavailable=vi.spyOn(prisma,'$queryRaw').mockRejectedValueOnce(new Error('private database details'))
    try {
      const response=await request('/api/ready')
      expect(response.status).toBe(503)
      expect(await response.json()).toEqual({ok:false,database:'unavailable'})
      expect((await request('/api/health')).status).toBe(200)
    } finally { unavailable.mockRestore() }
  })
  it('rejects anonymous, malformed and expired authentication', async () => {
    for (const auth of [undefined, 'bst_auth=invalid', cookie(student, 'student', -1)]) {
      expect((await request('/api/profile', 'GET', undefined, auth)).status).toBe(401)
    }
  })
  it('enforces staff and super-admin permissions', async () => {
    expect((await request('/api/admin/dashboard')).status).toBe(401)
    expect((await request('/api/admin/dashboard', 'GET', undefined, cookie(student))).status).toBe(403)
    for (const [id, role] of [[admin, 'admin'], [consultant, 'consultant']]) {
      expect((await request('/api/admin/dashboard', 'GET', undefined, cookie(id, role))).status).toBe(200)
    }
    const institution={nameRu:'Test college',nameUz:'Test college',city:'Buxoro',type:'COLLEGE'}
    expect((await request('/api/admin/institutions','POST',institution,cookie(consultant,'consultant'))).status).toBe(403)
    expect((await request('/api/admin/institutions','POST',institution,cookie(admin,'admin'))).status).toBe(201)
    expect(await prisma.adminAuditLog.count({where:{actorId:admin,action:'institution:create'}})).toBe(1)
    const body = { nameRu: 'Test', nameUz: 'Test', city: 'Buxoro', type: 'COLLEGE' }
    expect((await request('/api/admin/institutions', 'POST', body, cookie(consultant, 'consultant'))).status).toBe(403)
    expect((await request('/api/admin/institutions', 'POST', body, cookie(admin, 'admin'))).status).toBe(201)
  })
  it('hides another student’s sessions', async () => {
    expect((await request('/api/tests/sessions/' + session, 'GET', undefined, cookie(stranger))).status).toBe(404)
    expect((await request('/api/tests/sessions/' + session, 'GET', undefined, cookie(student))).status).toBe(200)
  })
  it('revokes staff access after demotion and rejects deleted identities', async () => {
    const staff=await prisma.user.create({data:{role:'admin'}})
    const auth=cookie(staff.id,'admin')
    expect((await request('/api/admin/dashboard','GET',undefined,auth)).status).toBe(200)
    await prisma.user.update({where:{id:staff.id},data:{role:'student'}})
    expect((await request('/api/admin/dashboard','GET',undefined,auth)).status).toBe(401)
    await prisma.user.delete({where:{id:staff.id}})
    expect((await request('/api/profile','GET',undefined,cookie(staff.id))).status).toBe(401)
  })
})

describe('Admissions over HTTP', () => {
  it('requires verified phone, session ownership, completion and valid consent', async () => {
    expect((await request('/api/admissions', 'POST', application())).status).toBe(401)
    expect((await request('/api/admissions', 'POST', application(), cookie(unverified))).status).toBe(403)
    expect((await request('/api/admissions', 'POST', application(), cookie(stranger))).status).toBe(403)
    expect((await request('/api/admissions', 'POST', { ...application(), sessionId: unfinished }, cookie(student))).status).toBe(403)
    expect((await request('/api/admissions', 'POST', { ...application(), consent: false }, cookie(student))).status).toBe(400)
    expect((await request('/api/admissions', 'POST', { ...application(), birthDate: '2008-02-31' }, cookie(student))).status).toBe(400)
    expect((await request('/api/admissions', 'POST', { ...application(), programId: 'not-recommended-program' }, cookie(student))).status).toBe(400)
  })
  it('submits once, queues one confirmation and protects application details', async () => {
    const results = await Promise.all([request('/api/admissions', 'POST', application(), cookie(student)), request('/api/admissions', 'POST', application(), cookie(student))])
    const first = results.find(response => response.status === 201)!
    const retry = results.find(response => response.status === 200)!
    expect(results.map(response => response.status).sort()).toEqual([200,201])
    expect(first.status).toBe(201)
    const created = await first.json() as { id: string }
    expect(retry.status).toBe(200)
    expect(await retry.json()).toMatchObject({ id: created.id, alreadySubmitted: true })
    expect(await prisma.admissionApplication.count()).toBe(1)
    expect(await prisma.telegramApplicationNotice.count()).toBe(1)
    const other = await request('/api/admissions/by-session/' + session, 'GET', undefined, cookie(stranger))
    expect(await other.json()).toEqual({ application: null })
  })
})

describe('Telegram handoff over HTTP', () => {
  it('verifies a bot OTP once and issues a usable browser handoff', async () => {
    const botPost=(path:string,body:unknown)=>fetch(base+path,{method:'POST',headers:{'content-type':'application/json','x-bst-bot-secret':bridge},body:JSON.stringify(body)})
    const contact=await botPost('/api/telegram/bot/contact',{telegramId:'777777777',phone:'+998900000007'})
    expect(contact.status).toBe(200)
    const {code}=await contact.json() as {code:string}
    const verified=await botPost('/api/telegram/bot/otp/verify',{telegramId:'777777777',code})
    expect(verified.status).toBe(200)
    const {token}=await verified.json() as {token:string}
    expect((await request('/api/telegram/consume','POST',{token})).status).toBe(200)
    expect((await botPost('/api/telegram/bot/otp/verify',{telegramId:'777777777',code})).status).toBe(401)
  })
  it('rejects unauthenticated bot access', async () => {
    expect((await request('/api/telegram/bot/contact', 'POST', { telegramId: '123456789', phone: '+998900000000' })).status).toBe(401)
  })
  it('rejects expired tickets and consumes valid tickets once with a student-scoped cookie', async () => {
    for (const expired of [true, false]) {
      const token = randomBytes(32).toString('base64url')
      await prisma.telegramLoginTicket.create({ data: { tokenHash: createHash('sha256').update(token).digest('hex'), userId: student, expiresAt: new Date(Date.now() + (expired ? -60000 : 60000)) } })
      const result = await request('/api/telegram/consume', 'POST', { token })
      expect(result.status).toBe(expired ? 401 : 200)
      if (!expired) {
        const auth = result.headers.getSetCookie().find(value => value.startsWith('bst_auth='))!
        expect(auth).toContain('HttpOnly')
        expect(auth).toContain('Secure')
        const me = await request('/api/auth/me', 'GET', undefined, auth.split(';')[0])
        expect((await me.json() as { user: unknown }).user).toMatchObject({ id: student, role: 'student' })
        expect((await request('/api/telegram/consume', 'POST', { token })).status).toBe(401)
      }
    }
  })
  it('rejects expired and exhausted OTP challenges', async () => {
    for (const exhausted of [false, true]) {
      const telegramId = exhausted ? '222222222' : '333333333'
      await prisma.telegramOtpChallenge.create({ data: { telegramId, userId: student, codeHash: 'invalid', expiresAt: new Date(Date.now() + (exhausted ? 60000 : -60000)), attempts: exhausted ? 5 : 0 } })
      const result = await fetch(base + '/api/telegram/bot/otp/verify', { method: 'POST', headers: { 'content-type': 'application/json', 'x-bst-bot-secret': bridge }, body: JSON.stringify({ telegramId, code: '123456' }) })
      expect(result.status).toBe(401)
    }
  })
})
