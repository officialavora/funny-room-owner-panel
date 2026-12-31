const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{test}=require('node:test');
const {JSDOM}=require('./media-upload/node_modules/jsdom');
const revision='2026-12-01T00:00:00.000001Z',next='2026-12-01T00:00:00.000002Z';
async function fixture({rows,holdRead=false,holdSave=false,saveError=false,saveRow,deadlineMs=15000}={}){
 const dom=new JSDOM('<body></body>'),calls=[],listeners=new Set();let current=true,release;
 dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true};dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'))};
 const baseline=rows===undefined?[{key:'room_rocket',enabled:true,revision},{key:'lucky_gifts',enabled:true,revision},{key:'popular_country_room_counts',enabled:false,revision},{key:'owner_center_entry',enabled:true,revision}]:rows;
 const client={auth:{getUser:async()=>({data:{user:{id:'actor'}}}),onAuthStateChange(fn){listeners.add(fn);return{data:{subscription:{unsubscribe(){listeners.delete(fn)}}}}}},rpc:async(name,args)=>{
  calls.push({name,args});if(name==='owner_load_web_runtime_controls_v3'){if(holdRead)await new Promise(r=>release=r);return{data:baseline}}
  if(holdSave)await new Promise(r=>release=r);if(saveError)return{error:{message:'private SQL error'}};return{data:saveRow===undefined?{key:args.p_key,enabled:args.p_enabled,revision:args.p_expected_updated_at===next?'2026-12-01T00:00:00.000003Z':next}:saveRow};
 }};
 const {showRuntimeControls}=await import(pathToFileURL(path.resolve(__dirname,'../runtime-controls.js')).href);
 const work=showRuntimeControls({client,document:dom.window.document,isCurrent:()=>current,deadlineMs});
 if(holdRead)await new Promise(r=>setImmediate(r));else await work;
 const query=s=>dom.window.document.querySelector(s);
 return{dom,client,calls,listeners,work,query,release(){release?.()},retire(){current=false},close(){query('dialog')?.close()},submit(){return query('form').onsubmit({preventDefault(){}})},change(key='room_rocket'){query('[name=runtime_key]').value=key;query('[name=runtime_key]').onchange();query('[name=enabled]').checked=false;query('[name=reason]').value='Temporarily pause this feature';}};
}
test('real switch load sends no mutation and displays all four verified server states',async()=>{
 const h=await fixture();assert.equal(h.calls.length,1);assert.equal(h.query('[name=enabled]').checked,true);assert.equal(h.query('button[type=submit]').disabled,false);h.close();assert.equal(h.listeners.size,0);
});
test('one change sends only exact key, boolean, revision and reason; never config or notification',async()=>{
 const h=await fixture();h.change();await h.submit();assert.deepEqual(h.calls[1],{name:'owner_save_web_runtime_control_v3',args:{p_key:'room_rocket',p_enabled:false,p_expected_updated_at:revision,p_reason:'Temporarily pause this feature'}});
 assert.match(h.dom.window.document.body.textContent,/update verified/);await h.submit();assert.equal(h.calls.length,2);assert.equal(h.query('button[type=submit]').disabled,true);h.close();
});
test('Lucky switch selects its own server revision and state',async()=>{
 const h=await fixture({rows:[{key:'room_rocket',enabled:true,revision},{key:'lucky_gifts',enabled:true,revision:next},{key:'popular_country_room_counts',enabled:false,revision},{key:'owner_center_entry',enabled:true,revision}]});h.change('lucky_gifts');await h.submit();assert.equal(h.calls[1].args.p_key,'lucky_gifts');assert.equal(h.calls[1].args.p_expected_updated_at,next);h.close();
});
test('unchanged switch and invalid audit reasons never write',async()=>{
 for(const reason of ['short','x'.repeat(501),'Valid audit reason']){const h=await fixture();h.query('[name=reason]').value=reason;if(reason!=='Valid audit reason')h.query('[name=enabled]').checked=false;await h.submit();assert.equal(h.calls.length,1);h.close();}
});
test('missing, duplicate, foreign, nonboolean and invalid revision rows fail closed',async()=>{
 const good={key:'room_rocket',enabled:true,revision};
 for(const rows of [null,{},[],[good],[good,good],[good,{key:'payments_live',enabled:false,revision}],[good,{key:'lucky_gifts',enabled:'true',revision}],[good,{key:'lucky_gifts',enabled:true,revision:'bad'}]]){
  const h=await fixture({rows});assert.equal(h.query('button[type=submit]').disabled,true);assert.match(h.dom.window.document.body.textContent,/could not be verified/);h.close();
 }
});
test('unsupported DOM selection cannot dispatch another feature key',async()=>{
 const h=await fixture();h.change('payments_live');await h.submit();assert.equal(h.calls.length,1);h.close();
});
test('unknown write outcome cannot be retried until a fresh server read',async()=>{
 const h=await fixture({saveError:true});h.change();await h.submit();await h.submit();assert.equal(h.calls.length,2);assert.match(h.dom.window.document.body.textContent,/Outcome not verified/);assert(!h.dom.window.document.body.textContent.includes('private SQL error'));h.close();
});
test('wrong key/value, unchanged revision and malformed write replies never show verified success',async()=>{
 for(const saveRow of [null,{}, {key:'lucky_gifts',enabled:false,revision:next},{key:'room_rocket',enabled:true,revision:next},{key:'room_rocket',enabled:false,revision}]){
  const h=await fixture({saveRow});h.change();await h.submit();assert(!h.dom.window.document.body.textContent.includes('Switch update verified'));assert.equal(h.query('button[type=submit]').disabled,true);await h.submit();assert.equal(h.calls.length,2);h.close();
 }
});
test('reload discards stale edits and is required for another mutation',async()=>{
 const h=await fixture();h.change();await h.submit();const buttons=[...h.dom.window.document.querySelectorAll('button')];await buttons.find(b=>b.textContent==='Reload server switches').onclick();assert.equal(h.calls.length,3);assert.equal(h.query('[name=enabled]').checked,true);assert.equal(h.query('[name=reason]').value,'');h.close();
});
test('close retires abort-ignoring reads, prevents late content and removes account listener',async()=>{
 const h=await fixture({holdRead:true});h.close();await h.work;h.release();await new Promise(r=>setImmediate(r));assert.equal(h.query('dialog'),null);assert.equal(h.listeners.size,0);
});
test('same-account refresh preserves dialog; account replacement retires it',async()=>{
 const h=await fixture();for(const fn of [...h.listeners])fn('TOKEN_REFRESHED',{user:{id:'actor'}});assert(h.query('dialog'));for(const fn of [...h.listeners])fn('SIGNED_IN',{user:{id:'other'}});assert.equal(h.query('dialog'),null);assert.equal(h.listeners.size,0);
});
test('deadline settles unknown write, and late success cannot re-enable it',async()=>{
 const h=await fixture({holdSave:true,deadlineMs:25});h.change();await h.submit();assert.match(h.dom.window.document.body.textContent,/Outcome not verified/);h.release();await new Promise(r=>setImmediate(r));assert(!h.dom.window.document.body.textContent.includes('Switch update verified'));await h.submit();assert.equal(h.calls.length,2);h.close();
});
test('navigation or close during a write prevents stale success and another mutation',async()=>{
 for(const navigation of [false,true]){const h=await fixture({holdSave:true});h.change();const pending=h.submit();await new Promise(r=>setImmediate(r));if(navigation)h.retire();else h.close();h.release();await pending;assert.equal(h.query('dialog'),null);assert.equal(h.calls.length,2);}
});
test('two rapid submits cannot overlap',async()=>{
 const h=await fixture({holdSave:true});h.change();const pending=h.submit();await new Promise(r=>setImmediate(r));await h.submit();assert.equal(h.calls.length,2);h.release();await pending;h.close();
});
test('Settings runtime card routes to the dedicated control instead of generic placeholder',()=>{
 const s=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8');assert(s.includes("if(key==='runtime')return openRuntimeControls()"));assert.match(s,/import\('\.\/runtime-controls\.js\?v=[\w.-]+'\);if\(!current\(\)\)return/);assert(s.includes("await showRuntimeControls({client:supabase,document,isCurrent:current})"));
});

test('country-count switch preserves OFF on load and changes only that selected boolean',async()=>{const h=await fixture();h.change('popular_country_room_counts');assert.equal(h.calls.length,1);h.query('[name=enabled]').checked=true;await h.submit();assert.equal(h.calls[1].args.p_key,'popular_country_room_counts');assert.equal(h.calls[1].args.p_enabled,true);assert.equal(h.calls[1].args.p_config,undefined);h.close();});

test('Owner Center visibility uses the dedicated presentation key and does not modify staff privileges',async()=>{const h=await fixture();h.change('owner_center_entry');await h.submit();assert.deepEqual(h.calls[1],{name:'owner_save_web_runtime_control_v3',args:{p_key:'owner_center_entry',p_enabled:false,p_expected_updated_at:revision,p_reason:'Temporarily pause this feature'}});assert.match(h.dom.window.document.body.textContent,/Owner Center OFF hides only the app entry/);h.close();});

