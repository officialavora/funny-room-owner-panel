const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/../app.js','utf8');
const section=s.slice(s.indexOf('async function openMyAgencyHost'),s.indexOf('function openAction'));
assert(section.length>1000);
function setup({founder=true,sessionChange=false,invalidResult=false}={}){
 let n=0,refresh=0;const calls=[],messages=[];
 const ui=Object.fromEntries(['#dialogTitle','#dialogFields','#dialogSubmit','#actionDialog','#my-agency-id','#my-agency-name'].map(s=>[s,{}]));
 ui['#actionDialog']={showModal(){},close(){}};ui['#my-agency-id'].value='100000';ui['#my-agency-name'].value='Testing';
 const ctx=vm.createContext({authority:{is_founder:founder},actionInFlight:false,page:'organizations',navigationRevision:9,dialogRevision:0,
  $:s=>ui[s],toast:m=>messages.push(m),go:async()=>{refresh++},
  supabase:{auth:{getUser:async()=>({data:{user:{id:sessionChange&&++n>1?'another':'founder-fixture'}}})}},
  rpc:async(fn,args)=>{calls.push([fn,args]);return {agency_id:'00000000-0000-0000-0000-000000000100',public_id:100000,name:'Testing',host:!invalidResult,created:true}}});
 vm.runInContext(section,ctx);return {ctx,ui,calls,messages,get refresh(){return refresh;}};
}
(async()=>{
 const a=setup();await vm.runInContext('openMyAgencyHost()',a.ctx);await a.ui['#dialogSubmit'].onclick();
 const [fn,args]=a.calls[0];assert.equal(fn,'owner_create_own_agency_as_host_v1');assert.equal(args.p_public_id,100000);assert.equal(args.p_name,'Testing');assert.equal(a.refresh,1);
 const b=setup({founder:false});await vm.runInContext('openMyAgencyHost()',b.ctx);assert.equal(b.ui['#dialogSubmit'].onclick,undefined);
 const c=setup({sessionChange:true});await vm.runInContext('openMyAgencyHost()',c.ctx);await c.ui['#dialogSubmit'].onclick();assert.equal(c.calls.length,0);
 const e=setup({invalidResult:true});await vm.runInContext('openMyAgencyHost()',e.ctx);await e.ui['#dialogSubmit'].onclick();assert.equal(e.refresh,0);assert.match(e.messages.join(' '),/Check Agency/);
 console.log('PASS: protected Founder action, ID and name, current account check, confirmed Agency and Host receipt required');
})().catch(e=>{console.error(e);process.exitCode=1});
