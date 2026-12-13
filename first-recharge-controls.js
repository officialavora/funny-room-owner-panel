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
