import assert from 'node:assert/strict'
// Static source contracts must not depend on quotes, indentation or trailing commas.
// Runtime behavior remains covered by HTTP and Worker/D1 integration tests.
export const compactCode=value=>value.replace(/\s+/g,'').replaceAll('"',"'").replace(/,([)\]}])/g,'$1')
export function matchCode(source,pattern,message){assert.match(compactCode(source),new RegExp(compactCode(pattern.source),pattern.flags),message)}
