import { existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import assert from 'node:assert/strict'

// Remove decorative overlines only, not functional labels, navigation or heading tags.
const classes = new Set([
  'bst-section-meta', 'bst-kicker', 'bst-op-eyebrow', 'bst-showcase-eyebrow',
  'bst-showcase-poster-kicker', 'campus-hero-eyebrow', 'bst-portal-kicker',
  'bst-portal-footer', 'eyebrow', 'card-kicker', 'hero-intro-tag'
])
const root = process.cwd()
const src = resolve(root, 'apps/web/src')
assert(existsSync(join(src, 'views/Home.vue')), 'Run from bst-navigator project root')
const apply = process.argv.includes('--apply')
function* walk(dir) {
  for (const entry of readdirSync(dir, {withFileTypes:true})) {
    const p = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(p)
    else if (entry.isFile() && p.endsWith('.vue')) yield p
  }
}
// Quotes in attributes may contain >. Vue interpolation is skipped so that a
// string in an expression is not mistaken for a markup element.
const tokens = /<!--[\s\S]*?-->|\{\{[\s\S]*?\}\}|<\/?(?:div|span)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi
function strip(template) {
  const matches = Array.from(template.matchAll(tokens))
  const ranges=[]
  for(let i=0;i<matches.length;i++) {
    const m=matches[i], tag=m[0]
    const open=tag.match(/^<(div|span)\b/i)
    if(!open) continue
    const attr=tag.match(/\sclass\s*=\s*(["'])(.*?)\1/s)
    if(!attr || !attr[2].split(/\s+/).some(c=>classes.has(c))) continue
    const name=open[1].toLowerCase()
    let end=m.index+tag.length
    if(!/\/\s*>$/.test(tag)) {
      let depth=1, found=false
      for(let j=i+1;j<matches.length;j++) {
        const other=matches[j], t=other[0]
        if(new RegExp('^</'+name+'\\s*>$','i').test(t)) depth--
        else if(new RegExp('^<'+name+'\\b','i').test(t) && !/\/\s*>$/.test(t)) depth++
        if(depth===0) {end=other.index+t.length; i=j;found=true;break}
      }
      assert(found,`Unclosed decorative ${name}; aborting without writing`)
    }
    const removed=template.slice(m.index,end)
    // Guard against a future revision assigning a decorative class to real UI.
    assert(!/<(?:h[1-6]|button|input|select|textarea|a|RouterLink|form|section)\b/i.test(removed),`Interactive or semantic content inside decorative heading; aborting without writing: ${tag}`)
    ranges.push([m.index,end])
  }
  for(const [start,end] of ranges.reverse()) template=template.slice(0,start)+template.slice(end)
  return {template,count:ranges.length}
}
const changes=[]
for(const file of walk(src)) {
  const before=readFileSync(file,'utf8')
  const start=before.search(/<template(?:\s[^>]*)?>/)
  const end=before.lastIndexOf('</template>')
  if(start<0||end<start) continue
  const {template,count}=strip(before.slice(start,end))
  if(count) changes.push({file,count,after:before.slice(0,start)+template+before.slice(end)})
}
console.log(apply?'APPLY — remove decorative headings':'PREVIEW — no files changed (use --apply)')
for(const c of changes) {if(apply) writeFileSync(c.file,c.after,'utf8');console.log(`  ${relative(root,c.file)}: ${c.count}`)}
console.log(`${changes.reduce((n,c)=>n+c.count,0)} decorative elements in ${changes.length} files. No changes to API, data or navigation.`)
