// Frontend-only releases. The original production manifest stays immutable.
// V2 is a separate, tested client/source combination. Never auto-capture HEAD.
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const frozen = 'cloudflare/frozen-production/'
const generated = 'cloudflare/generated/'
const config = 'cloudflare/wrangler.frontend.jsonc'
const guard = 'cloudflare/scripts/check-frozen-backend.mjs'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const read = path => {
  const file = resolve(root, path)
  if (!lstatSync(file).isFile()) throw Error('Expected regular file: ' + path)
  return readFileSync(file)
}
function sourceHash(path) {
  const data = read(path)
  return sha(data.includes(0) ? data : data.toString('utf8').replace(/\r\n/g, '\n'))
}
const digest = map => sha(JSON.stringify(Object.fromEntries(Object.keys(map).sort().map(k => [k, map[k]]))))
const modules = {
  'worker.js': '7b88f38496344ff1f862db3e4b5d276b2a16fc83e550f36b2c9df31a97aac66b',
  '1558d9d5bffefa1cc58c2150a49c3e263d31f928-query_compiler_fast_bg.wasm': '99b53db1575f67e5f9e8d33070b27918536b88e55e6232617dfc992c640bfbdf'
}
for (const [name, hash] of Object.entries(modules)) {
  if (sha(read(frozen + name)) !== hash) throw Error('Production module changed: ' + name)
}
// Wrangler discovers additional WASM modules in this directory.
for (const name of readdirSync(resolve(root, frozen))) {
  if (!Object.hasOwn(modules, name) && !['source-manifest.json', '.gitattributes'].includes(name))
    throw Error('Unexpected production file: ' + name)
}
if (sourceHash(config) !== '1e573c5428272dd6a3686dd16e1bdb3806c26e53d44a7bc7cd215671114217c7')
  throw Error('Frontend deployment configuration changed')
const original = JSON.parse(read(frozen + 'source-manifest.json').toString('utf8'))
if (digest(original) !== '4e6775450d0d4e59c7af4bd46379f491d3c274be1604904a9f99376e5487c8b9')
  throw Error('Original source manifest changed')

const scopes = ['cloudflare', 'apps/api', 'shared', 'package.json', 'package-lock.json']
function list(path) {
  if (!lstatSync(resolve(root, path)).isDirectory()) return [path]
  return readdirSync(resolve(root, path)).flatMap(name => list(path + '/' + name))
}
// A clean distribution ZIP has no Git index. Ignore only local build/runtime output.
function archiveFiles(path) {
  if (['cloudflare/dist', 'cloudflare/.wrangler', 'apps/api/dist', 'apps/api/generated',
       'apps/api/node_modules', 'cloudflare/node_modules', 'apps/api/.env', 'cloudflare/.dev.vars'].includes(path)
      || /^apps\/api\/prisma\/[^/]+\.db(?:-wal|-shm|-journal|\..*\.bak)?$/.test(path)) return []
  if (!lstatSync(resolve(root, path)).isDirectory()) return [path]
  return readdirSync(resolve(root, path)).flatMap(name => archiveFiles(path + '/' + name))
}
const files = existsSync(resolve(root, '.git'))
  ? execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...scopes],
      {cwd: root, encoding: 'utf8'}).split('\0').filter(Boolean)
  : scopes.flatMap(archiveFiles)
const inputs = files.filter(p => p !== guard && p !== config && !p.startsWith(frozen))
const current = Object.fromEntries(inputs.map(p => [p, sourceHash(p)]))
const changed = [...new Set([...Object.keys(original), ...inputs])].filter(p => original[p] !== current[p])
if (!changed.length) {
  console.log('Original frozen Worker and source baseline verified.')
} else {
  // V2 ZIP, including both dependency manifests and the exact frontend config.
  // Generated Prisma files may be absent, checked in (original), or rebuilt by cf:build.
  const source = Object.fromEntries(Object.entries(current).filter(([p]) => !p.startsWith(generated)))
  source[config] = sourceHash(config)
  source['apps/web/package.json'] = sourceHash('apps/web/package.json')
  const client = existsSync(resolve(root, generated)) ? list('cloudflare/generated') : []
  const clientHash = digest(Object.fromEntries(client.map(p => [p, sourceHash(p)])))
  const knownClient = !client.length || [
    'cbcce84f08daa7b186a58ec132548d415b474287ffb00a261a8e9e2367051b21',
    'fa643bf360cb9ba5e1845d286729cc02320d962f2b10315708aaf4f918fce18c'
  ].includes(clientHash)
  if (!knownClient || digest(source) !== '5be8dd92658af4ccddd34044c8a4659d3e1944df43b3cb463161f16855317289') {
    console.error('Unknown frontend-only release. Differences from original sources:\n' + changed.sort().join('\n'))
    process.exit(1)
  }
  console.log('Verified V2 inputs and original production modules. Frontend only: deploy with cloudflare/wrangler.frontend.jsonc.')
}
