const uint=(v,max=9223372036854775807n)=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=max;
const tiersValid=tiers=>Array.isArray(tiers)&&tiers.length>=1&&tiers.length<=5&&new Set(tiers.map(x=>x?.tier_key)).size===tiers.length&&tiers.every((x,i)=>x&&typeof x.tier_key==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(x.tier_key)&&uint(x.threshold_coins)&&uint(x.bonus_coins,1000000000n)&&(i===0||BigInt(x.threshold_coins)>BigInt(tiers[i-1].threshold_coins)));
const valid=row=>row&&typeof row.enabled==='boolean'&&typeof row.panel_visible==='boolean'&&typeof row.history_approved==='boolean'&&typeof row.calculation_configured==='boolean'&&[null,'included','excluded'].includes(row.self_recharge_policy)&&uint(row.revision)&&uint(row.policy_version)&&tiersValid(row.tiers)&&typeof row.history?.ready==='boolean'&&typeof row.history_fingerprint==='string'&&/^[a-f0-9]{64}$/.test(row.history_fingerprint);
export async function showFirstRechargeControls({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co'].includes(client?.supabaseUrl))throw Error('Official backend required');
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),enabled=E('input'),visible=E('input'),self=E('select'),reason=E('textarea'),confirm=E('input'),status=E('p'),list=E('div'),history=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','First Recharge rewards');shell.className='dialog-card';status.setAttribute('role','status');
 enabled.type=visible.type='checkbox';enabled.name='enabled';visible.name='visible';self.name='self';reason.name='reason';reason.maxLength=500;confirm.name='confirm';
 for(const[value,label]of [['','Choose self-recharge policy'],['excluded','Exclude self-recharge'],['included','Include self-recharge']]){const o=E('option',label);o.value=value;self.append(o);}
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save reward policy'),reload=E('button','Reload saved policy'),close=E('button','Close'),add=E('button','Add reward tier'),approve=E('button','Approve verified history');save.type='submit';reload.type=close.type=add.type=approve.type='button';
 form.append(field('Show First Recharge in the app',visible),field('Allow eligible reward claims',enabled),field('Seller self-recharge policy',self),list,add,field('Audit reason · 5–500 characters',reason),save);
 shell.append(E('h3','First Recharge rewards'),E('p','Saved switches are preserved. Edit up to five increasing recharge thresholds and coin rewards. Edits create a new tier version and retain previous claims and history. History approval and claim availability are separate actions.'),form,history,field('Type APPROVE HISTORY to confirm a ready history review',confirm),approve,reload,status,close);dialog.append(shell);document.body.append(dialog);

 const bundleEditor=E('button','Entry, Frame & Task Card setup');bundleEditor.type='button';bundleEditor.onclick=()=>{dialog.close();void showFirstRechargeBundleEditor({client,document,isCurrent,deadlineMs});};shell.insertBefore(bundleEditor,form);
 let live=true,busy=false,actor=null,subscription,snapshot=null,entries=[],expired=false;
 const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of [...pending])stop()};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};
 const disable=value=>{for(const input of [enabled,visible,self,reason,save,add,approve,confirm,...entries.flatMap(x=>[x.threshold,x.bonus,x.remove])])input.disabled=value};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();dialog.showModal();
 async function bounded(action){let stop;const controller=new AbortController();
  try{return await Promise.race([Promise.resolve().then(()=>{if(expired||!current())throw Error();const r=action();return typeof r?.abortSignal==='function'?r.abortSignal(controller.signal):r}),new Promise((_,reject)=>{stop=()=>{controller.abort();reject(Error('Retired'))};pending.add(stop)})]);}finally{pending.delete(stop)}
 }
 async function session(){
  const r=await bounded(()=>client.auth.getSession()),s=r.data?.session;
  if(r.error||!s?.user?.id||!s.access_token||actor&&actor!==s.user.id)throw Error();actor=s.user.id;
  if(!subscription)subscription=client.auth.onAuthStateChange((_event,next)=>{if(next?.user?.id!==actor)dialog.close()})?.data?.subscription;
  return s;
 }
 async function run(name,args={},write=false){
  if(busy||!current())return;busy=true;expired=false;disable(true);reload.disabled=true;status.textContent=write?'Verifying saved policy…':'Loading saved policy…';
  const timer=setTimeout(()=>{expired=true;cancel()},deadlineMs);
  try{
   const s=await session();if(!current()||expired)return;
   const result=await bounded(()=>client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token));
   if(!current()||expired)return;await session();if(!current()||expired||result.error)throw Error();return result.data;
  }catch{cancel();if(current())status.textContent=write?'Outcome unverified. Reload saved policy before another change.':'Policy unavailable for this account.';}
  finally{clearTimeout(timer);busy=false;if(live&&!isCurrent()){dialog.close();retire()}else if(current())reload.disabled=false;}
 }
 function renderTiers(tiers){list.replaceChildren();entries=[];for(const t of tiers)appendTier(t);}
 function appendTier(t){const row=E('div'),threshold=E('input'),bonus=E('input'),remove=E('button','Remove tier');threshold.name='threshold';bonus.name='bonus';threshold.inputMode=bonus.inputMode='numeric';threshold.value=t.threshold_coins;bonus.value=t.bonus_coins;remove.type='button';const entry={key:t.tier_key,threshold,bonus,remove};entries.push(entry);remove.onclick=()=>{if(busy||!snapshot)return;entries=entries.filter(x=>x!==entry);row.remove();};row.append(field('Recharge coin threshold',threshold),field('Reward coins',bonus),remove);list.append(row);}
 const config=()=>({enabled:enabled.checked,panel_visible:visible.checked,self_recharge_policy:self.value,tiers:entries.map(x=>({tier_key:x.key,threshold_coins:x.threshold.value.trim(),bonus_coins:x.bonus.value.trim()}))});
 const savedConfig=row=>({enabled:row.enabled,panel_visible:row.panel_visible,self_recharge_policy:row.self_recharge_policy||'',tiers:row.tiers.map(t=>({tier_key:t.tier_key,threshold_coins:t.threshold_coins,bonus_coins:t.bonus_coins}))});
 const why=()=>{const text=reason.value.trim();if(Array.from(text).length<5||Array.from(text).length>500){status.textContent='Enter an audit reason of 5–500 characters.';return null;}return text;};
 add.onclick=()=>{if(busy||!snapshot||entries.length>=5)return;let n=1;while(entries.some(x=>x.key==='tier_'+n))n++;appendTier({tier_key:'tier_'+n,threshold_coins:'',bonus_coins:''});};
 async function read(){if(busy||!current())return;snapshot=null;const row=await run('owner_load_first_recharge_workspace_v2');if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor){status.textContent='Policy response unverified. Reload before editing.';return;}
  snapshot=row;enabled.checked=row.enabled;visible.checked=row.panel_visible;self.value=row.self_recharge_policy||'';reason.value=confirm.value='';renderTiers(row.tiers);disable(false);approve.disabled=row.history_approved||!row.history.ready;
  history.textContent='History '+(row.history_approved?'approved':row.history.ready?'ready for review':'requires review')+' · missing seller receipts '+String(row.history.missing_seller??'?')+' · missing Google receipts '+String(row.history.missing_google??'?')+' · unresolved '+String(row.history.unresolved_receipts??'?')+'. Google purchase eligibility also requires current verified provider coverage.';
  status.textContent='Saved policy revision '+row.revision+' · tier version '+row.policy_version+'. No settings changed.';
 }
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;const desired=config(),expected=snapshot,audit=why();if(!audit)return;
  if(!['included','excluded'].includes(desired.self_recharge_policy)||!tiersValid(desired.tiers)){status.textContent='Choose the self-recharge policy and enter one to five increasing whole-coin thresholds with rewards from 1 to 1000000000.';return;}
  if(JSON.stringify(desired)===JSON.stringify(savedConfig(expected))){status.textContent='No changes to save.';return;}
  if(desired.enabled&&!expected.history_approved){status.textContent='Save the policy with claims OFF, then review and approve ready history before enabling claims.';return;}
  snapshot=null;const row=await run('owner_save_first_recharge_policy_v2',{p_config:desired,p_expected_revision:expected.revision,p_reason:audit},true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor||BigInt(row.revision)<=BigInt(expected.revision)||JSON.stringify(savedConfig(row))!==JSON.stringify(desired)){status.textContent='Save response unverified. Reload before another change.';return;}
  status.textContent='Policy saved and verified. Reload before another change.';
 };
 approve.onclick=async()=>{if(busy||!current()||!snapshot)return;const expected=snapshot,audit=why();if(!audit)return;
  if(expected.history_approved||!expected.history.ready||JSON.stringify(config())!==JSON.stringify(savedConfig(expected))||confirm.value!=='APPROVE HISTORY'){status.textContent='Reload or save pending changes, inspect ready history, and type APPROVE HISTORY.';return;}
  snapshot=null;const row=await run('owner_approve_first_recharge_history_v2',{p_expected_revision:expected.revision,p_fingerprint:expected.history_fingerprint,p_reason:audit},true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor||!row.history_approved||row.enabled!==expected.enabled||row.panel_visible!==expected.panel_visible||BigInt(row.revision)<=BigInt(expected.revision)){status.textContent='Review response unverified. Reload before another change.';return;}
  status.textContent='History approval verified. Claim and app visibility switches were preserved. Reload before another change.';
 };
 reload.onclick=read;await read();
}

const CARD_KEYS=['chhipkali','bandar','rabbit','mendhak'];
const CARD_NAMES=['Lizard','Monkey','Rabbit','Frog'];
const READINESS_FLAGS=['paid_enabled','reversal_ready','task_enabled','draft_ready','cosmetics_ready','cards_ready'];
const CARD_FLAGS=['enabled','initial_stock_zero','offer_ready','art_ready','coin_reward_ready'];
export function verifiedBundleReadiness(row,draftRevision){
 const r=row?.readiness;
 if(!r||r.schema_version!==1||!uint(draftRevision)||r.draft_revision!==draftRevision||typeof r.ready!=='boolean'||!READINESS_FLAGS.every(k=>typeof r[k]==='boolean')||!Array.isArray(r.cards)||r.cards.length!==4)return null;
 if(!CARD_KEYS.every(key=>r.cards.filter(x=>x?.gift_key===key).length===1)||!r.cards.every(x=>typeof x.required==='boolean'&&CARD_FLAGS.every(k=>typeof x[k]==='boolean')))return null;
 if(r.cards_ready!==r.cards.every(x=>!x.required||CARD_FLAGS.every(k=>x[k]))||r.ready!==READINESS_FLAGS.every(k=>r[k]))return null;
 return r;
}
export function bundleReadinessText(r){
 if(!r)return 'Activation requirements not verified. Reload saved bundle.';
 const checks=[['draft_ready','Five-tier draft'],['cosmetics_ready','Entry & Frame'],['paid_enabled','Verified paid USD'],['reversal_ready','Reversal verification'],['task_enabled','Task Center']];
 const ready=checks.filter(([k])=>r[k]).map(([,name])=>name);
 const blocked=checks.filter(([k])=>!r[k]).map(([,name])=>name);
 const art=r.cards.filter(x=>x.art_ready).length;
 const labels={enabled:'enable gift',initial_stock_zero:'zero legacy initial stock',offer_ready:'offer expiry & recipient',art_ready:'verified artwork',coin_reward_ready:'bounded coin reward'};
 const cardBlocks=CARD_KEYS.map((key,i)=>{const x=r.cards.find(c=>c.gift_key===key);const missing=CARD_FLAGS.filter(k=>!x[k]);return x.required&&missing.length?CARD_NAMES[i]+': '+missing.map(k=>labels[k]).join(', '):null;}).filter(Boolean);
 return (r.ready?'All activation requirements verified.':'Activation blocked.')+' Artwork '+art+'/4. '+(ready.length?'Ready: '+ready.join(', ')+'. ':'')+(blocked.length?'Required: '+blocked.join(', ')+'. ':'')+cardBlocks.join('; ')+(cardBlocks.length?'.':'');
}
function validBundleDraft(row,actor){
 return row?.schema_version===1&&row.actor_id===actor&&row.active===false&&row.draft_only===true&&uint(row.revision)&&uint(row.policy_version)&&uint(row.current_policy_version)&&Array.isArray(row.catalog)&&Array.isArray(row.tiers)&&row.tiers.length>=1&&row.tiers.length<=5&&new Set(row.tiers.map(t=>t.tier_key)).size===row.tiers.length&&row.tiers.every(t=>typeof t.tier_key==='string'&&uint(t.threshold_coins)&&Object.keys(t.cards||{}).sort().join()===CARD_KEYS.slice().sort().join());
}
export async function showFirstRechargeBundleEditor({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co'].includes(client?.supabaseUrl)||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Official backend and deadline required');
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),rows=E('div'),status=E('p'),effectiveStatus=E('p'),save=E('button','Save bundle draft'),refresh=E('button','Reload saved bundle'),activate=E('button','Activate saved bundle'),pause=E('button','Pause bundle'),close=E('button','Close');
 shell.className='dialog-card';dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','First Recharge bundle setup');status.setAttribute('role','status');save.type='submit';refresh.type=activate.type=pause.type=close.type='button';effectiveStatus.setAttribute('role','status');
 form.append(rows,save);shell.append(E('h3','First Recharge · bundle setup'),E('p','Choose one Store Entry, one Frame, durations and four Task Card quantities for each tier. Draft settings do not issue rewards or change existing claims.'),form,effectiveStatus,status,refresh,activate,pause,close);dialog.append(shell);document.body.append(dialog);
 let active=true,busy=false,snapshot=null,effective=null,dirty=false,actor=null,subscription=null,controller=null,fields=[];
 const live=()=>active&&isCurrent()&&dialog.isConnected;
 const readiness=()=>verifiedBundleReadiness(effective,snapshot?.revision);
 const lock=()=>{for(const x of form.querySelectorAll('input,select,button'))x.disabled=busy||!snapshot;refresh.disabled=busy;activate.disabled=busy||dirty||!snapshot||!effective||readiness()?.ready!==true||snapshot.tiers.length!==5||snapshot.tiers.some(t=>CARD_KEYS.some(k=>!Number.isInteger(t.cards[k])||t.cards[k]<0||t.cards[k]>9999))||(effective.enabled&&effective.draft_revision===snapshot.revision);pause.disabled=busy||!effective?.enabled;};
 const retire=()=>{active=false;controller?.abort();subscription?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();dialog.showModal();
 async function session(){const r=await client.auth.getSession();const s=r?.data?.session;if(r.error||!s?.user?.id||s.user.is_anonymous||!s.access_token||actor&&actor!==s.user.id||!live())throw Error('Owner account changed');actor=s.user.id;if(!subscription)subscription=client.auth.onAuthStateChange((_e,next)=>{if(next?.user?.id!==actor)dialog.close();})?.data?.subscription;return s;}
 async function run(name,args={}){if(busy||!live())throw Error('Editor unavailable');busy=true;lock();controller=new AbortController();const requestController=controller;let timer;
  try{return await Promise.race([(async()=>{const s=await session();if(requestController.signal.aborted||!live())throw Error('Request expired');let req=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof req.abortSignal==='function')req=req.abortSignal(requestController.signal);const r=await req;await session();if(requestController.signal.aborted||!live())throw Error('Request expired');if(r.error){const known=['Verified paid USD and complete draft required','Task Center program not enabled','Invalid five-tier menu','Eligible Store Entry and Frame required','Duration exceeds limit','Set each card quantity explicitly','Configure verified art, zero legacy initial stock, expiry and bounded Coin reward first','Bundle policy changed; reload'];throw Error(known.includes(r.error.message)?r.error.message:'Bundle backend unavailable or configuration changed.');}return r.data;})(),new Promise((_,reject)=>{timer=setTimeout(()=>{requestController.abort();reject(Error('Result unconfirmed. Reload saved bundle.'));},deadlineMs);})]);}finally{clearTimeout(timer);requestController.abort();busy=false;if(live())lock();}}
 const label=(text,input)=>{const l=E('label',text);l.append(input);return l;};
 function select(kind,code){const s=E('select'),empty=E('option','Choose '+kind);empty.value='';s.append(empty);for(const c of snapshot.catalog.filter(x=>x.kind===kind&&typeof x.code==='string'&&typeof x.name==='string')){const o=E('option',c.name);o.value=c.code;s.append(o);}s.value=code||'';return s;}
 function count(value,min,max){const n=E('input');n.type='number';n.min=String(min);n.max=String(max);n.step='1';n.required=true;n.value=value==null?'':String(value);return n;}
 function render(){dirty=false;rows.replaceChildren();fields=[];for(const t of snapshot.tiers){const group=E('fieldset'),heading=E('legend',('$'+({'1000000':'1','5000000':'5','10000000':'10','50000000':'50','100000000':'100'}[t.threshold_coins]||'?')+' verified paid recharge'));group.append(heading);
  const entry=select('entry',t.entry_code),frame=select('frame',t.frame_code),entryDays=count(t.entry_days,1,3650),frameDays=count(t.frame_days,1,3650),cards={};
  group.append(label('Entry',entry),label('Entry days',entryDays),label('Frame',frame),label('Frame days',frameDays));
  CARD_KEYS.forEach((k,i)=>{cards[k]=count(t.cards[k],0,9999);group.append(label(CARD_NAMES[i]+' cards',cards[k]));});
  fields.push({t,entry,frame,entryDays,frameDays,cards});rows.append(group);
 }}
 const number=(x,min,max)=>{if(!/^(0|[1-9][0-9]*)$/.test(x.value)||!Number.isSafeInteger(Number(x.value))||Number(x.value)<min||Number(x.value)>max)throw Error('Enter valid whole-number durations and card quantities.');return Number(x.value);};
 function payload(){return fields.map(f=>{if(!snapshot.catalog.some(c=>c.kind==='entry'&&c.code===f.entry.value)||!snapshot.catalog.some(c=>c.kind==='frame'&&c.code===f.frame.value))throw Error('Choose an available Entry and Frame.');return {tier_key:f.t.tier_key,threshold_coins:f.t.threshold_coins,entry_code:f.entry.value,entry_days:number(f.entryDays,1,3650),frame_code:f.frame.value,frame_days:number(f.frameDays,1,3650),cards:Object.fromEntries(CARD_KEYS.map(k=>[k,number(f.cards[k],0,9999)]))};});}
 const sortValue=x=>Array.isArray(x)?x.map(sortValue):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sortValue(x[k])])):x;
 const equal=(a,b)=>JSON.stringify(sortValue(a))===JSON.stringify(sortValue(b));
 function validateEffective(v){return v?.schema_version===4&&v.actor_id===actor&&uint(v.revision)&&typeof v.enabled==='boolean'&&(v.draft_revision===null||uint(v.draft_revision));}
 function showEffective(){effectiveStatus.textContent=effective?(effective.enabled?'Active bundle revision '+effective.revision+' · saved draft '+effective.draft_revision+'. ':'Bundle paused. ')+bundleReadinessText(readiness()):'Activation status unavailable. Reload saved bundle.';}
 async function readEffective(){effective=null;lock();try{const v=await run('owner_load_first_recharge_bundle_v4');if(!validateEffective(v))throw Error('Activation status unverified');effective=v;}catch(e){if(live())status.textContent=e.message;}finally{if(live()){showEffective();lock();}}}
 async function read(){if(busy||!live())return;snapshot=null;effective=null;lock();status.textContent='Loading saved bundle…';try{const row=await run('owner_load_first_recharge_bundle_draft_v1');if(!live())return;if(!validBundleDraft(row,actor)||row.policy_version!==row.current_policy_version)throw Error('Existing recharge policy changed. Bundle setup needs Owner review.');snapshot=row;render();status.textContent='Saved draft revision '+row.revision+' · No rewards issued by saving.';await readEffective();}catch(e){if(live())status.textContent=e.message;}finally{if(live())lock();}}
 form.addEventListener('input',()=>{dirty=true;lock();});form.addEventListener('change',()=>{dirty=true;lock();});
 async function setEffective(enabled){if(busy||!effective||!live()||enabled&&(!snapshot||dirty||activate.disabled))return;const old=effective,revision=snapshot?.revision||old.draft_revision;if(!revision)return;
 if(!document.defaultView?.confirm(enabled?'Activate this saved bundle for future verified first recharge claims? Existing claims remain unchanged.':'Pause new bundle claims? Existing receipts remain unchanged.'))return;
 effective=null;lock();status.textContent=enabled?'Checking verified activation requirements…':'Pausing bundle…';try{const row=await run('owner_set_first_recharge_bundle_v4',{p_revision:old.revision,p_draft_revision:revision,p_enabled:enabled});if(!live())return;if(!validateEffective(row)||row.enabled!==enabled||BigInt(row.revision)!==BigInt(old.revision)+1n||enabled&&row.draft_revision!==revision)throw Error('Policy response unconfirmed. Reload saved bundle.');effective=row;showEffective();status.textContent=enabled?'Active · verified new claims only.':'Paused · past claims retained.';await readEffective();}catch(e){if(live()){showEffective();status.textContent=e.message+' Reload saved bundle.';}}finally{if(live())lock();}}
 activate.onclick=()=>setEffective(true);pause.onclick=()=>setEffective(false);
 form.onsubmit=async event=>{event.preventDefault();if(busy||!snapshot||!live())return;let tiers;try{tiers=payload();}catch(e){status.textContent=e.message;return;}const old=snapshot;snapshot=null;lock();status.textContent='Saving exact bundle draft…';try{const row=await run('owner_save_first_recharge_bundle_draft_v1',{p_expected_revision:old.revision,p_policy_version:old.policy_version,p_tiers:tiers});if(!live())return;if(!validBundleDraft(row,actor)||row.policy_version!==old.policy_version||BigInt(row.revision)!==BigInt(old.revision)+1n||!equal(row.tiers,tiers))throw Error('Save response not verified. Reload the saved bundle.');snapshot=row;render();status.textContent='Saved and verified · Draft only. No rewards issued.';await readEffective();}catch(e){if(live())status.textContent=e.message;}finally{if(live())lock();}};
 refresh.onclick=read;await read();
}