const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {JSDOM}=require('./media-upload/node_modules/jsdom');
async function fixture({kind='user',data,denied=false,changed=false,hold=false}={}){
 const dom=new JSDOM('<body></body>');
 dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'));};
 const calls=[],listeners=new Set();let reads=0,finish;
 const gate=hold?new Promise(resolve=>finish=resolve):null;
 const row=kind==='user'?{public_id:100001,display_name:'<img src=x onerror=alert(1)>',status:'active',is_online:true}:{public_id:100001,name:'Room fixture',owner_public_id:100002,is_locked:true};
 const client={auth:{getUser:async()=>({data:{user:{id:changed&&++reads>1?'other':'actor'}}}),onAuthStateChange:fn=>{listeners.add(fn);return{data:{subscription:{unsubscribe:()=>listeners.delete(fn)}}};}},rpc:async(name,args)=>{calls.push({name,args});if(gate)await gate;return denied?{error:{code:'42501'}}:{data:data===undefined?[row]:data};}};
 const {showScopedInspection}=await import(pathToFileURL(path.resolve(__dirname,'../scoped-inspection.js')).href);
 const start=()=>showScopedInspection({kind,publicId:100001,client,document:dom.window.document});
 return {dom,client,calls,listeners,start,finish,showScopedInspection};
}
(async()=>{
 let cases=0;
 for(const kind of ['user','room']){
  const x=await fixture({kind});await x.start();
  assert.equal(x.calls.length,1);assert.equal(x.calls[0].name,kind==='user'?'staff_list_users_v2':'staff_list_rooms');assert.equal(x.calls[0].args.p_search,'100001');
  assert(x.dom.window.document.querySelector('dl'));
  assert.equal(x.dom.window.document.querySelectorAll('img,script').length,0);
  assert(!x.dom.window.document.body.textContent.includes('owner_adjust'));
  for(const listener of x.listeners)listener('SIGNED_OUT',null);
  assert.equal(x.dom.window.document.querySelectorAll('dialog').length,0);cases++;
 }
 for(const config of [{data:[]},{data:[{public_id:100002}]},{data:[{public_id:100001},{public_id:100001}]},{data:null},{denied:true},{changed:true}]){
  const x=await fixture(config);await x.start();assert(x.dom.window.document.querySelector('[role=alert]'));assert(!x.dom.window.document.querySelector('dl'));x.dom.window.close();cases++;
 }
 const x=await fixture({hold:true});const work=x.start();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(x.calls.length,1);
 x.dom.window.document.querySelector('dialog').close();x.finish();await work;assert.equal(x.dom.window.document.body.textContent,'');assert.equal(x.listeners.size,0);cases++;
 const y=await fixture();await assert.rejects(y.showScopedInspection({kind:'user',publicId:'1e6',client:y.client,document:y.dom.window.document}),/valid permanent ID/);assert.equal(y.calls.length,0);cases++;
 const z=await fixture();await z.start();await z.start();assert.equal(z.dom.window.document.querySelectorAll('dialog').length,1);cases++;
 console.log(JSON.stringify({passed:cases,scope:'Read-only scoped user/room inspection; exact row, escaping, duplicate/missing/denied response, account switch, close and replacement.'}));
})().catch(e=>{console.error(e);process.exitCode=1});
