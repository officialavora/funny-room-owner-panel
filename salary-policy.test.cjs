const fs=require('fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const blobPrefix=src=>createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0').update(src).digest('hex').slice(0,12);
const stage='https://supaxsiylqysvzutwjrw.supabase.co',prod='https://zspcgyhchaqpiyujyxqp.supabase.co';
const jwt=(origin,actor,nonce='first')=>'synthetic.'+Buffer.from(JSON.stringify({iss:origin+'/auth/v1',sub:actor,nonce})).toString('base64url')+'.placeholder';
// Dependency-free DOM fixture for the existing Node-only CI job. Model the
// mounting surface without adding network, browser packages, or runtime switches.
function salaryDomFixture(){
 const make=()=>{const nodes=new Map();const el={value:'',checked:false,disabled:false,textContent:'',children:[],isConnected:true,
  append(...members){this.children.push(...members);},before(){},after(){},replaceChildren(...members){this.children=[...members];},
  get options(){return this.children;},
  querySelector(sel){if(!nodes.has(sel))nodes.set(sel,make());return nodes.get(sel);},
  setAttribute(){},
  insertAdjacentHTML(where,html){if(where==='afterend'&&html.includes('id="firstCommissionPolicyControls"'))
    this.nextElementSibling=make();}
 };return el;};
 const parent=make();parent.querySelector=()=>null;
 const fieldset=make();fieldset.parentElement=parent;
 const label=make();
 const controls=new Map();const root={isConnected:true,innerHTML:'',querySelector(sel){
  if(!controls.has(sel)){const node=make();node.parentElement=fieldset;node.closest=k=>k==='label'?label:fieldset;
   // HTML selects choose their first option on insertion; the lightweight fixture does not parse markup.
   if(sel==='#usdScheduleScope')node.value='*';controls.set(sel,node);}
  return controls.get(sel);
 }};
 return {root,document:{createElement(tag){const node=make();if(tag==='select'){
   node.append=function(member){this.children.push(member);if(this.children.length===1)this.value=member.value;};
 }return node;}}};
}

(async()=>{
 const src=fs.readFileSync(__dirname+'/salary-policy.js','utf8');
 const app=fs.readFileSync(__dirname+'/app.js','utf8');const html=fs.readFileSync(__dirname+'/index.html','utf8');const releaseEntries=[...html.matchAll(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/g)];assert.equal(releaseEntries.length,1);const releaseEntry=new URL(releaseEntries[0][1],'https://officialavora.github.io/funny-room-owner-panel/');assert.equal(releaseEntry.pathname,'/funny-room-owner-panel/app.js');const releaseTag=releaseEntry.searchParams.get('v')||'';assert.match(releaseTag,/^\d{8}-[a-z0-9-]+$/);assert(releaseTag.slice(0,8)>='20261220','Current module entry must invalidate the older cached panel');assert.match(releaseTag,/^\d{8}-production-[a-z0-9-]+-[0-9a-f]{12}$/);const releasePrefix=releaseTag.slice(0,-12);assert.equal(releaseTag,releasePrefix+blobPrefix(app));const imports=[...app.matchAll(/import\('\.\/salary-policy\.js\?v=([^']+)'\)/g)];assert.equal(imports.length,1);assert.equal(imports[0][1],releasePrefix+blobPrefix(src));
 const mod=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 const programs=[{id:'program-historical',country_scope:'*',cycle:'monthly',timezone:'Asia/Riyadh',effective_at:'2025-10-01T00:00:00Z',active:true,policy:{tiers:[{n:1,target:5000000,host_usd:4.5,agent_usd:.5}],lucky_percent:10,time_requirement_enabled:false}},{id:'program-current',country_scope:'*',cycle:'monthly',timezone:'Asia/Riyadh',effective_at:'2026-12-01T00:00:00Z',active:true,policy:{tiers:[{n:1,target:5000000,host_usd:2.5,agent_usd:.5}],lucky_percent:20,time_requirement_enabled:false}},{id:'program-future',country_scope:'*',cycle:'monthly',timezone:'Asia/Riyadh',effective_at:'2099-01-01T00:00:00Z',active:true,policy:{tiers:[{n:1,target:5000000,host_usd:3,agent_usd:.6}],lucky_percent:25,time_requirement_enabled:false}}];
 function fixture({admitted=false,emptyCatalogue=false,emptyRevision=0,origin=stage,issuer=origin,cutover='unavailable'}={}){
  let cutoverBD={enabled:true,version:1};let connected=true,actor='owner',calls=[],agency={version:1,enabled:true,minimum_usd:100,effective_from:'2026-12-01T00:00:00Z'},bdVersions=[],catalogueRevision=1,scheduleRevision=0,scheduleDrafts=[],instantGate={admitted,panel_enabled:false,worker:'usd-instant-host-v1',queue:{pending:0,posted:0,blocked:0}},periodGate={ready:false,panel_enabled:false,runner:'usd-period-v1',period_count:0,release_count:0},usdRoutePolicy={revision:0,enabled:false,coins_per_usd:1000000,bonus_bps:0,min_amount_minor:100,max_amount_minor:900000000000000},catalogueDraft={scope:'*',timezone:'Asia/Riyadh',cycle:'instant',tiers:[{target:'5000000',hostCents:'250'}],staff:[{key:'bd',rateBps:500,qualifiedBaseMinimumCents:'30000'}],agencyRateBps:2000,agencyReleaseMinimumCents:'0',normalGiftTargetBps:10000,luckyGiftTargetBps:1000};
  const {root,document}=salaryDomFixture();
  const client={supabaseUrl:origin,auth:{getSession:async()=>({data:{session:{user:{id:actor},access_token:jwt(issuer,actor)}}})},rpc(name,args={}){
   return {setHeader:async(key,value)=>{
    assert.equal(key,'Authorization');assert.equal(value,'Bearer '+jwt(issuer,actor));calls.push({name,args});
    if(name==='owner_agency_commission_release_rule_v2'){if(args.p_expected_version!==null){assert.equal(args.p_expected_version,agency.version);agency={...agency,version:agency.version+1,enabled:args.p_enabled,minimum_usd:args.p_minimum_usd};}return {data:{actor_id:actor,current:agency}};}
    if(name==='owner_salary_programs_v1'&&!args.p_policy)return {data:programs};
    if(name==='owner_salary_auto_release_v1')return {data:{enabled:false,interval_minutes:5,completed:0,errors:0}};
    if(name==='owner_host_agency_salary_policy_v1')return {data:{enabled:true,versions:[{effective_month:'2026-12-01',policy:{tiers:[{target:5000000,host_usd:2.5,agent_usd:.5}]}}]}};
    if(name==='owner_load_salary_catalogue_draft_v1')return {data:emptyCatalogue?{revision:emptyRevision,draft:null,payable:false,catalogue:null}:{revision:catalogueRevision,draft:catalogueDraft,payable:false,catalogue:{}}};
    if(name==='owner_save_salary_catalogue_draft_v1'){catalogueRevision++;catalogueDraft=args.p_draft;return {data:{revision:catalogueRevision,draft:catalogueDraft,payable:false,catalogue:{}}};}
    if(name==='owner_read_role_country_salary_schedule_v4')return {error:{code:'PGRST202',message:'Could not find owner_read_role_country_salary_schedule_v4'}};
    if(name==='owner_read_usd_salary_schedule_drafts_v2')return {data:{scope:'staging_drafts',drafts:scheduleDrafts,activates_payroll:false}};
    if(name==='owner_bd_salary_release_v1'){assert.deepEqual(args,{p_enabled:null,p_expected_version:null});return cutover==='unavailable'?{error:Error('missing')}:{data:cutoverBD};}
    if(name==='owner_cutover_global_instant_host_prod_v1'){assert.equal(origin,prod);assert.deepEqual(args,{p_expected_bd_version:1,p_confirmation:'BD_AUTO_OFF_GLOBAL_INSTANT_HOST_ON',p_reason:'Reviewed atomic transition'});if(cutover==='mismatch'){return {data:{status:'active',bd_auto:false,bd_version:2,instant_admitted:true,instant_panel_enabled:true,revision:1,effective_from:'2026-12-22T10:00:00Z'}};}cutoverBD={enabled:false,version:2};instantGate={...instantGate,admitted:true,panel_enabled:true};return cutover==='ambiguous'?{error:Error('lost response')}:{data:{status:'active',bd_auto:false,bd_version:2,instant_admitted:true,instant_panel_enabled:true,revision:1,effective_from:'2026-12-22T10:00:00Z'}};}
    if(name==='owner_usd_instant_salary_gate_v1')return {data:instantGate};
    if(name==='owner_set_usd_instant_salary_gate_v1'){assert(!args.p_enabled||instantGate.admitted);instantGate={...instantGate,panel_enabled:args.p_enabled};return {data:instantGate};}
    if(name==='owner_usd_period_release_gate_v1')return {data:periodGate};
    if(name==='owner_set_usd_period_release_gate_v1'){periodGate={...periodGate,ready:args.p_enabled,panel_enabled:args.p_enabled};return {data:periodGate};}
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
  return {root,calls,run:async()=>{global.document=document;await mod.showSalaryPolicy({root,client,isCurrent:()=>connected,toast(){}});await new Promise(setImmediate);},setConnected:v=>connected=v,setActor:v=>actor=v,q:id=>root.querySelector('#'+id)};
 }
 global.confirm=()=>true;let checks=0;
 let h=fixture();await h.run();
 assert.equal(h.q('salaryTemplate').value,'program-current');assert(h.q('salaryJson').value.includes('"host_usd": 2.5'));assert.equal(h.q('salaryLuckyPercent').value,'20');checks++;
 assert(h.q('salaryCurrentPolicy').textContent.includes('5,000,000 eligible coins = Host $2.50'));
 assert.equal(h.q('usdMerchantRate').value,'1000000');assert.equal(h.q('usdMerchantEnabled').checked,false);assert.equal(h.q('usdMerchantSave').disabled,false);checks++;
 assert.equal(h.q('usdInstantEnabled').checked,false);assert.equal(h.q('usdInstantToggle').disabled,true);assert(h.q('usdInstantStatus').textContent.includes('admission NO'));
 h.q('usdInstantEnabled').checked=true;h.q('usdInstantReason').value='Reject unauthorized ON';await h.q('usdInstantToggle').onclick();
 assert(!h.calls.some(x=>x.name==='owner_set_usd_instant_salary_gate_v1'));checks++;
 h=fixture({admitted:true});await h.run();assert.equal(h.q('usdInstantToggle').disabled,false);assert(h.q('usdInstantStatus').textContent.includes('Panel OFF'));h.q('usdInstantEnabled').checked=true;h.q('usdInstantReason').value='Enable verified USD host salary';await h.q('usdInstantToggle').onclick();const savedInstant=h.calls.find(x=>x.name==='owner_set_usd_instant_salary_gate_v1');assert(savedInstant);assert.equal(savedInstant.args.p_enabled,true);assert.equal(savedInstant.args.p_reason,'Enable verified USD host salary');assert(h.q('usdInstantStatus').textContent.includes('Panel ON'));checks++;
 assert.equal(h.q('usdPeriodEnabled').checked,false);assert.equal(h.q('usdPeriodToggle').disabled,false);assert(h.q('usdPeriodStatus').textContent.includes('gate OFF'));h.q('usdPeriodEnabled').checked=true;h.q('usdPeriodReason').value='Enable verified USD period release';await h.q('usdPeriodToggle').onclick();const savedPeriod=h.calls.find(x=>x.name==='owner_set_usd_period_release_gate_v1');assert(savedPeriod);assert.equal(savedPeriod.args.p_enabled,true);assert.equal(savedPeriod.args.p_reason,'Enable verified USD period release');assert(h.q('usdPeriodStatus').textContent.includes('gate ON'));checks++;
 h.q('usdMerchantEnabled').checked=true;h.q('usdMerchantRate').value='1000000';h.q('usdMerchantBonus').value='10.00';h.q('usdMerchantMin').value='2.50';h.q('usdMerchantMax').value='30.00';h.q('usdMerchantReason').value='Enable reviewed USD coin route';await h.q('usdMerchantSave').onclick();
 const savedUsdRoute=h.calls.find(x=>x.name==='owner_update_usd_merchant_withdrawal_policy_v1');assert(savedUsdRoute);assert.equal(savedUsdRoute.args.p_expected_revision,0);assert.equal(savedUsdRoute.args.p_enabled,true);assert.equal(savedUsdRoute.args.p_coins_per_usd,'1000000');assert.equal(savedUsdRoute.args.p_bonus_bps,1000);assert.equal(savedUsdRoute.args.p_min_amount_minor,'250');assert.equal(savedUsdRoute.args.p_max_amount_minor,'3000');assert.equal(savedUsdRoute.args.p_reason,'Enable reviewed USD coin route');assert(h.q('usdMerchantStatus').textContent.includes('revision 1'));checks++;
 assert.equal(h.q('salaryAuto').disabled,true);assert.equal(h.q('salaryAuto').onclick,null);assert(h.q('salaryAuto').textContent.includes('OFF (locked)'));checks++;
 assert(h.q('salaryCatalogueStatus').textContent.includes('draft-only'));assert.equal(JSON.parse(h.q('salaryCatalogueDraft').value).staff[0].key,'bd');h.q('salaryCatalogueDraft').value=JSON.stringify({...JSON.parse(h.q('salaryCatalogueDraft').value),staff:[{key:'manager',rateBps:30,qualifiedBaseMinimumCents:'1000'}]});h.q('salaryCatalogueReason').value='Prepare future manager USD rule';await h.q('salaryCatalogueSave').onclick();const savedCatalogue=h.calls.find(x=>x.name==='owner_save_salary_catalogue_draft_v1');assert(savedCatalogue);assert.equal(savedCatalogue.args.p_expected_revision,1);assert.equal(savedCatalogue.args.p_draft.staff[0].key,'manager');assert.equal(savedCatalogue.args.p_reason,'Prepare future manager USD rule');checks++;
 h.q('usdScheduleScope').value='US';h.q('usdScheduleCadence').value='weekly';h.q('usdScheduleEnabled').checked=true;h.q('usdScheduleStarts').value='2027-01-01T00:00';h.q('usdScheduleZone').value='Asia/Riyadh';h.q('usdScheduleTarget').value='5000000';h.q('usdScheduleSalary').value='250';h.q('usdScheduleReason').value='Stage future host USD schedule';await h.q('usdScheduleSave').onclick();await new Promise(setImmediate);const savedSchedule=h.calls.find(x=>x.name==='owner_save_usd_salary_schedule_draft_v2'&&!x.args.p_remove);assert(savedSchedule);assert.equal(savedSchedule.args.p_scope,'US');assert.equal(savedSchedule.args.p_expected,0);assert.equal(savedSchedule.args.p_cadence,'weekly');assert.equal(savedSchedule.args.p_host_target_units,5000000);assert.equal(savedSchedule.args.p_host_salary_minor,250);assert.equal(savedSchedule.args.p_requested_enabled,true);assert.equal(savedSchedule.args.p_starts_at,'2026-12-31T21:00:00.000Z');assert.equal(h.q('usdScheduleRemove').disabled,false);assert(h.q('usdScheduleStatus').textContent.includes('draft only'));checks++;await h.q('usdSchedulePreview').onclick();await new Promise(setImmediate);assert(h.q('usdScheduleStatus').textContent.includes('Draft preview only'));assert.equal(h.calls.find(x=>x.name==='owner_preview_usd_salary_schedule_v2').args.p_country,'US');checks++;h.q('usdScheduleReason').value='Remove future draft schedule';await h.q('usdScheduleRemove').onclick();await new Promise(setImmediate);const removedSchedule=h.calls.find(x=>x.name==='owner_save_usd_salary_schedule_draft_v2'&&x.args.p_remove);assert(removedSchedule);assert.equal(removedSchedule.args.p_expected,1);assert.equal(removedSchedule.args.p_cadence,null);checks++;
 h.q('salaryDate').value='2027-01-01';h.q('salaryLuckyPercent').value='22.5';h.q('salaryTimeEnabled').checked=true;h.q('salaryTimeMode').value='daily_minimum';h.q('salaryMinDays').value='15';h.q('salaryMinDayMinutes').value='120';h.q('salaryMinTotalMinutes').value='0';
 await h.q('salarySave').onclick();
 const savedSalary=h.calls.find(x=>x.name==='owner_salary_programs_v1'&&x.args.p_policy);
 assert(savedSalary);assert.equal(savedSalary.args.p_effective_date,'2027-01-01');assert.equal(savedSalary.args.p_policy.normal_percent,100);assert.equal(savedSalary.args.p_policy.lucky_percent,22.5);assert.equal(savedSalary.args.p_policy.attendance_rule.minimum_qualifying_days,15);assert.equal(savedSalary.args.p_policy.attendance_rule.minimum_minutes_per_day,120);checks++;
 h.q('bdMonth').value='2027-01';h.q('bdMonth').onchange();assert.equal(h.q('bdMinimum').value,'300');await h.q('bdSave').onclick();
 const savedBd=h.calls.find(x=>x.name==='owner_bd_commission_policy_v1'&&x.args.p_policy);
 assert(savedBd);assert.equal(savedBd.args.p_month,'2027-01-01');assert.equal(savedBd.args.p_policy.rate_percent,5);assert.equal(savedBd.args.p_policy.minimum_usd,300);assert.equal(savedBd.args.p_policy.minimum_basis,'agency_commission');assert.equal(savedBd.args.p_policy.commission_source,'earned_before_minimum');checks++;
 h=fixture();await h.run();h.setActor('other');const before=h.calls.length;await h.q('salarySave').onclick();assert.equal(h.calls.length,before);checks++;
 h=fixture();h.setConnected(false);await h.run();assert.equal(h.root.innerHTML,'');assert.equal(h.calls.length,0);checks++;
 h=fixture({emptyCatalogue:true});await h.run();assert(h.q('salaryCatalogueStatus').textContent.includes('No salary catalogue saved yet'));assert(!h.q('salaryStatus').textContent.includes('unavailable'));assert.equal(h.q('salaryPause').disabled,false);assert.equal(h.q('salaryAuto').disabled,true);assert.equal(h.calls.filter(x=>/^(owner_set_|owner_update_|owner_save_)/.test(x.name)).length,0);checks++;
 h=fixture({emptyCatalogue:true,emptyRevision:2});await h.run();assert(h.q('salaryStatus').textContent.includes('unavailable'));assert.equal(h.q('salaryPause').disabled,true);checks++;
 for(const origin of [stage,prod]){
  h=fixture({origin});await h.run();assert.equal(h.q('agencySave').disabled,false);h.q('agencyMin').value='125';await h.q('agencySave').onclick();assert.equal(h.calls.filter(x=>x.name==='owner_agency_commission_release_rule_v2'&&x.args.p_expected_version!==null).length,0);
  h.q('agencyConfirm').checked=true;await h.q('agencySave').onclick();const saved=h.calls.find(x=>x.name==='owner_agency_commission_release_rule_v2'&&x.args.p_expected_version!==null);assert.deepEqual(saved.args,{p_minimum_usd:125,p_enabled:true,p_expected_version:1});assert.match(h.q('agencyStatus').textContent,/Revision 2/);checks++;
  h.q('usdScheduleScope').value='US';h.q('usdScheduleCadence').value='weekly';h.q('usdScheduleStarts').value='2090-01-01T00:00';h.q('usdScheduleZone').value='Asia/Riyadh';h.q('usdScheduleTarget').value='5000000';h.q('usdScheduleSalary').value='250';h.q('usdScheduleReason').value='Reviewed draft only';
  global.confirm=()=>false;await h.q('usdScheduleSave').onclick();await new Promise(setImmediate);assert(!h.calls.some(x=>x.name==='owner_save_usd_salary_schedule_draft_v2'));global.confirm=()=>true;await h.q('usdScheduleSave').onclick();await new Promise(setImmediate);assert(h.calls.some(x=>x.name==='owner_save_usd_salary_schedule_draft_v2'&&x.args.p_starts_at==='2089-12-31T21:00:00.000Z'));checks++;
 }
 h=fixture({origin:prod,issuer:stage});await h.run();assert.equal(h.calls.length,0);assert.equal(h.root.innerHTML,'');checks++;
 h=fixture({origin:'https://other.example'});await h.run();assert.equal(h.calls.length,0);assert.equal(h.root.innerHTML,'');checks++;
 for(const mode of ['ok','ambiguous','mismatch']){
  h=fixture({origin:prod,cutover:mode});await h.run();assert.match(h.q('prodInstantCutoverStatus').textContent,/BD Auto ON.*Instant Host admission NO.*Panel OFF/);
  h.q('prodInstantCutoverReason').value='Reviewed atomic transition';await h.q('prodInstantCutoverSubmit').onclick();assert.equal(h.calls.filter(x=>x.name==='owner_cutover_global_instant_host_prod_v1').length,0);
  h.q('prodInstantCutoverConfirm').checked=true;h.q('prodInstantCutoverConfirm').onchange();assert.equal(h.q('prodInstantCutoverSubmit').disabled,false);
  h.q('prodInstantCutoverReason').value='Edited after confirmation';await h.q('prodInstantCutoverSubmit').onclick();assert.equal(h.calls.filter(x=>x.name==='owner_cutover_global_instant_host_prod_v1').length,0);
  h.q('prodInstantCutoverReason').value='Reviewed atomic transition';h.q('prodInstantCutoverReason').oninput();h.q('prodInstantCutoverConfirm').checked=true;h.q('prodInstantCutoverConfirm').onchange();await h.q('prodInstantCutoverSubmit').onclick();
  assert.equal(h.calls.filter(x=>x.name==='owner_cutover_global_instant_host_prod_v1').length,1);
  assert.equal(h.q('prodInstantCutoverSubmit').disabled,true);
  if(mode==='ok')assert.match(h.q('prodInstantCutoverResult').textContent,/Verified together: BD Auto OFF and Global Instant Host ON/);else assert.match(h.q('prodInstantCutoverResult').textContent,/receipt unconfirmed/);
  assert.match(h.q('prodInstantCutoverStatus').textContent,mode==='mismatch'?/BD Auto ON.*Panel OFF/:/BD Auto OFF.*Panel ON/);
  await h.q('salaryReload').onclick();assert.equal(h.q('prodInstantCutoverSubmit').disabled,true);
  await h.q('prodInstantCutoverSubmit').onclick();assert.equal(h.calls.filter(x=>x.name==='owner_cutover_global_instant_host_prod_v1').length,1);checks++;
 }
 h=fixture({origin:stage,cutover:'ok'});await h.run();assert(!h.calls.some(x=>x.name==='owner_bd_salary_release_v1'||x.name==='owner_cutover_global_instant_host_prod_v1'));assert.equal(h.q('prodInstantCutoverSubmit').onclick,undefined);checks++;
 console.log((await (async ({showSalaryPolicy})=>{
 const id='00000000-0000-4000-8000-000000000002',mk=(tail,date,scope='*')=>({id:id.slice(0,-1)+tail,country_scope:scope,cycle:'monthly',active:true,effective_at:date,policy:{lucky_percent:20}});
 const base={program_id:id,scope:'*',editable_now:true,revision:'9007199254740993',effective_at:'2026-01-01T00:00:00Z',lucky_percent:10,normal_percent:100};
 const T=async(mode)=>{
  const calls=[],{root,document}=salaryDomFixture(),el=key=>root.querySelector('#'+key);
  global.document=document;let token=jwt(stage,'fake-founder'),x={...base};
  const client={supabaseUrl:stage,auth:{getSession:async()=>({data:{session:{user:{id:'fake-founder'},access_token:token}}})},rpc:(name,args)=>({setHeader:async(header,bearer)=>{
   calls.push([name,args]);if(header!=='Authorization'||bearer!=='Bearer '+jwt(stage,'fake-founder'))throw Error('missing mock session binding');
   if(name==='owner_salary_programs_v1')return {data:[mk('1','2022-01-01'),mk('2','2023-01-01'),mk('3','2999-01-01'),mk('4','2024-01-01','SA')]};
   if(name==='owner_read_salary_lucky_rate_v1')return mode==='denied'?{error:{message:'denied'}}:{data:{...x,...(mode==='bad-id'?{program_id:'wrong'}:{}),...(mode==='readonly'?{editable_now:false}:{})}};
   if(name==='owner_set_salary_lucky_rate_v1'){
    if(mode==='stale')return {error:{message:'stale'}};
    const result={...x,lucky_percent:args.p_percent,revision:'9007199254741000',effective_at:'2026-02-01T00:00:00Z'};
    if(mode==='session')token=jwt(stage,'fake-founder','rotated');
    if(mode!=='mismatch')x=result;
    return {data:result};
   }
   // Keep other pre-existing salary controls unavailable; the new dedicated read must not depend on them.
   return {error:{message:'Unavailable unrelated gate'}};
  }})};
  await showSalaryPolicy({root,client,isCurrent:()=>true,toast:()=>{}});
  return {calls,el,write:async(value,reason)=>{el('salaryLuckyNow').value=value;el('salaryLuckyReason').value=reason;await el('salaryLuckySave').onclick();},mutations:()=>calls.filter(([n])=>n==='owner_set_salary_lucky_rate_v1')};
 };
 const assert=(c,msg)=>{if(!c)throw Error(msg);};let count=0;
 for(const mode of ['good','denied','bad-id','readonly','stale','mismatch','session','invalid','noop','double']){
  const t=await T(mode),ro=['denied','bad-id','readonly'].includes(mode);
  assert(t.el('salaryLuckySave').disabled===ro,mode+' enablement');
  assert(t.calls.filter(x=>x[0]==='owner_read_salary_lucky_rate_v1').every(x=>x[1].p_program===id),'selected future/historical/country');
  if(!ro)assert(t.el('salaryLuckyNow').value==='10','used future template base instead of effective percent');
  if(mode==='double')await Promise.all([t.write('12.5',' test audit '),t.write('12.5',' test audit ')]);
  else await t.write(mode==='invalid'?'12.555':mode==='noop'?'10':'12.5',' test audit ');
  const m=t.mutations();
  if(ro||['invalid','noop'].includes(mode))assert(!m.length,mode+' wrote');
  else {assert(m.length===1,mode+' wrong write count');assert(m[0][1].p_expected_revision===base.revision&&m[0][1].p_reason==='test audit'&&m[0][1].p_percent===12.5&&m[0][1].p_program===id,'lossy or wrong args');
   if(['good','double'].includes(mode))assert(t.el('salaryLuckyStatus').textContent.includes('9007199254741000')&&!t.el('salaryLuckySave').disabled,'verified saved readback');
   else {assert(t.el('salaryLuckySave').disabled&&t.el('salaryLuckyStatus').textContent.includes('unconfirmed'),'did not lock uncertain UI');await t.write('13','audit retry');assert(t.mutations().length===1,'retry wrote without refresh');}}
  count++;
 }
 return count;
})(mod))+'/10 salary-center integration checks passed');
 delete global.document;delete global.confirm;console.log(JSON.stringify({passed:checks,scope:'Owner salary UI mock; instant USD gates, coin-release lock, future timing save, BD policy version save, actor and navigation containment. No live financial call.'}));
})().catch(error=>{console.error(error);process.exitCode=1});


