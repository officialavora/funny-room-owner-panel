const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{test}=require('node:test');
const modulePromise=import(pathToFileURL(path.resolve(__dirname,'../panel-read.js')).href);
test('actual page helper settles when a transport ignores abort, with one request and no retry',async()=>{
 const {readPanelData}=await modulePromise;let expire,cleared=false,calls=0,signal;
 const work=readPanelData({rpc(){calls++;return{abortSignal(s){signal=s;return new Promise(()=>{})}}}},'owner_ops_dashboard',{}, {setTimer(fn){expire=fn;return 1},clearTimer(id){assert.equal(id,1);cleared=true}});
 await Promise.resolve();expire();await assert.rejects(work,e=>e.code==='OWNER_PAGE_READ_TIMEOUT');assert.equal(calls,1);assert(signal.aborted);assert(cleared);
});
test('successful reads preserve exact data and clear deadline without aborting',async()=>{
 const {readPanelData}=await modulePromise;const data={amount:'9007199254740993'};let cleared=false,signal;
 const out=await readPanelData({rpc:(name,args)=>{assert.equal(name,'staff_list_users_v2');assert.deepEqual(args,{p_limit:50});return{abortSignal(s){signal=s;return Promise.resolve({data})}}}},'staff_list_users_v2',{p_limit:50},{setTimer(){return 1},clearTimer(id){assert.equal(id,1);cleared=true}});
 assert.equal(out,data);assert(!signal.aborted);assert(cleared);
});
test('errors, synchronous throws and malformed replies settle and clear deadline',async()=>{
 const {readPanelData}=await modulePromise;
 for(const response of [{error:Error('Denied')},undefined,{}]){let cleared=false;await assert.rejects(readPanelData({rpc:()=>response},'owner_ops_dashboard',{}, {setTimer(){return 1},clearTimer(){cleared=true}}));assert(cleared)}
 let cleared=false;await assert.rejects(readPanelData({rpc(){throw Error('Builder failed')}},'owner_ops_dashboard',{}, {setTimer(){return 1},clearTimer(){cleared=true}}),/Builder failed/);assert(cleared);
});
test('mutation endpoints and invalid deadlines are rejected before any dispatch',async()=>{
 const {readPanelData}=await modulePromise;const client={rpc(){throw Error('Unexpected RPC')}};
 for(const name of ['owner_adjust_wallet_asset','owner_review_settlement','owner_set_runtime_flag','unknown'])await assert.rejects(readPanelData(client,name),/Unsupported page read/);
 for(const timeoutMs of [0,15001,NaN,1.5])await assert.rejects(readPanelData(client,'owner_ops_dashboard',{}, {timeoutMs}),/Invalid read deadline/);
});
test('a retired page cannot start a queued read after navigation or sign-out',async()=>{
 const {readPanelData}=await modulePromise;let current=true,calls=0;
 const work=readPanelData({rpc(){calls++;return{data:[]}}},'owner_ops_dashboard',{}, {isCurrent:()=>current});current=false;
 await assert.rejects(work,e=>e.code==='OWNER_PAGE_READ_RETIRED');assert.equal(calls,0);
});
test('a response from a retired page cannot be returned to the next account or page',async()=>{
 const {readPanelData}=await modulePromise;let current=true,release;
 const work=readPanelData({rpc(){return new Promise(r=>release=r)}},'owner_ops_dashboard',{}, {isCurrent:()=>current});await Promise.resolve();current=false;release({data:{private:'old-account'}});
 await assert.rejects(work,e=>e.code==='OWNER_PAGE_READ_RETIRED');
});
test('all actual page call sites use the bounded read allowlist and mutation dispatch remains separate',async()=>{
 const {PAGE_READ_RPCS}=await modulePromise,s=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8'),pages=s.slice(s.indexOf('const PAGES='),s.indexOf('const ACTIONS='));
 const names=[...pages.matchAll(/pageRead\('([^']+)'/g)].map(x=>x[1]);assert.equal(new Set(names).size,15);for(const name of names)assert(PAGE_READ_RPCS.includes(name),name);const direct=[...pages.matchAll(/\brpc\(/g)];assert.equal(direct.length,1,'Only the explicit reward presentation RPC bridge is allowed');const match=pages.match(/const callPresentation=async\(name,args=\{\}\)=>\{if\(!([^;]+)\.includes\(name\)\)throw Error\('Unsupported reward presentation action'\);([\s\S]*?)\};void import\('\.\/rewardPresentationOwnerV2/);assert.ok(match,'explicit action allowlist');const allowed=JSON.parse(match[1]);assert.deepEqual(allowed,["owner_banner_workspace_list_v1","owner_list_reward_presentation_categories_v2","owner_load_props_v169","owner_load_reward_presentation_fields_v1","owner_publish_reward_presentation_field_v2","owner_publish_reward_presentation_order_v2","owner_publish_reward_presentation_slot_v2","owner_save_reward_presentation_field_v1","owner_save_reward_presentation_slot_v2"]);const v2=fs.readFileSync(path.resolve(__dirname,'../rewardPresentationOwnerV2.mjs'),'utf8');assert.deepEqual([...new Set([...v2.matchAll(/\bcall\('([^']+)'/g)].map(m=>m[1]))].sort(),allowed);assert.match(match[2],/if\(!pc\(\)\)throw Error\('Owner view changed'\)/);assert.match(match[2],/before\.error\|\|before\.data\?\.session\?\.user\?\.id!==ta\|\|!pc\(\)/);assert.match(match[2],/const result=await supabase\.rpc\(name,args\);const after=await supabase\.auth\.getSession\(\)/);assert.match(match[2],/!pc\(\)\|\|after\.error\|\|after\.data\?\.session\?\.user\?\.id!==ta\|\|result\.error/);
 assert(s.includes('await rpc(a.rpc,args)'));assert(s.includes('async function rpc(name,args={}){let{data,error}=await supabase.rpc(name,args);if(error)throw error;return data}'));
 assert.equal(PAGE_READ_RPCS.length,18);for(const name of ['current_staff_access','current_authority_contexts'])assert(s.includes("pageRead('"+name+"')"));
});
test('actual bootstrap failure signs out only the Owner web session, never all user devices',async()=>{
 const vm=require('node:vm'),s=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8');
 const start=s.indexOf('async function boot(){'),end=s.indexOf('\nfunction showLogin()',start);assert(start>=0&&end>start);
 const signouts=[];let cleared=false;
 const context={bootRevision:0,activeSessionUser:null,supabase:{auth:{getSession:async()=>({data:{session:{user:{id:'synthetic-owner'}}}}),signOut:async args=>signouts.push(args)}},pageRead:async()=>{throw Error('Synthetic backend unavailable')},toast(){},showLogin(){cleared=true}};
 vm.createContext(context);vm.runInContext(s.slice(start,end)+'\nthis.run=boot;',context);await context.run();
 assert.equal(signouts.length,1);assert.deepEqual(JSON.parse(JSON.stringify(signouts[0])),{scope:'local'});assert(cleared);
});

test('ban history helper is covered outside the PAGES object',async()=>{const {PAGE_READ_RPCS,readPanelData}=await modulePromise;assert(PAGE_READ_RPCS.includes('owner_ban_history_v1'));let called=false;await readPanelData({rpc(name,args){called=true;assert.equal(name,'owner_ban_history_v1');assert.deepEqual(args,{p_limit:300});return {data:[]}}},'owner_ban_history_v1',{p_limit:300});assert(called);});

