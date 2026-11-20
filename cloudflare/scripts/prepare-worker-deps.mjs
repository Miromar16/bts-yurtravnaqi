// Work around Workers' esbuild resolution of iconv-lite's browser-only stream stubs.
// See: https://github.com/cloudflare/workers-sdk/issues/9309
// The change is limited to *installed* node_modules; never mutate package-lock.json.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const repo = resolve(process.argv[2] ?? process.cwd());
const ignoredMappings = new Set(['stream', './lib/streams', './lib/extend-node']);
let found = 0;
let patched = 0;
const visited = new Set();

function patchPackage(folder) {
  const path = join(folder, 'package.json');
  if (!existsSync(path)) return;
  const info = JSON.parse(readFileSync(path, 'utf8'));
  if (info.name !== 'iconv-lite') return;
  found++;
  if (!info.browser || typeof info.browser !== 'object' || Array.isArray(info.browser)) return;
  let changed = false;
  for (const key of ignoredMappings) {
    if (info.browser[key] === false) {
      delete info.browser[key];
      changed = true;
    }
  }
  if (!changed) return;
  if (Object.keys(info.browser).length === 0) delete info.browser;
  writeFileSync(path, `${JSON.stringify(info, null, 2)}\n`, 'utf8');
  patched++;
}

function scanNodeModules(folder) {
  if (!existsSync(folder) || visited.has(folder)) return;
  visited.add(folder);
  for (const item of readdirSync(folder, { withFileTypes: true })) {
    if (!item.isDirectory()) continue; // Do not recurse into workspace symlinks.
    if (item.name.startsWith('@')) {
      for (const scoped of readdirSync(join(folder, item.name), { withFileTypes: true })) {
        if (scoped.isDirectory()) scanPackage(join(folder, item.name, scoped.name));
      }
    } else scanPackage(join(folder, item.name));
  }
}
function scanPackage(folder) {
  if (folder.endsWith('/iconv-lite') || folder.endsWith('\\iconv-lite')) patchPackage(folder);
  scanNodeModules(join(folder, 'node_modules'));
}

scanNodeModules(join(repo, 'node_modules'));
scanNodeModules(join(repo, 'apps', 'api', 'node_modules'));
scanNodeModules(join(repo, 'apps', 'web', 'node_modules'));
console.log(`[Cloudflare] iconv-lite packages found: ${found}, browser stream shims disabled: ${patched}`);
if (found === 0) console.warn('[Cloudflare] iconv-lite not found; verify npm ci installed all dependencies.');
