import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const salary=read('salary-policy.js'),app=read('app.js'),index=read('index.html');
const oldMount=" firstCommission=mountFirstCommissionControls({anchor:q('staffPayrollTerms').closest('fieldset'),rpc,live,environment:environment.toLowerCase(),isPageBusy:()=>busy||uncertain});";
const newMount=" firstCommission=mountFirstCommissionControls({anchor:q('staffPayrollTerms')?.closest('fieldset')||q('salaryCatalogueSave').closest('fieldset'),rpc,live,environment:environment.toLowerCase(),isPageBusy:()=>busy||uncertain});";
const newChunk=" // Agency/BD commission controls are lane-neutral; the fixed staff workspace remains Production-only.\n"+newMount+"\n";
test('exact predecessor reconstruction and cache continuity',()=>{
 assert.equal(hash(salary),'1d26271909554436e9d6d48b0b61920cd3cb3889');
 const prev=salary.replace(newChunk,'').replace(" const staffInputs=['staffPayrollRole',",oldMount+"\n const staffInputs=['staffPayrollRole',");
 assert.equal(hash(prev),'903ec56d2ec4c8e3c8f8455becf873bae3063df0');
 // Invert only the subsequent exact Agency/Withdrawal cache-tag changes, then retain the original predecessor proof.
 assert.equal(hash(app),'6c5104510034420ed9ecdd366081e01b63f2f7d3');
 assert.equal(app.split('usd-finance.js?v=20261225-withdrawal-runtime-07f64b56d839').length-1,2);
 const beforeRuntimeApp=app.split('usd-finance.js?v=20261225-withdrawal-runtime-07f64b56d839').join('usd-finance.js?v=20261225-withdrawal-expiry-ad7e5a683597');
 assert.equal(hash(beforeRuntimeApp),'c98c279324fced52ae2e82150058f52a0b32e0ad');
 const agencyFamilyOverlay=[["((panelTarget.stage===true&&di==='https://supaxsiylqysvzutwjrw.supabase.co')||(panelTarget.stage===false&&di==='https://zspcgyhchaqpiyujyxqp.supabase.co'))){const agency=gr.ownerDocument.createElement('button');agency.type='button';agency.className='btn';agency.textContent='Agency · flat held reward plan';agency.onclick=()=>{if(dl()","panelTarget.stage===true&&di==='https://supaxsiylqysvzutwjrw.supabase.co'){const agency=gr.ownerDocument.createElement('button');agency.type='button';agency.className='btn';agency.textContent='Agency · flat held reward plan';agency.onclick=()=>{if(dl()&&panelTarget.stage===true"],["20261225-agency-family-held-b48a3c8290c7').then(({showCampaignTimingControls})=>{if(tc())return showCampaignTimingControls({root:timing,client:supabase,actor:ta,origin:to,isCurrent:tc,focusProgram:(stageHeld||prodExisting)","633c5b748c4b').then(({showCampaignTimingControls})=>{if(tc())return showCampaignTimingControls({root:timing,client:supabase,actor:ta,origin:to,isCurrent:tc,focusProgram:stageHeld"]];
 let beforeAgencyFamilyApp=beforeRuntimeApp;
 for(const [from,to] of agencyFamilyOverlay){assert.equal(beforeAgencyFamilyApp.split(from).length-1,1);beforeAgencyFamilyApp=beforeAgencyFamilyApp.replace(from,()=>to);}
 assert.equal(hash(beforeAgencyFamilyApp),'b4e143d8b37e857f42d2c5c1b0624d61457c7faf');
 assert.equal(beforeAgencyFamilyApp.split('owner-weekly-star-reservation-held.mjs?v=20261225-score-held-53e79802731c').length-1,1);
 const preWeeklyApp=beforeAgencyFamilyApp.replace('owner-weekly-star-reservation-held.mjs?v=20261225-score-held-53e79802731c','owner-weekly-star-reservation-held.mjs?v=20261225-held-865145c9f559');
 assert.equal(hash(preWeeklyApp),'abd8c6eec4776bdf960af7f34a1bb56738afb26a');
 const priorMount=" if(panelTarget.stage===false&&panelTarget.url==='https://zspcgyhchaqpiyujyxqp.supabase.co'&&current()){const dr=$('#content').ownerDocument.createElement('div');dr.id='company-recurring-window-draft';$('#usd-withdrawal-root').after(dr);const co=panelTarget.url,dc=()=>dr.isConnected&&current()&&panelTarget.stage===false&&panelTarget.url===co;import('./owner-company-recurring-window-draft.mjs?v=20261225-held-cf35c5bd91ef').then(({mountRecurringCompanyDraft,createRecurringDraftApi})=>{if(dc())mountRecurringCompanyDraft(dr,{environment:'production',api:createRecurringDraftApi({client:supabase,actorId:actor,origin:co,environment:'production',isCurrent:dc}),isCurrent:dc});}).catch(()=>{if(dc())dr.textContent='Production recurring draft controls unavailable. Existing withdrawal rule unchanged.';});}\n";
 assert.equal(preWeeklyApp.split(priorMount).length-1,1);
 const priorApp=preWeeklyApp.replace(priorMount,'').replace('owner-company-recurring-window-draft.mjs?v=20261225-held-cf35c5bd91ef','owner-company-recurring-window-draft.mjs?v=20261225-held-10012d2a3e8d');
 assert.equal(hash(priorApp),'d4ea2a15d916919d60459142c0610796c81b87fe');
 assert.equal(hash(index),'af9232d0268e8de9507622a5482ccba962682bf7');
 assert.equal(index.split('app.js?v=20261225-production-invite-recharge-held-6c5104510034').length-1,1);
 const beforeRuntimeIndex=index.replace('app.js?v=20261225-production-invite-recharge-held-6c5104510034','app.js?v=20261225-production-invite-recharge-held-c98c279324fc');
 assert.equal(hash(beforeRuntimeIndex),'e2a33f98caf6d7fa59949f84cdef795d3c80115b');
 assert.equal(beforeRuntimeIndex.split('app.js?v=20261225-production-invite-recharge-held-c98c279324fc').length-1,1);
 const beforeAgencyFamilyIndex=beforeRuntimeIndex.replace('app.js?v=20261225-production-invite-recharge-held-c98c279324fc','app.js?v=20261225-production-invite-recharge-held-b4e143d8b37e');
 assert.equal(hash(beforeAgencyFamilyIndex),'c337eeac36f44d99d0e5ef7a0462bcf0365c802b');
 assert.equal(beforeAgencyFamilyIndex.split('app.js?v=20261225-production-invite-recharge-held-b4e143d8b37e').length-1,1);
 const preWeeklyIndex=beforeAgencyFamilyIndex.replace('app.js?v=20261225-production-invite-recharge-held-b4e143d8b37e','app.js?v=20261225-production-invite-recharge-held-abd8c6eec477');
 assert.equal(hash(preWeeklyIndex),'ce8b91c89964f5d58f473f0830c7cbc9a77d1cae');
 assert.equal(preWeeklyIndex.split('app.js?v=20261225-production-invite-recharge-held-abd8c6eec477').length-1,1);
 const priorIndex=preWeeklyIndex.replace('app.js?v=20261225-production-invite-recharge-held-abd8c6eec477','app.js?v=20261225-production-invite-recharge-held-d4ea2a15d916');
 assert.equal(hash(priorIndex),'07b0784b88cf34d07bf8287531d78329e9076b8d');
 const restore=(source,from,to,count)=>{assert.equal(source.split(from).length-1,count);return source.split(from).join(to);};
 const previousApp=restore(restore(restore(priorApp,'./campaign-timing-controls.mjs?v=20261225-agency-stage-tracking-c9dc7d796340','./campaign-timing-controls.mjs?v=20261225-user-event-held-8f467ba2f46a',1),'./usd-finance.js?v=20261225-withdrawal-expiry-ad7e5a683597','./usd-finance.js?v=20261222-withdrawal-6809a37c1c95',2),'./merchant-resolution.mjs?v=20261225-expiry-7d485bf3493c','./merchant-resolution.mjs?v=20261220',1);
 const previousIndex=restore(priorIndex,'app.js?v=20261225-production-invite-recharge-held-d4ea2a15d916','app.js?v=20261225-production-invite-recharge-held-45ce239a121f',1);
 assert.equal(hash(previousApp),'45ce239a121f598c51a468c518e3a4a83c074b87');
 assert.equal(hash(previousIndex),'12d691325bb41061f043c57735a5622edde6bd4b');
 assert.equal(hash(previousApp.replace('salary-policy.js?v=20261225-production-invite-recharge-held-1d2627190955','salary-policy.js?v=20261225-production-invite-recharge-held-903ec56d2ec4')),'9d59cd650e7c74c627d76647e532a802807318d9');
 assert.equal(hash(previousIndex.replace('app.js?v=20261225-production-invite-recharge-held-45ce239a121f','app.js?v=20261225-production-invite-recharge-held-9d59cd650e7c')),'911161a4c534d22ad49de6bfc6eafbaf6387f2e7');
 assert.equal(salary.split('firstCommission=mountFirstCommissionControls').length,2);
 assert.ok(salary.includes(" }\n"+newChunk+' await load();\n}'));
 assert.ok(salary.includes("if(origin==='https://zspcgyhchaqpiyujyxqp.supabase.co'){\n const staffKeys="));
 assert.match(salary,/anchor\.parentElement\?\.querySelector\('#firstCommissionPolicyControls'\)/);
});
for(const env of ['Staging','Production'])test(env+' uses correct anchored mount, same RPC/live and busy semantics',()=>{
 const catalogue={name:'catalogue'},staff={name:'staff'}, rpc=()=>{throw Error('no request')},live=()=>true;const calls=[];
 const q=id=>id==='staffPayrollTerms'?(env==='Production'?{closest:selector=>{assert.equal(selector,'fieldset');return staff}}:null):id==='salaryCatalogueSave'?{closest:selector=>{assert.equal(selector,'fieldset');return catalogue}}:null;
 const run=new Function('q','rpc','live','environment','mountFirstCommissionControls','busy','uncertain','let firstCommission;'+newMount+'return firstCommission;');
 for(const [busy,uncertain] of [[false,false],[true,false],[false,true]]) {
  const result=run(q,rpc,live,env,x=>{calls.push(x);return x;},busy,uncertain);
  assert.equal(result.anchor,env==='Production'?staff:catalogue);assert.equal(result.environment,env.toLowerCase());assert.equal(result.rpc,rpc);assert.equal(result.live,live);assert.equal(result.isPageBusy(),busy||uncertain);
 }
 assert.equal(calls.length,3);
});
