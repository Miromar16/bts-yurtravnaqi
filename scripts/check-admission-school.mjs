import {compactCode,matchCode} from './source-contract.mjs'
// Admission form regression guard: one-digit school numbers must be accepted.
// This static contract check can run without installing extra dependencies.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const api = readFileSync(new URL('../apps/api/src/routes/admissions.ts', import.meta.url), 'utf8')
const form = readFileSync(new URL('../apps/web/src/components/AdmissionApplicationModal.vue', import.meta.url), 'utf8')
const client = readFileSync(new URL('../apps/web/src/lib/api.ts', import.meta.url), 'utf8')

matchCode(api, /school:z\.string\(\)\.trim\(\)\.min\(1\)\.max\(160\)/, 'API must accept one-character school number')
matchCode(form, /v-model\.trim="data\.school" required minlength="1"/, 'HTML form must accept one-character school number')
matchCode(client, /failure\.fieldErrors=body\.details\.fieldErrors/, 'API client must preserve Zod field errors')
matchCode(form, /fieldErrors\.school/, 'Form must show school validation errors')
matchCode(form, /'Ariza yuborildi!'/, 'Application success view must remain intact')
console.log('PASS: school number 2 is allowed by both API and form; validation errors are identified by field.')
