const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../app.js','utf8');
const a=source.indexOf('function parseDiamondSnapshot('),b=source.indexOf('function openAction(',a);
assert(a>0&&b>a);
assert(source.includes("authority.is_founder?module('⇄','Diamond → Coin exchange'"));
function context({founder=true,drift=false,badReadback=false,changedActor=false}={}){
 let nr=0,auth=0,closed=0;
 const calls=[],alerts=[];
 const ui=Object.fromEntries(['#dialogTitle','#dialogFields','#dialogSubmit','#actionDialog','#diamond-exchange-percent'].map(k=>[k,{}]));
 ui['#actionDialog']={showModal(){},close(){closed++}};
 ui['#diamond-exchange-percent'].value='20';
 const base={rate_bps:1000,minimum_diamonds:10,rate_percent:10};
 const ctx=vm.createContext({authority:{is_founder:founder},actionInFlight:false,page:'finance',navigationRevision:1,dialogRevision:0,
  $:s=>ui[s],supabase:{auth:{getUser:async()=>({data:{user:{id:changedActor&&++auth>=2?'not-owner':'owner-fixture'}}})}},
  toast:m=>alerts.push(m),go:async()=>{},rpc:async(name,args)=>{
    calls.push([name,args]);
    if(name==='get_diamond_exchange_policy'){
     nr++;
     if(drift&&nr===2)return {...base,minimum_diamonds:12};
     if(nr===3&&!badReadback)return {...base,rate_bps:2000,rate_percent:20};
     return base;
    }
    assert.equal(name,'owner_update_diamond_exchange_policy');
    assert.equal(args.p_rate_percent,20);assert.equal(args.p_minimum_diamonds,10);
    return {...base,rate_bps:2000,rate_percent:20};
  }});
 vm.runInContext(source.slice(a,b),ctx);
 return {ui,ctx,calls,alerts,get closed(){return closed;}};
}
(async()=>{
 const yes=context();
 assert.equal(vm.runInContext("parseDiamondRate('20.01')",yes.ctx),2001);
 for(const bad of ["''","'20.001'","'101'","'0'","'Infinity'"])assert.equal(vm.runInContext('parseDiamondRate('+bad+')',yes.ctx),null);
 await vm.runInContext('openDiamondExchange()',yes.ctx);await yes.ui['#dialogSubmit'].onclick();
 assert.equal(yes.closed,1);assert.equal(yes.calls.filter(x=>x[0].startsWith('owner_update')).length,1);
 assert.match(yes.alerts.join(' '),/saved: 20%/);
 const no=context({founder:false});await vm.runInContext('openDiamondExchange()',no.ctx);assert.equal(no.calls.length,0);
 for(const setup of [{drift:true},{changedActor:true},{badReadback:true}]){
  const c=context(setup);await vm.runInContext('openDiamondExchange()',c.ctx);await c.ui['#dialogSubmit'].onclick();
  assert.equal(c.closed,0);assert.equal(c.calls.filter(x=>x[0].startsWith('owner_update')).length,setup.badReadback?1:0);
  assert.equal(c.alerts.some(s=>s.includes('saved:')),false);
 }
 console.log('PASS: Founder-only UI, 20% preserves minimum, stale change/account blocks, verified readback required.');
})().catch(e=>{console.error(e);process.exitCode=1});
