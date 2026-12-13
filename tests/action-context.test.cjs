const {prepareOwnerApp}=require('./owner-app-fixture.cjs');
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {test:nodeTest} = require('node:test');
const test=(name,fn)=>nodeTest(name,{timeout:1500},fn);
const source = fs.readFileSync(process.env.ACTION_APP || __dirname + '/../app.js', 'utf8');
function harness() {
  const nodes = new Map(), calls = [], pending = [], logs = [];
  let fields = [], authChanged;
  const node = key => {
    if (!nodes.has(key)) nodes.set(key, {innerHTML:'', textContent:'', disabled:false, style:{}, classList:{add(){},remove(){},toggle(){}}, close(){this.open=false}, showModal(){this.open=true}});
    return nodes.get(key);
  };
  const client = {rpc(name,args){calls.push({name,args});return new Promise(resolve=>pending.push(resolve))}, auth:{onAuthStateChange(fn){authChanged=fn}, getSession:async()=>({data:{session:null}})}};
  const context = vm.createContext({AbortController,clearTimeout(){},createClient:()=>client, createRememberStorage:()=>({storage:{}}), setupLoginControls:()=>()=>{}, document:{querySelector:node,querySelectorAll:key=>key==='[data-field]'?fields:[]}, crypto:{randomUUID:()=> 'synthetic'}, setTimeout(){}, console:{info(...args){logs.push(args)}}, location:{origin:'https://owner.invalid',pathname:'/'}});
  vm.runInContext(fs.readFileSync(__dirname+'/../panel-read.js','utf8').replace(/^export /gm,''),context);vm.runInContext(prepareOwnerApp(source).replace(/;boot\(\);\s*$/,';'),context);
  const run = code=>vm.runInContext(code,context);
  return {node,calls,pending,logs,run,auth:(...args)=>authChanged(...args), fields(amount='7'){fields=[{type:'number',value:'42',dataset:{field:'p_public_id'}},{type:'select-one',value:'coins',dataset:{field:'p_asset'}},{type:'number',value:amount,dataset:{field:'p_amount'}},{type:'text',value:'Synthetic test',dataset:{field:'p_note'}}]}, open(){run("openAction('walletAdjust')");this.fields();return node('#dialogSubmit').onclick}};
}
test('navigation closes the dialog and a saved old Submit cannot call a different page',async()=>{
  const h=harness(),submit=h.open();
  h.run('PAGES.contextTest=async()=>{}');await h.run("go('contextTest')");
  assert.equal(h.node('#actionDialog').open,false);await submit();assert.equal(h.calls.length,0);
});
test('a pending result after navigation cannot display success or an old error',async()=>{
  for(const error of [null,{message:'Synthetic timeout'}]){
    const h=harness(),submit=h.open(),request=submit();
    h.run('PAGES.contextTest=async()=>{}');await h.run("go('contextTest')");
    h.pending.shift()({data:{},error});await request;
    assert.equal(h.node('#toast').textContent,'');assert.equal(h.logs.length,0);
  }
});
test('uncertain submission stays disabled and a saved callback cannot submit twice',async()=>{
  const h=harness(),submit=h.open(),request=submit();
  h.pending.shift()({data:null,error:{message:'Synthetic lost response'}});await request;
  assert.match(h.node('#toast').textContent,/outcome not confirmed/);
  assert.equal(h.node('#dialogSubmit').disabled,true);await submit();assert.equal(h.calls.length,1);
});
test('invalid input can be corrected without sending an earlier request',async()=>{
  const h=harness(),submit=h.open();h.fields('1.5');await submit();assert.equal(h.calls.length,0);
  assert.equal(h.node('#dialogSubmit').disabled,false);h.fields();const request=submit();
  h.run('showLogin()');h.pending.shift()({data:{},error:null});await request;assert.equal(h.calls.length,1);
});
test('account replacement clears authority and retires an old action before the new boot',async()=>{
  const h=harness(),submit=h.open();h.run("activeSessionUser='synthetic-first';authority={is_founder:true}");
  h.auth('SIGNED_IN',{user:{id:'synthetic-second'}});await submit();await Promise.resolve();
  assert.equal(h.calls.length,0);assert.equal(h.node('#actionDialog').open,false);
  assert.equal(h.run('authority.is_founder'),undefined);
});
test('same-user token refresh preserves the current dialog',async()=>{
  const h=harness(),submit=h.open();h.run("activeSessionUser='synthetic-first'");
  h.auth('TOKEN_REFRESHED',{user:{id:'synthetic-first'}});assert.equal(h.node('#actionDialog').open,true);
  const request=submit();assert.equal(h.calls.length,1);h.run('showLogin()');h.pending.shift()({data:{},error:null});await request;
});
test('a completed mutation does not print its private result in the browser console',async()=>{
  const h=harness(),submit=h.open();h.run('PAGES.overview=async()=>{}');const request=submit();
  h.pending.shift()({data:{synthetic_private_receipt:'not a real receipt'},error:null});await request;
  assert.equal(h.logs.length,0);assert.equal(h.calls.length,1);
});
test('Room Control matches both verified server definitions and the existing native Inspector',()=>{
  const h=harness();
  // Read-only catalog check, 11 Dec 2026: identical Live/Stage function MD5
  // 1d245cfcb1c9f780b4edbb28bdbe3703. No server mutation is executed here.
  const options=JSON.parse(h.run("JSON.stringify(ACTIONS.roomAction.fields.find(x=>x[0]==='p_action')[3].split(','))"));
  assert.deepEqual(options,['lock','unlock','mute','unmute','drop_seat','kick','clear_chat']);
  assert.equal(h.run('ACTIONS.roomAction.optionLabels.kick'),'Block member for 24 hours');
  assert.equal(h.run('ACTIONS.roomAction.rpc'),'owner_room_action');
});
test('tampered dropdown value is rejected before any server call',async()=>{
  const h=harness(),submit=h.open();
  h.run("ACTIONS.walletAdjust.fields.find(x=>x[0]==='p_asset')[3]='diamonds'");
  await submit();assert.equal(h.calls.length,0);
  assert.match(h.node('#toast').textContent,/Unsupported action selection/);
});
