import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const records = JSON.parse(await readFile(resolve(root,'scripts/opportunity-logo-sources.json'),'utf8'));
let success = 0;
for (const {url, local, source} of records) {
  try {
    const response = await fetch(url, {signal: AbortSignal.timeout(20000), headers: {'User-Agent':'BST-Navigator asset retrieval/1.0'}});
    if (!response.ok || !/^image\//i.test(response.headers.get('content-type') || '')) throw new Error(`HTTP ${response.status}; not an image`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length || bytes.length > 10_000_000) throw new Error('Unexpected image size');
    const target = resolve(root,'apps/web/public',local.slice(1));
    await mkdir(dirname(target), {recursive:true});
    await writeFile(target,bytes);
    const file = resolve(root,source);
    const text = await readFile(file,'utf8');
    await writeFile(file,text.replaceAll(`'${url}'`,`'${local}'`));
    success++;
    console.log(`OK ${local}`);
  } catch (error) {
    console.warn(`SKIP ${url}: ${error.message}`);
  }
}
console.log(`${success}/${records.length} original images saved. Failed sources remain unchanged.`);
