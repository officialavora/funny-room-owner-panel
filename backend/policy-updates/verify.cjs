const {PGlite}=require(process.env.PGLITE || '@electric-sql/pglite');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
const db=new PGlite(),owner='10000000-0000-4000-8000-000000000001',user='20000000-0000-4000-8000-000000000002';
await db.exec(`create schema private;create schema auth;create role authenticated;create role anon;
create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''test.actor'',true),'''')::uuid';
create function private.is_founder(uuid) returns boolean language sql as 'select $1=''${owner}''::uuid';`);
await db.exec(fs.readFileSync(__dirname+'/review.sql','utf8'));const run=async(sql,args)=> (await db.query('select '+sql+' v',args)).rows[0].v;
const actor=id=>run("set_config('test.actor',$1,false)",[id]);
const save=(rev,title='Notice',body='Policy notice revision')=>run("public.owner_save_public_policy_draft_v1('notice',$1,$2,$3)",[title,body,rev]);
const load=()=>run('public.load_public_policy_updates_v1()');
await db.exec('set role anon');assert.deepEqual(await load(),[]);await assert.rejects(save(0),/permission denied/);
await db.exec('reset role;set role authenticated');await actor(user);await assert.rejects(save(0),/Founder/);
await actor(owner);assert.equal(await save(0),1);assert.deepEqual(await load(),[]);
await assert.rejects(save(0),/Draft changed/);
await assert.rejects(save(1,'Bad','https://example.test'),/plain text/);
assert.equal(await run("public.owner_publish_public_policy_update_v1('notice',1)"),2);
assert.equal((await load())[0].body,'Policy notice revision');
assert.equal(await save(2,'Notice','Next draft'),3);
assert.equal((await load())[0].body,'Policy notice revision');
await assert.rejects(run("public.owner_publish_public_policy_update_v1('notice',2)"),/Draft changed/);
await db.exec('reset role;set role anon');
const x=(await load())[0];assert.equal(x.body,'Policy notice revision');assert.ok(!('actor' in x));
await db.exec('reset role');
assert.equal(await run('(select count(*)::int from private.public_policy_updates_audit_v1)'),3);
const h=fs.readFileSync(path.join(__dirname,'../../download/policies/index.html'),'utf8');
const dl=fs.readFileSync(path.join(__dirname,'../../download/index.html'),'utf8');
assert.match(dl,/href="\.\/policies\/"[^>]*>Policy Center/);
assert.match(dl,/com\.funnyroomdev\.funnyroom/);
for(const name of ['privacy','terms','community','child-safety','delete-account','complaints']){
 assert.ok(h.includes('href="./'+name+'/"'));
 for(const lang of ['','hi/','ar/'])assert.ok(fs.existsSync(path.join(__dirname,'../../download/policies',lang,name,'index.html')));
}
assert.doesNotMatch(h,/>https?:\/\//i);
await db.close();
console.log('PASS: six existing policies and their languages, official Store destination, no printed URL, Founder-only versioned drafts, approval-free anonymous read of published text only.');
})().catch(e=>{console.error(e);process.exitCode=1});
