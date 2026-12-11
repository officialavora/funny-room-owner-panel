const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {JSDOM}=require('./media-upload/node_modules/jsdom'),{test}=require('node:test');
const revision='2026-12-01T00:00:00.000001Z',next='2026-12-01T00:00:00.000002Z';
async function fixture({row,saveError=false,holdLoad=false,holdSave=false,deadlineMs=15000}={}){
 const dom=new JSDOM('<body></body>'),calls=[],listeners=new Set();let current=true,release;
 dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true};dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'))};
 const baseline=row===undefined?{public_id:'9223372036854775807',display_name:'Original',bio:' keep exact whitespace ',revision}:row;
 const client={auth:{getUser:async()=>({data:{user:{id:'actor'}}}),onAuthStateChange(fn){listeners.add(fn);return {data:{subscription:{unsubscribe(){listeners.delete(fn)}}}}}},rpc:async(name,args)=>{
  calls.push({name,args});if(name==='owner_load_profile_edit_v1'){if(holdLoad)await new Promise(r=>release=r);return {data:baseline}}
  if(holdSave)await new Promise(r=>release=r);if(saveError)return {error:{message:'private server error'}};return {data:{...baseline,...args.p_patch,revision:next}};
 }};
 const {showProfileEdit}=await import(pathToFileURL(path.resolve(__dirname,'../profile-edit.js')).href);
 const work=showProfileEdit({client,document:dom.window.document,publicId:'9223372036854775807',isCurrent:()=>current,deadlineMs});
 if(!holdLoad)await work;else await new Promise(r=>setImmediate(r));
 const query=s=>dom.window.document.querySelector(s);
 return {dom,client,calls,listeners,work,query,release(){release?.()},retire(){current=false},close(){query('dialog')?.close()},submit(){return query('form').onsubmit({preventDefault(){}})}};
}
test('name-only edit sends exact ID and revision, preserves untouched whitespace bio and never media/rights',async()=>{
 const h=await fixture();h.query('[name=display_name]').value='Changed';h.query('[name=reason]').value='Correct display name';await h.submit();
 assert.deepEqual(h.calls[1],{name:'owner_patch_user_profile_v1',args:{p_public_id:'9223372036854775807',p_patch:{display_name:'Changed'},p_expected_updated_at:revision,p_reason:'Correct display name'}});
 assert.match(h.dom.window.document.body.textContent,/update verified/);assert.equal(h.query('button[type=submit]').disabled,true);await h.submit();assert.equal(h.calls.length,2);h.close();
});
test('unchanged values never write',async()=>{const h=await fixture();h.query('[name=reason]').value='Checked without change';await h.submit();assert.equal(h.calls.length,1);h.close()});
test('invalid values and missing audit reason never write',async()=>{
 for(const [name,bio,reason] of [['A','','Valid reason'],['A'.repeat(41),'','Valid reason'],['Name','x'.repeat(241),'Valid reason'],['Name','','short']]){
  const h=await fixture();h.query('[name=display_name]').value=name;h.query('[name=bio]').value=bio;h.query('[name=reason]').value=reason;await h.submit();assert.equal(h.calls.length,1);h.close();
 }
});
test('malformed, wrong-ID and unsafe numeric identity never enable editor',async()=>{
 for(const row of [null,{}, {public_id:'100001',display_name:'Name',bio:'',revision},{public_id:9223372036854775807,display_name:'Name',bio:'',revision}]){
  const h=await fixture({row});assert.equal(h.query('button[type=submit]').disabled,true);assert.match(h.dom.window.document.body.textContent,/could not be verified/);h.close();
 }
});
test('unknown write outcome cannot be retried without a fresh server snapshot',async()=>{
 const h=await fixture({saveError:true});h.query('[name=display_name]').value='Changed';h.query('[name=reason]').value='Correct display name';await h.submit();await h.submit();
 assert.equal(h.calls.length,2);assert.match(h.dom.window.document.body.textContent,/Outcome not verified/);assert(!h.dom.window.document.body.textContent.includes('private server error'));h.close();
});
test('close settles an abort-ignoring read and removes account listener',async()=>{
 const h=await fixture({holdLoad:true});h.close();await h.work;h.release();await new Promise(r=>setImmediate(r));assert.equal(h.dom.window.document.body.textContent,'');assert.equal(h.listeners.size,0);
});
test('account replacement retires editor, token refresh for same user preserves it',async()=>{
 const h=await fixture();for(const fn of [...h.listeners])fn('TOKEN_REFRESHED',{user:{id:'actor'}});assert(h.query('dialog'));
 for(const fn of [...h.listeners])fn('SIGNED_IN',{user:{id:'other'}});assert.equal(h.query('dialog'),null);assert.equal(h.listeners.size,0);
});
test('timeout settles unknown write without permitting resubmit',async()=>{
 const h=await fixture({holdSave:true,deadlineMs:25});h.query('[name=display_name]').value='Changed';h.query('[name=reason]').value='Correct display name';await h.submit();
 assert.match(h.dom.window.document.body.textContent,/Outcome not verified/);await h.submit();assert.equal(h.calls.length,2);h.release();h.close();
});
test('HTML remains input text; no injected elements',async()=>{
 const h=await fixture({row:{public_id:'9223372036854775807',display_name:'<img src=x>',bio:'<script>unsafe()</script>',revision}});assert.equal(h.query('img,script'),null);h.close();
});
test('existing Users edit card routes to scoped module',()=>{
 const s=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8');assert(s.includes("if(key==='editProfile')return openProfileEdit(id)"));assert(s.includes("import('./profile-edit.js?v=20261212')"));
});
test('a previously rounded numeric ID cannot select a different user',async()=>{
 const {showProfileEdit}=await import(pathToFileURL(path.resolve(__dirname,'../profile-edit.js')).href);
 await assert.rejects(showProfileEdit({publicId:9007199254740992}),/Invalid permanent ID/);
});
test('two rapid submits cannot dispatch overlapping profile mutations',async()=>{
 const h=await fixture({holdSave:true});h.query('[name=display_name]').value='Changed';h.query('[name=reason]').value='Correct display name';
 const first=h.submit();await new Promise(r=>setImmediate(r));await h.submit();assert.equal(h.calls.length,2);h.release();await first;h.close();
});
