// Read-only compatibility check; retain existing icons when geometry changes.
import { readdirSync, readFileSync } from 'node:fs'
import { renderToString } from '@vue/server-renderer'
import { h } from 'vue'
import * as current from 'lucide-vue-next'
import * as replacement from '@lucide/vue'

const names = new Set()
for (const folder of ['views', 'components']) {
  const directory = new URL(`../apps/web/src/${folder}/`, import.meta.url)
  for (const file of readdirSync(directory).filter(file => file.endsWith('.vue'))) {
    const source = readFileSync(new URL(file, directory), 'utf8')
    for (const match of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*'lucide-vue-next'/g)) {
      for (const name of match[1].split(',')) names.add(name.trim())
    }
  }
}
const missing = [...names].filter(name => !replacement[name])
const changed = []
const normalize = svg => svg.replace(/class="[^"]*"/g, '').replace(/aria-hidden="true"/g, '').replace(/\s+>/g, '>')
for (const name of names) {
  if (missing.includes(name)) continue
  if (normalize(await renderToString(h(current[name]))) !== normalize(await renderToString(h(replacement[name])))) changed.push(name)
}
console.log(JSON.stringify({ checked: names.size, missing, changedSvg: changed }, null, 2))
if (missing.length) process.exitCode = 1
