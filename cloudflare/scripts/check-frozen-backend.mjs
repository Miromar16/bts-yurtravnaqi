// Temporary frontend-only deployment guard. Do not recapture when backend code changes.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const manifest = resolve(root,'cloudflare/frozen-production/source-manifest.json');
const excluded = new Set(['cloudflare/wrangler.frontend.jsonc','cloudflare/scripts/check-frozen-backend.mjs']);
const scopes = ['cloudflare','apps/api','shared','package.json','package-lock.json'];
const files = execFileSync('git',['ls-files','-z','--',...scopes],{cwd:root}).toString('utf8').split('\0').filter(Boolean).filter(p=>!excluded.has(p)&&!p.startsWith('cloudflare/frozen-production/')).sort();
const sha = (b)=>createHash('sha256').update(b).digest('hex');
const source = Object.fromEntries(files.map(p=>{const b=readFileSync(resolve(root,p)); return [p,sha(b.includes(0)?b:Buffer.from(b.toString('utf8').replace(/\r\n/g,'\n')))];}));
const wasm='1558d9d5bffefa1cc58c2150a49c3e263d31f928-query_compiler_fast_bg.wasm';
const expected={'worker.js':'7b88f38496344ff1f862db3e4b5d276b2a16fc83e550f36b2c9df31a97aac66b',[wasm]:'99b53db1575f67e5f9e8d33070b27918536b88e55e6232617dfc992c640bfbdf'};
for (const [p,h] of Object.entries(expected)) if(sha(readFileSync(resolve(root,'cloudflare/frozen-production',p)))!==h) throw Error('Production module changed: '+p);
if(process.argv.includes('--capture')) {
  // Capture once in the current local checkout, before committing the patch.
  writeFileSync(manifest,JSON.stringify(source,null,2)+'\n',{flag:'wx'});
  console.log('Frozen backend baseline saved.');
} else {
  const old=JSON.parse(readFileSync(manifest,'utf8'));
  const changed=[...new Set([...Object.keys(old),...Object.keys(source)])].filter(p=>old[p]!==source[p]);
  if(changed.length) { console.error('Backend/dependency changes blocked in frontend-only deployment:\n'+changed.join('\n')); process.exit(1); }
  console.log('Frozen production modules and source baseline verified.');
}
