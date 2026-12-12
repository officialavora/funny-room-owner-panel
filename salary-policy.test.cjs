const fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const src=fs.readFileSync(__dirname+'/salary-policy.js','utf8');
 const mod=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 const program={id:'program-1',country_scope:'*',cycle:'monthly',timezone:'Asia/Riyadh',effective_at:'2026-10-01T00:00:00Z',active:true,policy:{tiers:[{n:1,target:5000000,host_usd:2.5,agent_usd:.5}],time_requirement_enabled:false}};
 function fixture(){
  let connected=true,actor='owner',calls=[],bdVersions=[],catalogueRevision=1,scheduleRevision=0,scheduleDrafts=[],usdRoutePolicy={revision:0,enabled:false,coins_per_usd:1000000,bonus_bps:0,min_amount_minor:100,max_amount_minor:900000000000000},catalogueDraft={scope:'*',timezone:'Asia/Riyadh',cycle:'instant',tiers:[{target:'5000000',hostCents:'250'}],staff:[{key:'bd',rateBps:500,qualifiedBaseMinimumCents:'30000'}],agencyRateBps:2000,agencyReleaseMinimumCents:'0',normalGiftTargetBps:10000,luckyGiftTargetBps:1000};
  const controls=new Map(),root={isConnected:true,innerHTML:'',querySelector(selector){if(!controls.has(selector))controls.set(selector,{value:'',checked:false,disabled:false,textContent:'',children:[],replaceChildren(){this.children=[]},append(x){this.children.push(x)}});return controls.get(selector)}};
  const client={auth:{getSession:async()=>({data:{session:{user:{id:actor},access_token:'synthetic-'+actor}}})},rpc(name,args={}){
   return {setHeader:async(key,value)=>{
    assert.equal(key,'Authorization');assert(value.startsWith('Bearer synthetic-'));calls.push({name,args});
    if(name==='owner_salary_programs_v1'&&!args.p_policy)return {data:[program]};
    if(name==='owner_salary_auto_release_v1')return {data:{enabled:false,interval_minutes:5,completed:0,errors:0}};
    if(name==='owner_host_agency_salary_policy_v1')return {data:{enabled:true,versions:[{effective_month:'2026-12-01',policy:{tiers:[{target:5000000,host_usd:2.5,agent_usd:.5}]}}]}};
    if(name==='owner_load_salary_catalogue_draft_v1')return {data:{revision:catalogueRevision,draft:catalogueDraft,payable:false,catalogue:{}}};
    if(name==='owner_save_salary_catalogue_draft_v1'){catalogueRevision++;catalogueDraft=args.p_draft;return {data:{revision:catalogueRevision,draft:catalogueDraft,payable:false,catalogue:{}}};}
    if(name==='owner_read_usd_salary_schedule_drafts_v2')return {data:{scope:'staging_drafts',drafts:scheduleDrafts,activates_payroll:false}};
    if(name==='owner_load_usd_merchant_withdrawal_policy_v1')return {data:usdRoutePolicy};
    if(name==='owner_update_usd_merchant_withdrawal_policy_v1'){assert.equal(args.p_expected_revision,usdRoutePolicy.revision);usdRoutePolicy={...usdRoutePolicy,revision:usdRoutePolicy.revision+1,enabled:args.p_enabled,coins_per_usd:Number(args.p_coins_per_usd),bonus_bps:args.p_bonus_bps,min_amount_minor:Number(args.p_min_amount_minor),max_amount_minor:Number(args.p_max_amount_minor)};return {data:usdRoutePolicy};}
    if(name==='owner_save_usd_salary_schedule_draft_v2'){scheduleRevision++;scheduleDrafts=[{scope:args.p_scope,revision:scheduleRevision,cadence:args.p_cadence,requested_enabled:args.p_requested_enabled,removed:args.p_remove,starts_at:args.p_starts_at,time_zone:args.p_time_zone,host_target_units:args.p_host_target_units,host_salary_minor:args.p_host_salary_minor}];return {data:{scope:args.p_scope,revision:scheduleRevision,draft_saved:true,removed:args.p_remove,activates_payroll:false}};}
    if(name==='owner_preview_usd_salary_schedule_v2')return {data:{scope:'staging_preview',activates_payroll:false,result:'draft_match'}};
    if(name==='owner_bd_commission_policy_v1'){
     if(args.p_policy){bdVersions=[{effective_month:args.p_month,version:args.p_expected_version+1,policy:args.p_policy}];return {data:{versions:bdVersions,template:{rate_percent:5,minimum_usd:300,minimum_basis:'agency_commission',commission_source:'earned_before_minimum',enabled:false}}};}
     return {data:{versions:bdVersions,template:{rate_percent:5,minimum_usd:300,minimum_basis:'agency_commission',commission_source:'earned_before_minimum',enabled:false}}};
    }
    return {data:{enabled:true}};
   }};
  }};
  return {root,calls,run:()=>mod.showSalaryPolicy({root,client,isCurrent:()=>connected,toast(){}}),setConnected:v=>connected=v,setActor:v=>actor=v,q:id=>root.querySelector('#'+id)};
 }
 global.document={createElement:()=>({})};let checks=0;
 let h=fixture();await h.run();
 assert(h.q('salaryCurrentPolicy').textContent.includes('5,000,000 eligible coins = Host $2.50'));
 assert.equal(h.q('usdMerchantRate').value,'1000000');assert.equal(h.q('usdMerchantEnabled').checked,false);assert.equal(h.q('usdMerchantSave').disabled,false);checks++;
 h.q('usdMerchantEnabled').checked=true;h.q('usdMerchantRate').value='1000000';h.q('usdMerchantBonus').value='10.00';h.q('usdMerchantMin').value='2.50';h.q('usdMerchantMax').value='30.00';h.q('usdMerchantReason').value='Enable reviewed USD coin route';await h.q('usdMerchantSave').onclick();
 const savedUsdRoute=h.calls.find(x=>x.name==='owner_update_usd_merchant_withdrawal_policy_v1');assert(savedUsdRoute);assert.equal(savedUsdRoute.args.p_expected_revision,0);assert.equal(savedUsdRoute.args.p_enabled,true);assert.equal(savedUsdRoute.args.p_coins_per_usd,'1000000');assert.equal(savedUsdRoute.args.p_bonus_bps,1000);assert.equal(savedUsdRoute.args.p_min_amount_minor,'250');assert.equal(savedUsdRoute.args.p_max_amount_minor,'3000');assert.equal(savedUsdRoute.args.p_reason,'Enable reviewed USD coin route');assert(h.q('usdMerchantStatus').textContent.includes('revision 1'));checks++;
 assert.equal(h.q('salaryAuto').disabled,true);assert.equal(h.q('salaryAuto').onclick,null);assert(h.q('salaryAuto').textContent.includes('OFF (locked)'));checks++;
 assert(h.q('salaryCatalogueStatus').textContent.includes('draft-only'));assert.equal(JSON.parse(h.q('salaryCatalogueDraft').value).staff[0].key,'bd');h.q('salaryCatalogueDraft').value=JSON.stringify({...JSON.parse(h.q('salaryCatalogueDraft').value),staff:[{key:'manager',rateBps:30,qualifiedBaseMinimumCents:'1000'}]});h.q('salaryCatalogueReason').value='Prepare future manager USD rule';await h.q('salaryCatalogueSave').onclick();const savedCatalogue=h.calls.find(x=>x.name==='owner_save_salary_catalogue_draft_v1');assert(savedCatalogue);assert.equal(savedCatalogue.args.p_expected_revision,1);assert.equal(savedCatalogue.args.p_draft.staff[0].key,'manager');assert.equal(savedCatalogue.args.p_reason,'Prepare future manager USD rule');checks++;
 h.q('usdScheduleScope').value='US';h.q('usdScheduleCadence').value='weekly';h.q('usdScheduleEnabled').checked=true;h.q('usdScheduleStarts').value='2027-01-01T00:00';h.q('usdScheduleZone').value='Asia/Riyadh';h.q('usdScheduleTarget').value='5000000';h.q('usdScheduleSalary').value='250';h.q('usdScheduleReason').value='Stage future host USD schedule';await h.q('usdScheduleSave').onclick();const savedSchedule=h.calls.find(x=>x.name==='owner_save_usd_salary_schedule_draft_v2'&&!x.args.p_remove);assert(savedSchedule);assert.equal(savedSchedule.args.p_scope,'US');assert.equal(savedSchedule.args.p_expected,0);assert.equal(savedSchedule.args.p_cadence,'weekly');assert.equal(savedSchedule.args.p_host_target_units,5000000);assert.equal(savedSchedule.args.p_host_salary_minor,250);assert.equal(savedSchedule.args.p_requested_enabled,true);assert.equal(savedSchedule.args.p_starts_at,'2026-12-31T21:00:00.000Z');assert.equal(h.q('usdScheduleRemove').disabled,false);assert(h.q('usdScheduleStatus').textContent.includes('draft only'));checks++;await h.q('usdSchedulePreview').onclick();assert(h.q('usdScheduleStatus').textContent.includes('Draft preview only'));assert.equal(h.calls.find(x=>x.name==='owner_preview_usd_salary_schedule_v2').args.p_country,'US');checks++;h.q('usdScheduleReason').value='Remove future draft schedule';await h.q('usdScheduleRemove').onclick();const removedSchedule=h.calls.find(x=>x.name==='owner_save_usd_salary_schedule_draft_v2'&&x.args.p_remove);assert(removedSchedule);assert.equal(removedSchedule.args.p_expected,1);assert.equal(removedSchedule.args.p_cadence,null);checks++;
 h.q('salaryDate').value='2027-01-01';h.q('salaryTimeEnabled').checked=true;h.q('salaryTimeMode').value='daily_minimum';h.q('salaryMinDays').value='15';h.q('salaryMinDayMinutes').value='120';h.q('salaryMinTotalMinutes').value='0';
 await h.q('salarySave').onclick();
 const savedSalary=h.calls.find(x=>x.name==='owner_salary_programs_v1'&&x.args.p_policy);
 assert(savedSalary);assert.equal(savedSalary.args.p_effective_date,'2027-01-01');assert.equal(savedSalary.args.p_policy.attendance_rule.minimum_qualifying_days,15);assert.equal(savedSalary.args.p_policy.attendance_rule.minimum_minutes_per_day,120);checks++;
 h.q('bdMonth').value='2027-01';h.q('bdMonth').onchange();assert.equal(h.q('bdMinimum').value,'300');await h.q('bdSave').onclick();
 const savedBd=h.calls.find(x=>x.name==='owner_bd_commission_policy_v1'&&x.args.p_policy);
 assert(savedBd);assert.equal(savedBd.args.p_month,'2027-01-01');assert.equal(savedBd.args.p_policy.rate_percent,5);assert.equal(savedBd.args.p_policy.minimum_usd,300);assert.equal(savedBd.args.p_policy.minimum_basis,'agency_commission');assert.equal(savedBd.args.p_policy.commission_source,'earned_before_minimum');checks++;
 h=fixture();await h.run();h.setActor('other');const before=h.calls.length;await h.q('salarySave').onclick();assert.equal(h.calls.length,before);checks++;
 h=fixture();h.setConnected(false);await h.run();assert.equal(h.root.innerHTML,'');assert.equal(h.calls.length,0);checks++;
 delete global.document;console.log(JSON.stringify({passed:checks,scope:'Owner salary UI mock; coin-release lock, future timing save, BD policy version save, actor and navigation containment. No live financial call.'}));
})().catch(error=>{console.error(error);process.exitCode=1});
