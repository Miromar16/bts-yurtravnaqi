import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const root='apps/web/'
const home=readFileSync(`${root}src/views/Home.vue`,'utf8')
const carousel=readFileSync(`${root}src/components/AlumniCarousel.vue`,'utf8')
const css=readFileSync(`${root}src/alumni-carousel.css`,'utf8')
const main=readFileSync(`${root}src/main.ts`,'utf8')
assert.ok(home.includes('<AlumniCarousel/>'), 'Home must render carousel')
assert.ok(!home.includes('class="bst-ticker"'), 'Old running text must be removed from Home')
assert.ok(main.includes("import './alumni-carousel.css'"), 'Carousel CSS must be imported')
assert.match(css,/\.site-header\s*\{[^}]*position:\s*sticky/s, 'Header must remain sticky')
assert.match(css,/\.site-header\s*\{[^}]*top:\s*0/s, 'Sticky header must be pinned to top')
assert.match(css,/\.bst-showcase-track\s*\{[^}]*display:\s*flex/s,'Continuous ticker track must be present')
assert.ok(!css.includes('scroll-snap-type: x mandatory'),'Carousel must not use snap-by-snap animation')
assert.match(carousel,/requestAnimationFrame\(animate\)/,'Ticker must animate smoothly per frame')
assert.match(carousel,/v-for="copy in copies"/,'Seamless loop requires duplicated groups')
assert.match(carousel,/cycleWidth=originalGroup\.value\.getBoundingClientRect\(\)\.width \+ gap/, 'Loop distance must be measured')
assert.match(carousel,/v-for="\(person,index\) in alumni"/, 'Carousel pagination must use unique graduates')
assert.match(carousel,/store\.lang/, 'Carousel must support language changes')
assert.match(carousel,/const visualAlumni = alumni\.map/, 'Every individual must appear in one loop group')
assert.match(carousel,/:aria-hidden="copy>1\?true:undefined"/, 'Unique portraits must remain accessible')
const required=[
  'Soxibov Ulugbek','Asadov Husniddin','Xusunov Bekzod','Safarov Sobir',
  'Norpulotov Dilmurodjon','Fayziyev Farrux','Ismoilov Shuhrat Akramovich','Mirzayev Shahzod Shukurullo oʻgʻli'
]
for(const name of required)assert.ok(carousel.includes(`"name": "${name}"`),`Missing graduate: ${name}`)
assert.ok(!carousel.includes('Namozov Sobirjon') && !carousel.includes('Tuymayev Sunatilla'), 'Unverified profiles must be removed')
assert.ok(carousel.includes('2008 / 2013') && carousel.includes('Налоговую академию') && carousel.includes('Банковско-финансовую академию'), 'Fayziyev education facts missing')
assert.ok(!carousel.includes('Sharipov Jaxongir'), 'Sharipov must be removed')
const actualNames=[...carousel.matchAll(/"name": "([^"]+)"/g)].map(x=>x[1])
assert.equal(actualNames.length,178,'Each unique graduate must have one record')
assert.equal(new Set(actualNames).size,178,'No duplicate alumni profiles')
const photos=[...carousel.matchAll(/"photo": "(\/alumni\/[^\"]+)"/g)].map(x=>x[1])
assert.equal(photos.length,178,'Every person must have a portrait')
for(const photo of photos)assert.ok(existsSync(`${root}public${photo.split("?")[0]}`),`Missing local portrait ${photo}`)
assert.ok(existsSync(`${root}public/alumni/alumni-2.svg`), 'Missing portrait fallback')
assert.ok(carousel.includes('matchingProfiles') && carousel.includes('chooseProfile'), 'Large carousel needs a searchable selector')
assert.ok(!/JSHSHIR|паспорт|passport|tug.ilgan sana|manzil/i.test(carousel),'No sensitive personal document fields in public alumni data')
console.log(`Showcase checks passed: ${actualNames.length} distinct profiles, local portraits, 3 languages, sticky header, seamless scroll.`)
