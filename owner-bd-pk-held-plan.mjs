
const ORIGINS=Object.freeze({'https://zspcgyhchaqpiyujyxqp.supabase.co':'production','https://supaxsiylqysvzutwjrw.supabase.co':'staging'});
const UUID=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const whole=(v,max)=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=max;
const REV=v=>whole(v,9223372036854775806n);
const COIN=v=>whole(v,1000000000n);
const MAX_SCORE=9007199254740991n;
const keys=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const canonical=(v)=>Array.isArray(v)?v.map(canonical):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const descriptors=Object.freeze({
 bd:{metric:'eligible_team_gift_coins',selection:'rank_threshold',eligibility:{verified_event_time_team_assignment:true,exclude_refunds_reversals:true,separate_from_commission:true}},
 pk:{metric:'verified_global_random_wins',selection:'highest_completed_only',eligibility:{only_server_verified_global_random:true,exclude_self_room:true,exclude_friend_room:true,exclude_couple_room:true,exclude_manual:true,exclude_ties:true}}
});
const RPCS=new Set(['owner_load_bd_pk_held_reward_plan_v1','owner_save_bd_pk_held_reward_plan_v1','owner_load_rank_reward_threshold_draft_v1','owner_load_pk_global_random_gate_v1','owner_hold_pk_global_random_gate_v1','owner_load_pk_winning_coin_plan_held_v1','owner_save_pk_winning_coin_plan_held_v1']);
function fail(msg='Exact held BD/PK proposal unavailable. Reload to verify.'){throw Error(msg);}
function lane(origin){return ORIGINS[String(origin).replace(/\/$/,'')];}
function claims(token){
 if(typeof token!=='string'||token.split('.').length!==3)return null;
 try{const raw=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(globalThis.atob(raw.padEnd(Math.ceil(raw.length/4)*4,'=')));}catch{return null;}
}
export function validBdPkHeldSession(s,{actor,origin,now=Date.now()}){
 const j=claims(s?.access_token);
 return UUID(actor)&&Boolean(lane(origin))&&s?.user?.id===actor&&j?.iss===origin+'/auth/v1'&&j?.sub===actor&&j?.role==='authenticated'&&j?.is_anonymous===false&&UUID(j?.session_id)&&Number.isSafeInteger(j?.exp)&&j.exp*1000>now;
}
export function createBdPkHeldRpc({client,actor,origin,isCurrent,timeoutMs=12000,now=()=>Date.now()}){
 if(!lane(origin)||client?.supabaseUrl?.replace(/\/$/,'')!==origin||!UUID(actor)||typeof isCurrent!=='function')fail();
 let busy=false,boundSid=null;
 const bounded=p=>{let id;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{id=setTimeout(()=>reject(Error('Request outcome unavailable. Reload before retrying.')),timeoutMs);})]).finally(()=>clearTimeout(id));};
 const session=async()=>{if(!isCurrent())fail('Panel session changed');const r=await bounded(client.auth.getSession()),s=r?.data?.session;if(r?.error||!isCurrent()||!validBdPkHeldSession(s,{actor,origin,now:now()}))fail('Exact Founder session required');const sid=claims(s.access_token).session_id;if(boundSid!==null&&boundSid!==sid)fail('Founder session identity changed. Reload panel.');boundSid=sid;return s.access_token;};
 return async function call(name,args){
   if(busy||!RPCS.has(name)||!isCurrent())fail('Protected plan action unavailable');
   if(!args||typeof args!=='object'||Array.isArray(args))fail();
   if(name==='owner_load_pk_global_random_gate_v1'&&(lane(origin)!=='staging'||!keys(args,[])))fail('Stage-only PK gate');
   if(name==='owner_hold_pk_global_random_gate_v1'&&(lane(origin)!=='staging'||!keys(args,['p_expected_enabled','p_enabled'])||args.p_expected_enabled!==true||args.p_enabled!==false))fail('Stage-only drained OFF control');
   if(name==='owner_load_rank_reward_threshold_draft_v1'&&(!keys(args,['p_program'])||!['bd_weekly','pk_weekly'].includes(args.p_program)))fail();
   if(name==='owner_load_bd_pk_held_reward_plan_v1'&&(!keys(args,['p_category'])||!Object.hasOwn(descriptors,args.p_category)))fail();
   if(name==='owner_save_bd_pk_held_reward_plan_v1'&&(!keys(args,['p_category','p_expected_revision','p_threshold_revision','p_bands','p_reason','p_request_id'])||args.p_category!=='bd'))fail('Legacy PK count save is superseded');
   if(name==='owner_load_pk_winning_coin_plan_held_v1'&&!keys(args,[]))fail();
   if(name==='owner_save_pk_winning_coin_plan_held_v1'&&!keys(args,['p_expected_revision','p_threshold_revision','p_rate_bps','p_reason','p_request_id']))fail();
   busy=true;try{
    const k=await session();if(!isCurrent())fail();
    const q=client.rpc(name,args);if(typeof q?.setHeader!=='function')fail('Verified transport required');
    const result=await bounded(q.setHeader('Authorization','Bearer '+k));
    if(result?.error||await session()!==k||!isCurrent())fail('Exact outcome unavailable. Reload before editing.');
    return result?.data;
   }finally{busy=false;}
 };
}
export function verifyBdThresholdDraft(r,{actor,lane:environment}){
 if(!UUID(actor)||!['production','staging'].includes(environment)||r?.actor_id!==actor||r?.environment!==environment||r?.program!=='bd_weekly'||r?.status!=='threshold_draft_only'||r?.reward_decided!==false||r?.activation_available!==false||r?.proposed_winner_limit!==10||r?.proposed_period_kind!=='weekly'||!REV(r.revision)||!Array.isArray(r.thresholds)||r.thresholds.length!==10||!r.thresholds.every((v,i)=>whole(v,MAX_SCORE)&&(!i||BigInt(v)>BigInt(r.thresholds[i-1]))))fail('Exact BD threshold revision unavailable');
 return {revision:r.revision,thresholds:r.thresholds.slice()};
}
export function bdPkPercentToBps(v){
 if(typeof v!=='string'||!(/^(?:0|[1-9][0-9]{0,2})(?:\.[0-9]{1,2})?$/).test(v))fail('Enter one percentage from 0.01 to 100');
 const [w,f='']=v.split('.'),bps=Number(w)*100+Number(f.padEnd(2,'0'));
 if(!Number.isInteger(bps)||bps<1||bps>10000)fail('Enter one percentage from 0.01 to 100');
 return bps;
}
const rateText=bps=>String(bps/100);
export function bdHeldRate(bands){
 if(!Array.isArray(bands)||bands.length!==10)fail('Ten tiers required');
 let common=null;
 for(const r of bands){
  if(!whole(r?.target,MAX_SCORE)||!COIN(r?.reward_coins))fail('Exact BD target and reward required');
  const t=BigInt(r.target),v=BigInt(r.reward_coins)*10000n;
  if(v%t!==0n||v/t<1n||v/t>10000n||common!==null&&v/t!==common)fail('BD uses one common whole-bps rate for all ten targets');
  common=v/t;
 }
 return Number(common);
}
function flatTargets(threshold,max){
 if(!REV(threshold?.revision)||!Array.isArray(threshold.thresholds)||threshold.thresholds.length!==10||!threshold.thresholds.every((v,i)=>whole(v,max)&&(!i||BigInt(v)>BigInt(threshold.thresholds[i-1]))))fail('Exact latest thresholds required');
 return threshold.thresholds.slice().reverse();
}
function exactPrize(target,bps,max){
 if(!Number.isInteger(bps)||bps<1||bps>10000)fail('Invalid common rate');
 const n=BigInt(target)*BigInt(bps);
 if(n%10000n!==0n||n/10000n<1n||n/10000n>max)fail('Choose a rate giving exact whole Coins within the held bounds');
 return String(n/10000n);
}
export function bdBandsForRate(threshold,bps){
 return flatTargets(threshold,MAX_SCORE).map((target,i)=>({tier:i+1,target,reward_coins:exactPrize(target,bps,1000000000n)}));
}
const PK_MAX=999999999999999n;
export function verifyPkWinningThreshold(r,{actor,lane:environment}){
 if(!UUID(actor)||!['production','staging'].includes(environment)||r?.actor_id!==actor||r?.environment!==environment||r?.program!=='pk_weekly'||r?.status!=='threshold_draft_only'||r?.reward_decided!==false||r?.activation_available!==false||r?.proposed_period_kind!=='weekly'||r?.proposed_winner_limit!==10)fail('Exact PK Winning Coins threshold draft unavailable');
 const t={revision:r.revision,thresholds:r.thresholds};
 flatTargets(t,PK_MAX);return {revision:t.revision,thresholds:t.thresholds.slice()};
}
export function pkWinningExamples(threshold,bps){
 return flatTargets(threshold,PK_MAX).map(target_coins=>({target_coins,reward_coins:exactPrize(target_coins,bps,PK_MAX),rate_bps:bps}));
}
export function verifyPkWinningHeldResponse(r,{actor,lane:environment,threshold}){
 const fields=['contract','actor_id','environment','program','revision','threshold_revision','latest_threshold_revision','binding_current','period_hint','rate_bps','examples','metric','metric_qualified','eligibility_scope','requires_non_wagering_proof','rank_limit','selection_rule','between_target_rule','above_maximum_rule','settlement_rule','status','activation_available','payable','prior_count_plan_superseded','legacy_count_plan_revision','request_id','idempotent'];
 if(!keys(r,fields)||!UUID(actor)||!['staging','production'].includes(environment)||r.actor_id!==actor||r.environment!==environment||r.contract!=='pk-winning-coin-plan-held-v1'||r.program!=='pk_weekly'||!REV(r.revision)||!REV(r.threshold_revision)||r.latest_threshold_revision!==threshold?.revision||BigInt(r.threshold_revision)>BigInt(threshold.revision)||r.binding_current!==(r.threshold_revision===threshold.revision)||r.period_hint!=='weekly'||!Number.isInteger(r.rate_bps)||r.rate_bps<1||r.rate_bps>10000||r.metric!=='winning_coins'||r.metric_qualified!==false||r.eligibility_scope!=='server_verified_global_random_against_other_room'||r.requires_non_wagering_proof!==true||['rank_limit','selection_rule','between_target_rule','above_maximum_rule','settlement_rule'].some(k=>r[k]!==null)||r.status!=='approved_plan_not_active'||r.activation_available!==false||r.payable!==false||r.prior_count_plan_superseded!==true||r.legacy_count_plan_revision!=='1'||typeof r.idempotent!=='boolean'||(r.revision==='1'?r.request_id!==null:!UUID(r.request_id))||!Array.isArray(r.examples)||r.examples.length!==10)fail('Exact held PK Winning Coins receipt unavailable');
 const bound=r.binding_current?threshold:{revision:r.threshold_revision,thresholds:r.examples.map(x=>x.target_coins).reverse()};
 if(!same(r.examples,pkWinningExamples(bound,r.rate_bps)))fail('Exact PK example rows unavailable');
 return r;
}
export async function readPkWinningHeld({call,actor,lane,isCurrent}){
 if(!isCurrent())fail();
 const readThreshold=async()=>verifyPkWinningThreshold(await call('owner_load_rank_reward_threshold_draft_v1',{p_program:'pk_weekly'}),{actor,lane});
 const threshold=await readThreshold();if(!isCurrent())fail();
 const plan=verifyPkWinningHeldResponse(await call('owner_load_pk_winning_coin_plan_held_v1',{}),{actor,lane,threshold});
 if(!isCurrent()||!same(await readThreshold(),threshold)||!isCurrent()||plan.idempotent)fail('PK threshold or panel changed; reload');
 return {plan,threshold};
}
export function preparePkWinningSave({before,threshold,bps,reason,requestId}){
 if(!before||before.contract!=='pk-winning-coin-plan-held-v1'||before.status!=='approved_plan_not_active'||before.payable!==false||before.activation_available!==false||!UUID(requestId)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250||before.latest_threshold_revision!==threshold?.revision)fail('Exact held PK edit required');
 pkWinningExamples(threshold,bps);
 if(before.binding_current&&before.rate_bps===bps)fail('No draft changes to save');
 return {p_expected_revision:before.revision,p_threshold_revision:threshold.revision,p_rate_bps:bps,p_reason:reason.trim(),p_request_id:requestId};
}
export async function savePkWinningHeld({call,actor,lane,before,args,isCurrent}){
 if(!isCurrent())fail();const fresh=await readPkWinningHeld({call,actor,lane,isCurrent});
 if(!isCurrent()||!same(fresh,before)||!same(args,preparePkWinningSave({before:fresh.plan,threshold:fresh.threshold,bps:args.p_rate_bps,reason:args.p_reason,requestId:args.p_request_id})))fail('PK draft changed. Reload before saving.');
 const saved=verifyPkWinningHeldResponse(await call('owner_save_pk_winning_coin_plan_held_v1',args),{actor,lane,threshold:fresh.threshold});
 if(!isCurrent()||saved.idempotent||saved.request_id!==args.p_request_id||saved.revision!==String(BigInt(before.plan.revision)+1n)||!saved.binding_current||saved.rate_bps!==args.p_rate_bps)fail('Exact PK save receipt unavailable');
 const after=await readPkWinningHeld({call,actor,lane,isCurrent});
 if(!same(saved,after.plan)||!same(after.threshold,before.threshold)||!isCurrent())fail('Exact PK save readback unavailable');
 return after;
}

function validateBands(bands,category,threshold){
 if(!Array.isArray(bands)||bands.length!==10)fail('Ten tiers required');
 let prev=0n,prior=0n;
 for(const [i,b] of bands.entries()){
  if(!keys(b,['tier','target','reward_coins'])||b.tier!==i+1||!whole(b.target,category==='pk'?1000000n:MAX_SCORE)||!COIN(b.reward_coins))fail('Invalid tier. Enter positive whole values.');
  const t=BigInt(b.target),p=BigInt(b.reward_coins);
  if(category==='bd'){
   if(!threshold||b.target!==threshold.thresholds[9-i]||(i>0&&(t>=prev||p>prior)))fail('BD uses the exact saved rank threshold and non-increasing award order');
  }else if(i>0&&(t<=prev||p<prior))fail('PK win milestones must strictly increase and prizes must not decrease');
  prev=t;prior=p;
 }
 if(category==='bd')bdHeldRate(bands);
 return bands.map(b=>({...b}));
}
export function verifyBdPkHeldResponse(r,{actor,lane:environment,category,threshold,requestId=null}){
 const d=descriptors[category];
 if(!d||!UUID(actor)||!['production','staging'].includes(environment)||!keys(r,requestId?['actor_id','environment','request_id','plan']:['actor_id','environment','plan'])||r.actor_id!==actor||r.environment!==environment||(requestId!==null&&(!UUID(requestId)||r.request_id!==requestId)))fail();
 const p=r.plan;
 if(!keys(p,['category','revision','threshold_revision','period','winner_limit','metric','selection','eligibility','source','status','activation_available','payable','bands'])||p.category!==category||!REV(p.revision)||p.period!=='weekly'||p.winner_limit!==10||p.metric!==d.metric||p.selection!==d.selection||!same(p.eligibility,d.eligibility)||p.source!=='new_conservative_proposal'||p.status!=='proposed_not_active'||p.activation_available!==false||p.payable!==false|| (category==='bd'?(!REV(p.threshold_revision)||!threshold||BigInt(p.threshold_revision)>BigInt(threshold.revision)):p.threshold_revision!==null))fail();
 const bound=category==='bd'&&p.threshold_revision!==threshold.revision?{revision:p.threshold_revision,thresholds:Array.isArray(p.bands)?p.bands.map(x=>x.target).reverse():[]}:threshold;
 return {...p,eligibility:{...p.eligibility},bands:validateBands(p.bands,category,bound)};
}
export function prepareBdPkHeldSave({before,threshold,bands,reason,requestId}){
 if(!before||before.category!=='bd'||!REV(before.revision)||before.status!=='proposed_not_active'||before.payable!==false||before.activation_available!==false||!UUID(requestId)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250)fail('Enter an audit reason (5–250 characters)');
 const rows=validateBands(bands,before.category,threshold);
 if(same(rows,before.bands)&&before.threshold_revision===threshold.revision)fail('No draft changes to save');
 return {p_category:before.category,p_expected_revision:before.revision,p_threshold_revision:threshold.revision,p_bands:rows,p_reason:reason.trim(),p_request_id:requestId};
}
export async function readBdPkHeld({call,actor,lane,category,isCurrent}){
 if(!isCurrent())fail();
 const readThreshold=async()=>verifyBdThresholdDraft(await call('owner_load_rank_reward_threshold_draft_v1',{p_program:'bd_weekly'}),{actor,lane});
 const threshold=category==='bd'?await readThreshold():null;
 if(!isCurrent())fail();
 const plan=verifyBdPkHeldResponse(await call('owner_load_bd_pk_held_reward_plan_v1',{p_category:category}),{actor,lane,category,threshold});
 if(!isCurrent()||(category==='bd'&&!same(await readThreshold(),threshold))||!isCurrent())fail('Saved BD threshold changed; reload');
 return {plan,threshold};
}
export async function saveBdPkHeld({call,actor,lane,before,args,isCurrent}){
 const category=before.plan.category;
 if(category!=='bd'||!isCurrent())fail('Legacy PK count save is superseded');
 const fresh=await readBdPkHeld({call,actor,lane,category,isCurrent});
 if(!isCurrent()||!same(fresh,before))fail('The saved proposal changed. Reload before saving.');
 if(!same(args,prepareBdPkHeldSave({before:fresh.plan,threshold:fresh.threshold,bands:args.p_bands,reason:args.p_reason,requestId:args.p_request_id})))fail();
 const saved=verifyBdPkHeldResponse(await call('owner_save_bd_pk_held_reward_plan_v1',args),{actor,lane,category,threshold:fresh.threshold,requestId:args.p_request_id});
 if(!isCurrent())fail('View changed after save; reload to verify.');
 const after=await readBdPkHeld({call,actor,lane,category,isCurrent});
 if(!same(before.threshold,after.threshold)||saved.threshold_revision!==args.p_threshold_revision||saved.revision!==(BigInt(before.plan.revision)+1n).toString()||!same(saved,after.plan)||!same(after.plan.bands,args.p_bands))fail('Exact save readback unavailable. Reload before another edit.');
 return after;
}
export async function mountBdPkHeldPlanControls({root,client,actor,origin,isCurrent,canAct=()=>true,lock=()=>{},confirmAction=q=>globalThis.confirm?.(q)===true,requestId=()=>globalThis.crypto.randomUUID()}){
 const live=()=>Boolean(root?.isConnected&&isCurrent());
 if(!live()||!lane(origin)||root.querySelector('[data-bd-pk-held-plan]'))return false;
 const call=createBdPkHeldRpc({client,actor,origin,isCurrent:()=>live()&&card.isConnected}),env=lane(origin),d=root.ownerDocument,E=(t,s)=>{const x=d.createElement(t);if(s!==undefined)x.textContent=s;return x;};
 const card=E('section');card.className='section card';card.dataset.bdPkHeldPlan='';
 const status=E('p');status.setAttribute('role','status');
 const category=E('select');category.setAttribute('aria-label','Held proposal category');
 for(const [v,t] of [['bd','BD Ranking'],['pk','PK Global Random Winning Coins']]){const o=E('option',t);o.value=v;category.append(o);}
 const body=E('div'),button=(t,fn)=>{const b=E('button',t);b.type='button';b.onclick=()=>void fn();return b;};
 let snapshot=null,busy=false;
 const fresh=()=>live()&&card.isConnected;
 const localLock=on=>{busy=on;lock(on);for(const c of card.querySelectorAll('button,input,select'))c.disabled=on;};
 const loadButton=button('Load / reload proposal',()=>load());
 card.append(E('h5','BD / PK weekly reward proposals'),E('p','New proposed reward amounts. This editor only changes the held plan, not current rewards, salary, matching or payment.'),category,loadButton,status,body);root.append(card);
 category.onchange=()=>{if(!busy)void load();};
 async function load(initial=false){
  if(!fresh()||busy||(!initial&&!canAct()))return;
  snapshot=null;body.replaceChildren();if(initial)busy=true;else localLock(true);status.textContent='Loading exact saved proposal…';
  try{
   const cat=category.value;
   const r=cat==='bd'?await readBdPkHeld({call,actor,lane:env,category:cat,isCurrent:()=>fresh()&&category.value===cat}):await readPkWinningHeld({call,actor,lane:env,isCurrent:()=>fresh()&&category.value===cat});
   if(!fresh()||category.value!==cat)return;snapshot=r;paint(r);status.textContent='Saved held proposal, revision '+r.plan.revision+'. No reward payable.';
  }catch{if(fresh())status.textContent=category.value==='pk'?'Held Winning Coins contract unavailable. Legacy count editor remains disabled.':'Exact proposal unavailable. Check saved draft / BD threshold revision and reload.';}
  finally{if(fresh()){if(initial)busy=false;else localLock(false);}}
 }
 function paint(s){
  body.replaceChildren();
  const p=s.plan,cat=category.value,bd=cat==='bd';
  const savedBps=bd?bdHeldRate(p.bands):p.rate_bps;
  const bound=bd?p.threshold_revision===s.threshold.revision:p.binding_current;
  const legacyBd=bd&&p.revision==='1'&&p.threshold_revision==='1'&&savedBps===10&&p.bands.every((r,i)=>r.target===String((10-i)*100000000));
  body.append(E('p',bd?'BD weekly rank threshold examples · edit targets in the existing BD threshold editor · separate from commission.':'Weekly PK · verified Global Random against another Room only · Winning Coins examples; non-wagering proof required. Count-based plan is historical only.'));
  body.append(E('p','Saved held revision '+p.revision+' · '+rateText(savedBps)+'% · threshold revision '+p.threshold_revision+(legacyBd?' (historical 0.1% plan)':'')+(bound?'':' · saved binding differs from latest draft; explicit rebind required')+'.'));
  if(!bd)body.append(E('p','Winning Coins metric not yet qualified; no rank, selection, extrapolation, settlement, activation or payout rule is asserted.'));
  const rate=E('input');rate.inputMode='decimal';rate.value=legacyBd?'1':rateText(savedBps);rate.setAttribute('aria-label',bd?'BD common reward percentage':'PK common reward percentage');
  const label=E('label','Common reward percentage (%)');label.append(rate);body.append(label);
  const wrapper=E('div');wrapper.className='table-scroll';wrapper.style.overflowX='auto';
  const table=E('table'),thead=E('thead'),hr=E('tr'),tbody=E('tbody');
  for(const h of [bd?'Rank':'Example',bd?'Latest Team gift target (Coins)':'Latest Winning Coins target','Proposed held reward (Coins)']){const th=E('th',h);th.scope='col';hr.append(th);}
  thead.append(hr);table.append(thead,tbody);wrapper.append(table);body.append(wrapper);
  const compute=()=>{const bps=bdPkPercentToBps(rate.value.trim());return {bps,rows:bd?bdBandsForRate(s.threshold,bps):pkWinningExamples(s.threshold,bps)};};
  function redraw(){
   tbody.replaceChildren();
   try{const {rows}=compute();for(const [i,r] of rows.entries()){const tr=E('tr');tr.append(E('td',String(i+1)),E('td',BigInt(bd?r.target:r.target_coins).toLocaleString('en-US')),E('td',BigInt(r.reward_coins).toLocaleString('en-US')));tbody.append(tr);}}
   catch(e){status.textContent=e.message;}
  }
  rate.oninput=redraw;redraw();
  const reason=E('input');reason.maxLength=250;reason.placeholder='Audit reason (5–250 characters)';reason.setAttribute('aria-label','Audit reason');
  const save=button('Save held proposal only',async()=>{
   if(!fresh()||busy||!canAct()||snapshot!==s||category.value!==cat)return;
   let args;try{const v=compute();args=bd?prepareBdPkHeldSave({before:p,threshold:s.threshold,bands:v.rows,reason:reason.value,requestId:requestId()}):preparePkWinningSave({before:p,threshold:s.threshold,bps:v.bps,reason:reason.value,requestId:requestId()});}catch(e){status.textContent=e.message;return;}
   if(!confirmAction('Save only this proposed reward plan? No payment, activation or current policy change.'))return;
   if(!fresh()||!canAct())return;localLock(true);status.textContent='Verifying draft and saving…';
   try{const opts={call,actor,lane:env,before:s,args,isCurrent:()=>fresh()&&category.value===cat};const after=bd?await saveBdPkHeld(opts):await savePkWinningHeld(opts);if(!fresh())return;snapshot=after;paint(after);status.textContent='Saved held proposal only. No reward has been issued.';}
   catch{if(fresh()){snapshot=null;body.replaceChildren();status.textContent='Outcome unverified. Use reload before another edit.';}}
   finally{if(fresh())localLock(false);}
  });body.append(reason,save);
 }
 await load(true);if(env==='staging'&&fresh())await mountPkGlobalRandomGate({root,client,actor,origin,isCurrent:fresh,canAct:()=>!busy&&canAct(),lock,confirmAction});return fresh();
}

export function verifyPkGlobalGate(raw){
 if(!keys(raw,['environment','enabled','activation_available','payable','waiting_tickets','offered_matches','active_matches'])||raw.environment!=='staging'||typeof raw.enabled!=='boolean'||raw.activation_available!==false||raw.payable!==false||!['waiting_tickets','offered_matches','active_matches'].every(k=>Number.isSafeInteger(raw[k])&&raw[k]>=0))fail('Exact Stage PK gate unavailable');
 return {...raw};
}
export async function holdDrainedPkGlobalGate({call,before,isCurrent}){
 if(!isCurrent()||!before?.enabled||before.waiting_tickets||before.offered_matches||before.active_matches)fail('Stage PK must drain first');
 const fresh=verifyPkGlobalGate(await call('owner_load_pk_global_random_gate_v1',{}));
 if(!isCurrent()||!same(fresh,before))fail('PK gate changed. Reload.');
 const result=verifyPkGlobalGate(await call('owner_hold_pk_global_random_gate_v1',{p_expected_enabled:true,p_enabled:false}));
 if(!isCurrent()||result.enabled)fail('OFF outcome unverified.');
 const after=verifyPkGlobalGate(await call('owner_load_pk_global_random_gate_v1',{}));
 if(!isCurrent()||!same(result,after)||after.enabled)fail('OFF readback unverified.');
 return after;
}
export async function mountPkGlobalRandomGate({root,client,actor,origin,isCurrent,canAct=()=>true,lock=()=>{},confirmAction=q=>globalThis.confirm?.(q)===true}){
 if(lane(origin)!=='staging'||!root?.isConnected||!isCurrent()||root.querySelector('[data-pk-global-gate]'))return false;
 const d=root.ownerDocument,E=(t,s)=>{const x=d.createElement(t);if(s!==undefined)x.textContent=s;return x;};
 const panel=E('section');panel.dataset.pkGlobalGate='';panel.className='section card';
 const live=()=>root.isConnected&&panel.isConnected&&isCurrent();
 const call=createBdPkHeldRpc({client,actor,origin,isCurrent:live});
 const status=E('p');status.setAttribute('role','status');
 const reload=E('button','Reload Global PK status'),hold=E('button','Hold Global PK OFF');reload.type=hold.type='button';
 let snapshot=null,busy=false;
 const paint=()=>{
   reload.disabled=busy;
   hold.disabled=busy||!snapshot?.enabled||Boolean(snapshot.waiting_tickets||snapshot.offered_matches||snapshot.active_matches);
   if(snapshot)status.textContent='Stage Global Random PK: '+(snapshot.enabled?'ON':'OFF')+'. Waiting: '+snapshot.waiting_tickets+' · Offered: '+snapshot.offered_matches+' · Active: '+snapshot.active_matches+'. Activation not available; no reward payout.';
 };
 async function load(initial=false){
  if(!live()||busy||(!initial&&!canAct()))return;
  busy=true;snapshot=null;paint();if(!initial)lock(true);status.textContent='Checking exact Stage gate…';
  try{const r=verifyPkGlobalGate(await call('owner_load_pk_global_random_gate_v1',{}));if(live())snapshot=r;}
  catch{if(live())status.textContent='Stage gate unavailable. No activation or OFF claim.';}
  finally{if(live()){busy=false;if(!initial)lock(false);paint();}}
 }
 reload.onclick=()=>void load();
 hold.onclick=async()=>{
  if(!live()||busy||!canAct()||hold.disabled||!snapshot?.enabled||snapshot.waiting_tickets||snapshot.offered_matches||snapshot.active_matches)return;
  const before=snapshot;
  if(!confirmAction('Hold Stage Global Random PK OFF? Existing active, offered or waiting sessions must drain. No reward or payment changes.'))return;
  if(!live()||!canAct())return;
  busy=true;paint();lock(true);
  try{const r=await holdDrainedPkGlobalGate({call,before,isCurrent:live});if(live())snapshot=r;}
  catch{if(live()){snapshot=null;status.textContent='OFF outcome unverified. Reload before another action.';}}
  finally{if(live()){busy=false;lock(false);paint();}}
 };
 panel.append(E('h5','Global Random PK — Stage gate'),E('p','Existing manual PK is separate. This control can only verify or hold the drained Stage gate OFF.'),status,reload,hold);root.append(panel);
 await load(true);return live();
}
