import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {showBackendInventory} from '../backend-inventory.mjs';
const require=createRequire(import.meta.url),{JSDOM}=require('./media-upload/node_modules/jsdom');
const contracts={calls:[{name:'load_test_contract',files:['app/src/Test.js']},{name:'missing_test_contract',files:['panel/Test.js']}]};
const payload={schema_version:1,actor_id:'actor',checked_at:'2026-12-13T01:00:00Z',runtime_certified:false,flags:[{key:'gifts',enabled:true,updated_at:'2026-12-12'}],contracts:[{name:'load_test_contract',installed:true,overloads:[{arguments:'',authenticated_execute:true,anonymous_execute:false}]},{name:'missing_test_contract',installed:false,overloads:[]}]};
async function fixture({reply=payload,hold=false,changedAccount=false,holdAuth=false,deadlineMs=1000}={}){
 const dom=new JSDOM('<main></main>'),root=dom.window.document.querySelector('main'),calls=[];let current=true,release,reads=0;
 const client={auth:{getUser:async()=>{reads++;if(holdAuth)await new Promise(r=>release=r);return {data:{user:{id:changedAccount&&reads>1?'other':'actor'}}};}},rpc:async(name,args)=>{calls.push({name,args});if(hold)await new Promise(r=>release=r);return {data:reply};}};
 const work=showBackendInventory({root,client,contracts,environment:'Staging',isCurrent:()=>current,deadlineMs});
 return {root,dom,calls,work,release:()=>release?.(),retire:()=>{current=false;}};
}
test('actual inventory displays ON and MISSING without performing mutations',async()=>{const h=await fixture();await h.work;assert.equal(h.calls.length,1);assert.equal(h.calls[0].name,'owner_read_backend_inventory_v1');assert.deepEqual(h.calls[0].args.p_contracts,contracts.calls.map(x=>x.name));assert.match(h.root.textContent,/2 contracts · 1 missing/);assert.match(h.root.textContent,/MISSING/);assert.match(h.root.textContent,/do not establish end-to-end/);});
test('search narrows rows locally without repeating server reads',async()=>{const h=await fixture();await h.work;const input=h.root.querySelector('input');input.value='missing';input.oninput();assert(!h.root.textContent.includes('load_test_contract'));assert(h.root.textContent.includes('missing_test_contract'));assert.equal(h.calls.length,1);});
test('untrusted names and sources are rendered as text',async()=>{const h=await fixture({reply:{...payload,flags:[{key:'<img src=x onerror=alert(1)>',enabled:false,updated_at:'2026-12-12'}]}});await h.work;assert.equal(h.root.querySelector('img'),null);assert.match(h.root.textContent,/<img/);});
test('wrong actor, claimed certification, duplicate or incomplete contracts never render a trusted inventory',async()=>{for(const change of [{actor_id:'other'},{runtime_certified:true},{contracts:[payload.contracts[0],payload.contracts[0]]},{contracts:[]},{contracts:[{...payload.contracts[0],installed:false},payload.contracts[1]]}]){const h=await fixture({reply:{...payload,...change}});await h.work;assert.match(h.root.textContent,/could not be verified/);assert.equal(h.root.querySelector('table'),null);}});
test('account replacement while reading prevents returned data from rendering',async()=>{const h=await fixture({changedAccount:true});await h.work;assert.equal(h.root.querySelector('table'),null);});
test('retired navigation ignores an otherwise successful reply',async()=>{const h=await fixture({hold:true});await new Promise(r=>setImmediate(r));h.retire();h.release();await h.work;assert.equal(h.root.querySelector('table'),null);});
test('an ignored transport abort settles once and never retries',async()=>{const h=await fixture({hold:true,deadlineMs:20});await h.work;assert.match(h.root.textContent,/could not be verified/);h.release();await new Promise(r=>setImmediate(r));assert.equal(h.root.querySelector('table'),null);assert.equal(h.calls.length,1);});
test('auth deadline cannot dispatch a late server request',async()=>{const h=await fixture({holdAuth:true,deadlineMs:20});await h.work;h.release();await new Promise(r=>setImmediate(r));assert.equal(h.calls.length,0);assert.equal(h.root.querySelector('table'),null);});
