import {readFileSync,existsSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const home=readFileSync('apps/web/src/views/Home.vue','utf8')
const component=readFileSync('apps/web/src/components/AlumniCarousel.vue','utf8')
assert.match(home,/<AlumniCarousel\s*\/>/)
assert.match(component,/id="graduates"/)
for(const phrase of ['Профили выпускников появятся в скором времени.','Bitiruvchilarning profillari tez orada e’lon qilinadi.','Alumni profiles will be available soon.'])assert.ok(component.includes(phrase),`Missing locale: ${phrase}`)
assert.ok(!/\/alumni\/|v-for=|requestAnimationFrame|const alumni\b/.test(component),'No profiles or carousel should remain')
const photos='apps/web/public/alumni'
assert.ok(!existsSync(photos)||readdirSync(photos).length===0,'Remove old public alumni portraits')
console.log('Alumni placeholder: all 3 languages, no profiles or public portraits. OK')
