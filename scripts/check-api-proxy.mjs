// Start isolated local services, check real HTTP proxying, then stop our processes.
import { spawn } from 'node:child_process'
import { setTimeout } from 'node:timers/promises'
import { resolve } from 'node:path'
const root = resolve(import.meta.dirname, '..')
const children = []
function start(args, cwd, env = {}) {
  const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
  children.push(child)
  // Never relay server diagnostics that could include database connection details.
  child.stdout.resume()
  child.stderr.resume()
  return child
}
async function waitFor(url, child) {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error('Service exited before becoming ready: ' + child.exitCode)
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) })
      if (response.ok) return response
    } catch { /* Wait for service startup. */ }
    await setTimeout(200)
  }
  throw new Error('Service did not respond: ' + url)
}
try {
  const api = start(['--import', 'tsx', 'src/index.ts'], resolve(root, 'apps/api'), { PORT: '3194', BST_API_BIND_HOST: '127.0.0.1' })
  const health = await (await waitFor('http://127.0.0.1:3194/api/health', api)).json()
  if (health.ok !== true) throw new Error('API health check failed')
  const web = start([resolve(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '3195', '--strictPort'], resolve(root, 'apps/web'), { API_PROXY_TARGET: 'http://127.0.0.1:3194' })
  await waitFor('http://127.0.0.1:3195/', web)
  const proxy = await (await waitFor('http://127.0.0.1:3195/api/health', web)).json()
  if (proxy.ok !== true) throw new Error('Vite proxy did not return API health')
  console.log('PASS: API :3194, web :3195, Vite /api proxy returned HTTP 200.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  for (const child of children.reverse()) child.kill()
}
