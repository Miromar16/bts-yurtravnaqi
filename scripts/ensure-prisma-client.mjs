import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const root = resolve(import.meta.dirname, '..')
const require = createRequire(new URL('../apps/api/package.json', import.meta.url))
const schema = resolve(root, 'apps/api/prisma/schema.prisma')
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const generated = resolve(require.resolve('@prisma/client/package.json'), '../../../.prisma/client/schema.prisma')
const stamp = resolve(generated, '../bst-api-schema.json')
let ready = false
try {
  const { Prisma, PrismaClient } = require('@prisma/client')
  const previous = JSON.parse(readFileSync(stamp, 'utf8'))
  ready = existsSync(generated) && previous.sourceHash === hash(schema) && previous.generatedHash === hash(generated)
    && !!Prisma.dmmf && typeof PrismaClient === 'function'
    && Prisma.prismaVersion.client === require('prisma/package.json').version
} catch { /* Missing or incomplete client: generate it explicitly. */ }
if (ready) {
  console.log('Prisma Client matches the API schema.')
} else {
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), 'generate', '--schema', schema], {
    cwd: resolve(root, 'apps/api'), stdio: 'inherit',
  })
  if (result.error) console.error(result.error.message)
  if (result.status === 0) writeFileSync(stamp, JSON.stringify({ sourceHash: hash(schema), generatedHash: hash(generated) }))
  process.exitCode = result.status ?? 1
}
