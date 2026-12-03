import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const home=readFileSync('apps/web/src/views/Home.vue','utf8')
const component=readFileSync('apps/web/src/components/AlumniCarousel.vue','utf8')
const styles=readFileSync('apps/web/src/alumni-carousel.css','utf8')
assert.match(home,/<AlumniCarousel\s*\/>/)
assert.match(component,/id="graduates"/)
assert.match(component,/year:\s*'2026'/)
assert.match(component,/name:\s*'Soxibov Ulugbek'/)
for (const role of ['Программист','Dasturchi','Programmer']) assert.ok(component.includes(role))
for(const phrase of ['Наши выпускники','Bitiruvchilarimiz','Our graduates'])assert.ok(component.includes(phrase),`Missing locale: ${phrase}`)
for(const className of ['bst-showcase-poster','bst-showcase-portrait','bst-showcase-poster-number','bst-showcase-poster-shade','bst-showcase-poster-logo']){
  assert.ok(component.includes(className),`Missing poster element: ${className}`)
  assert.ok(styles.includes(`.${className}`),`Missing poster CSS: ${className}`)
}
const photo=component.match(/photo:\s*'([^']+)'/)?.[1]
assert.ok(photo?.startsWith('/campus/') && photo.endsWith('.webp'),'Portrait must use an existing static asset route')
assert.ok(existsSync(`apps/web/public${photo}`),'Missing local portrait')
assert.equal((component.match(/<article\b/g)||[]).length,1,'Expected one profile card')
console.log('Alumni 2026: one local portrait, original poster styling and all 3 languages. OK')
