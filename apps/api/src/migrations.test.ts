import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'

it('upgrades legacy users without losing profiles or references', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec('PRAGMA foreign_keys=ON')
    const migrations = resolve('prisma/migrations')
    const folders = readdirSync(migrations).filter(name => /^\d/.test(name)).sort()
    db.exec(readFileSync(resolve(migrations, folders[0], 'migration.sql'), 'utf8'))
    db.prepare('INSERT INTO User (id,email,passwordHash,role) VALUES (?,?,?,?)').run('legacy-user', 'legacy@example.test', 'existing-password-hash', 'admin')
    db.prepare('INSERT INTO StudentProfile (id,userId,nickname) VALUES (?,?,?)').run('legacy-profile', 'legacy-user', 'Existing student')
    for (const folder of folders.slice(1)) db.exec(readFileSync(resolve(migrations, folder, 'migration.sql'), 'utf8'))
    expect(db.prepare('SELECT id,email,passwordHash,role,phone FROM User').get()).toMatchObject({ id: 'legacy-user', email: 'legacy@example.test', passwordHash: 'existing-password-hash', role: 'admin', phone: null })
    expect(db.prepare('SELECT userId,nickname FROM StudentProfile').get()).toMatchObject({ userId: 'legacy-user', nickname: 'Existing student' })
    expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([])
  } finally { db.close() }
})
