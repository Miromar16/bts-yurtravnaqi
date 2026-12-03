// Runs the actual restored Worker analytics block against isolated SQLite (Node 22.13+).
// This is not a workerd integration test. No network, no production credentials or DB.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createHmac,randomUUID,timingSafeEqual} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const db=new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys=ON;');
db.exec(read('cloudflare/migrations/0001_init.sql'));
db.exec(read('cloudflare/migrations/0006_telegram_funnel_events.sql'));
db.exec("INSERT INTO TelegramFunnelEvent VALUES ('100','started',1700000000000)");
db.exec(read('cloudflare/migrations/0007_telegram_activity.sql'));
db.exec("INSERT INTO User(id,telegramId,phone,phoneVerifiedAt,role) VALUES ('student','100','+998900000000','2026-01-01','student')");
const wrap=(sql,args=[])=>({bind(...next){return wrap(sql,next)},async first(){return db.prepare(sql).get(...args)||null},async all(){return {results:db.prepare(sql).all(...args)}},async run(){return db.prepare(sql).run(...args)},sql,args});
const workerEnv={DB:{prepare:wrap,async batch(stmts){db.exec('BEGIN');try{for(const st of stmts)await st.run();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}}};
const routes=new Map();const app={get:(p,h)=>routes.set('GET '+p,h),post:(p,h)=>routes.set('POST '+p,h)};
const bad=(status,msg)=>Object.assign(Error(msg),{status});const adminServiceIdentity=req=>req.role?{role:req.role}:null;
const worker=read('cloudflare/frozen-production/worker.js');
const block=worker.split('// BST Telegram analytics restoration (2026-12-03).')[1]?.split('// End BST Telegram analytics restoration.')[0];assert.ok(block);
const code=block.slice(block.indexOf('const bstTgStages'));
const {bstTgRecord,bstTgUpdateEvent,bstTgSign,bstTgVerify,bstTgVerifiedStage}=new Function('app','asyncRoute','workerEnv','bad','adminServiceIdentity','jwtSecret','bstTgHmac','randomUUID3','timingSafeEqual2',code+'\nreturn {bstTgRecord,bstTgUpdateEvent,bstTgSign,bstTgVerify,bstTgVerifiedStage};')(app,x=>x,workerEnv,bad,adminServiceIdentity,'synthetic-analytics-secret-32-characters-long',createHmac,randomUUID,timingSafeEqual);
let checks=0;
async function call(path,{role='admin',query={},params={},cookies={},method='GET'}={}){
 let body,redirect,cookie,status=200;
 const res={json(v){body=v},status(v){status=v;return this},end(){},redirect(n,v){status=n;redirect=v},cookie(k,v,opts){cookie={k,v,opts}}};
 try{await routes.get(method+' '+path)({role,query,params,cookies,method},res)}catch(e){status=e.status||500;body=e.message; if(status===500)throw e;}
 return {body,status,redirect,cookie};
}
const stats='/api/cf-admin/telegram-stats',people='/api/cf-admin/telegram-users',activity='/api/cf-admin/telegram-activity',person='/api/cf-admin/telegram-users/:id/activity';
for(const p of [stats,people,activity,person]){assert.equal((await call(p,{role:null})).status,401);checks++}
for(const p of [people,activity,person]){assert.equal((await call(p,{role:'director'})).status,403);checks++}
assert.equal((await call(stats,{role:'director',query:{period:'all'}})).body.counts.started,1);checks++;
assert.equal((await call(stats,{query:{period:'wrong'}})).status,400);checks++;
assert.equal((await call(people,{query:{limit:'1000'}})).status,400);checks++;
assert.equal((await call(people,{query:{period:'all',q:'100'}})).body.users[0].phone,'+998900000000');checks++;
for(let i=0;i<2;i++)await bstTgUpdateEvent({update_id:123},'100','start',{first_name:'Test'});
assert.equal((await call(stats,{query:{period:'all'}})).body.counts.started,1);checks++;
assert.equal((await call(person,{params:{id:'100'},query:{period:'all'}})).body.total,2);checks++;
await bstTgUpdateEvent({update_id:124},'100','menu_test',{first_name:'Test'});
const entries=(await call(activity,{query:{period:'all',event:'menu_test',q:'test'}})).body;
assert.equal(entries.total,1);assert.equal(entries.events[0].telegramId,'100');checks+=2;
assert.equal((await call(people,{query:{period:'all',q:"' OR 1=1 --"}})).body.total,0);checks++;
const token=bstTgSign('site','100','uz');assert.equal(bstTgVerify(token,'support'),null);checks++;
assert.equal((await call('/api/telegram/site-link',{query:{t:token+'x'}})).cookie,undefined);checks++;
let link=await call('/api/telegram/site-link',{query:{t:token}});assert.equal(link.status,302);assert.equal(link.cookie.opts.httpOnly,true);assert.match(link.redirect,/bst_tg=1/);checks+=3;
await call('/api/telegram/site-link',{query:{t:token}});
const cookies={bst_tg_ref:link.cookie.v};
await call('/api/telegram/site-visit',{method:'POST',cookies});await call('/api/telegram/site-visit',{method:'POST',cookies});
await bstTgVerifiedStage('not-the-student','registered','wrong', {cookies});
assert.equal((await call(stats,{query:{period:'all'}})).body.counts.registered,0);checks++;
await bstTgVerifiedStage('student','registered','login-1',{cookies});
await bstTgVerifiedStage('student','test_started','session-1',{cookies});
await bstTgVerifiedStage('student','test_completed','session-1-complete',{cookies});
const counts=(await call(stats,{query:{period:'all'}})).body.counts;
assert.deepEqual(counts,{started:1,sharedContact:0,clickedSite:1,openedSite:1,registered:1,startedTest:1,completedTest:1});checks++;
assert.equal((await call(activity,{query:{event:'site_link_opened',period:'all'}})).body.total,1);checks++;
assert.equal((await call(activity,{query:{event:'site_loaded',period:'all'}})).body.total,1);checks++;
assert.equal((await call(stats,{query:{period:'24h'}})).body.counts.started,0);checks++;
assert.equal((await call(person,{params:{id:'999'}})).status,404);checks++;
const support=await call('/api/telegram/support-link',{query:{t:bstTgSign('support','100','ru')}});assert.equal(support.redirect,'https://t.me/SOKXIBOV');checks++;
assert.equal((await call(activity,{query:{event:'support_link_opened'}})).body.total,1);checks++;
console.log(`PASS: ${checks} isolated SQL/analytics checks (historical data, role boundaries, signed links, attribution, replay, filtering). No live Worker or Telegram delivery.`);
