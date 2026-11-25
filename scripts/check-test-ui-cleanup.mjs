import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const test=readFileSync(new URL('../apps/web/src/views/Test.vue',import.meta.url),'utf8')
const results=readFileSync(new URL('../apps/web/src/views/Results.vue',import.meta.url),'utf8')
assert.match(test,/mode=ref\('day'\)/,'Default mode is day')
assert.doesNotMatch(test,/<option value="any">/,'Any study mode is no longer offered')
assert.match(test,/<option value="day">/,'Day study remains')
assert.match(test,/<option value="dual">/,'Dual study remains')
assert.match(test,/<option value="">\{\{shortText\('Любой город'/,'Any city option is unaffected')
assert.doesNotMatch(results,/addCompare|GitCompareArrows|Сравнить|Taqqoslash/,'Compare action and text removed from recommendations')
assert.match(results,/Сохранить/,'Save action remains')
assert.match(results,/Подать заявку/,'Application action remains')
assert.match(results,/Изучите направления и выберите подходящее/,'Next-step copy matches available actions')
console.log('PASS: test study-mode options, default, recommendations actions and labels')
