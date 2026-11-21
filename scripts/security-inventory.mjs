import ts from 'typescript'
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'..')
const paths=['apps/api/src/app.ts',...readdirSync(resolve(root,'apps/api/src/routes')).filter(f=>f.endsWith('.ts')).map(f=>'apps/api/src/routes/'+f),'cloudflare/api.ts']
const rows=[]
for(const path of paths){
 const text=readFileSync(resolve(root,path),'utf8'),source=ts.createSourceFile(path,text,ts.ScriptTarget.Latest,true)
 function visit(node){
  if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&node.expression.expression.getText(source)==='app'&&['get','post','put','patch','delete'].includes(node.expression.name.text)&&node.arguments[0]&&ts.isStringLiteral(node.arguments[0])){
   const guards=[...new Set([...node.getText(source).matchAll(/\b(requireLogin|requireAdmin|requireSuperAdmin|ownerSession|localAdminActor|cfIdentity|adminActor|requireVerifiedStudent|requireBotBridge)\s*\(/g)].map(m=>m[1]))]
   rows.push({file:path,line:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1,method:node.expression.name.text.toUpperCase(),route:node.arguments[0].text,guards})
  }
  ts.forEachChild(node,visit)
 }
 visit(source)
}
mkdirSync(resolve(root,'.cache'),{recursive:true})
writeFileSync(resolve(root,'.cache/security-route-inventory.json'),JSON.stringify(rows,null,2)+'\n')
console.log(`Route inventory: ${rows.length} declarations; authorization behavior is verified separately by HTTP tests.`)
