// Fast safety gate against publishing the legacy API by mistake.
// This is a deployment guardrail, not a substitute for runtime/security tests.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'..')
const source=resolve(root,process.argv[2]||'cloudflare/api.ts')
const text=await readFile(source,'utf8')
const checks={
 'persistent session registry':text.includes('createSessionSecurity')&&text.includes('prisma.authSession'),
 'browser CSRF protection':text.includes('requestProtection'),
 'persistent D1 rate counters':text.includes('INSERT INTO ApiRateLimit'),
 'atomic test completion':text.includes('AssessmentCompletion'),
 'atomic audit writes':text.includes('auditedD1Write'),
 'no legacy stateless claim':!text.includes('function claim(req:'),
}
const missing=Object.entries(checks).filter(([,ok])=>!ok).map(([name])=>name)
if(missing.length){
 console.error('DEPLOY BLOCKED: selected API lacks required protections: '+missing.join(', '))
 console.error('Use the reviewed production-backend source and release process. Do not overwrite the working security version with the legacy root API.')
 process.exitCode=1
}else console.log('PASS: selected API contains the required deployment guardrails. Runtime tests and remote version comparison are still required.')
