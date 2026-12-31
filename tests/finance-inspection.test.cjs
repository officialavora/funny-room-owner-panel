const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {JSDOM}=require('./media-upload/node_modules/jsdom');
const {test}=require('node:test');
async function fixture({dashboard,history,denied=false,changed=false,hold=false,deadlineMs=15000}={}){
 const dom=new JSDOM('<body></body>'),listeners=new Set(),calls=[];let reads=0,finish,active=true;
 dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'))};
 const waiting=hold?new Promise(resolve=>finish=resolve):null;
 const client={auth:{getUser:async()=>({data:{user:{id:changed&&++reads>1?'other':'actor'}}}),onAuthStateChange(fn){listeners.add(fn);return {data:{subscription:{unsubscribe(){listeners.delete(fn)}}}}}},rpc:async(name,args)=>{calls.push({name,args});if(waiting)await waiting;if(denied)return {error:{message:'private synthetic error'}};return {data:name==='owner_finance_dashboard_exact_v1'?(dashboard===undefined?{public_id:'100001',display_name:'<img src=x onerror=alert(1)>',coin_balance:'9007199254740993',diamond_balance:0,seller_balance:3}:dashboard):(history===undefined?[{coin_delta:'-9007199254740993',diamond_delta:0,seller_delta:0,note:'<script>unsafe()</script>'}]:history)}}};
 const {showFinanceInspection}=await import(pathToFileURL(path.resolve(__dirname,'../finance-inspection.js')).href);
 await showFinanceInspection({client,document:dom.window.document,isCurrent:()=>active,deadlineMs});
 const submit=id=>{dom.window.document.querySelector('input').value=id;return dom.window.document.querySelector('form').onsubmit({preventDefault(){}})};
 return {dom,client,calls,listeners,submit,finish,retire(){active=false},close(){dom.window.document.querySelector('dialog')?.close()}};
}
test('reads exactly two authorized existing contracts and preserves integer strings without HTML',async()=>{
 const h=await fixture();await h.submit('100001');
 assert.deepEqual(h.calls,[{name:'owner_finance_dashboard_exact_v1',args:{p_public_id:'100001'}},{name:'owner_finance_report_exact_v1',args:{p_public_id:'100001',p_limit:200}}]);
 assert(h.dom.window.document.body.textContent.includes('9,007,199,254,740,993'));
 assert(h.dom.window.document.body.textContent.includes('-9,007,199,254,740,993'));
 assert.equal(h.dom.window.document.querySelectorAll('img,script').length,0);h.close();assert.equal(h.listeners.size,0);
});
test('invalid public IDs never dispatch',async()=>{
 for(const id of ['','0','-1','1e5','1.5','100001 OR 1=1','9223372036854775808']){const h=await fixture();await h.submit(id);assert.equal(h.calls.length,0);h.close();}
});
test('same request cannot overlap',async()=>{
 const h=await fixture({hold:true}),work=h.submit('100001');await new Promise(r=>setImmediate(r));
 await h.submit('100002');assert.equal(h.calls.length,2);h.finish();await work;h.close();
});
test('missing, wrong-user, malformed or denied result never displays a partial balance',async()=>{
 for(const options of [{dashboard:null},{dashboard:{public_id:'100002',coin_balance:99}},{history:null},{history:[null]},{history:Array.from({length:201},()=>({}))},{denied:true},{changed:true}]){
  const h=await fixture(options);await h.submit('100001');assert.equal(h.dom.window.document.querySelectorAll('dl,table').length,0);assert.match(h.dom.window.document.body.textContent,/unavailable/);assert(!h.dom.window.document.body.textContent.includes('private synthetic'));h.close();
 }
});
test('unsafe numeric identities are rejected rather than rounded to another user',async()=>{
 const h=await fixture({dashboard:{public_id:9007199254740992}});await h.submit('9007199254740992');assert.equal(h.dom.window.document.querySelector('dl'),null);h.close();
});
test('unsafe amounts are unavailable; safe zero remains zero',async()=>{
 const h=await fixture({dashboard:{public_id:'100001',coin_balance:9007199254740992,diamond_balance:0,seller_balance:'0'},history:[]});await h.submit('100001');
 const cells=[...h.dom.window.document.querySelectorAll('dd')].map(x=>x.textContent);assert.deepEqual(cells.slice(0,3),['Unavailable','0','0']);h.close();
});
test('close aborts waiting UI without exposing a late result',async()=>{
 const h=await fixture({hold:true}),work=h.submit('100001');await new Promise(r=>setImmediate(r));h.close();await work;assert.equal(h.listeners.size,0);h.finish();await new Promise(r=>setImmediate(r));assert.equal(h.dom.window.document.body.textContent,'');
});
test('account switch closes and cancels; same-user refresh preserves dialog',async()=>{
 const h=await fixture();await h.submit('100001');for(const fn of [...h.listeners])fn('TOKEN_REFRESHED',{user:{id:'actor'}});assert(h.dom.window.document.querySelector('dialog'));
 for(const fn of [...h.listeners])fn('SIGNED_IN',{user:{id:'other'}});assert.equal(h.dom.window.document.querySelector('dialog'),null);assert.equal(h.listeners.size,0);
});
test('navigation retires waiting read without stale display',async()=>{
 const h=await fixture({hold:true}),work=h.submit('100001');await new Promise(r=>setImmediate(r));h.retire();h.finish();await work;assert.equal(h.dom.window.document.querySelector('dialog'),null);
});
test('empty history is displayed only after both successful reads',async()=>{
 const h=await fixture({history:[]});await h.submit('100001');assert(h.dom.window.document.querySelector('dl'));assert.match(h.dom.window.document.body.textContent,/No recorded finance events/);h.close();
});
test('existing Finance card routes to the read-only module',()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8');assert.match(source,/if\(key==='financeReport'\)return openFinanceInspection\(\)/);assert.match(source,/import\('\.\/finance-inspection\.js\?v=[\w.-]+'\)/);assert.match(source,/finance-inspection\.js\?v=[\w.-]+'\);if\(!current\(\)\)return/);assert.match(source,/await showFinanceInspection\(\{client:supabase,document,isCurrent:current,canReadSellerOriginals:/);
});
test('one total deadline covers auth and transport, never a renewed budget for each phase',async()=>{
 const h=await fixture({deadlineMs:50}),read=h.client.auth.getUser,rpc=h.client.rpc;
 h.client.auth.getUser=async()=>{await new Promise(r=>setTimeout(r,35));return read()};
 h.client.rpc=async(...args)=>{await new Promise(r=>setTimeout(r,35));return rpc(...args)};
 await h.submit('100001');assert.equal(h.dom.window.document.querySelector('dl'),null);assert.match(h.dom.window.document.body.textContent,/unavailable/);assert.equal(h.dom.window.document.querySelector('button[type=submit]').disabled,false);h.close();
});
