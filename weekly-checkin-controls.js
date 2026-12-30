const valid=row=>row&&typeof row.enabled==='boolean'&&typeof row.legacy_daily_enabled==='boolean'&&typeof row.revision==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(row.revision)&&row.timezone==='Asia/Riyadh'&&row.claim_mode==='manual'&&row.reset_on_missed===false&&JSON.stringify(row.schedule)==='[500,1000,2000,3000,4000,5000,10000]'&&(row.activation_at===null||typeof row.activation_at==='string'&&Number.isFinite(Date.parse(row.activation_at)));
export async function showWeeklyCheckinControls({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co'].includes(client?.supabaseUrl))throw Error('Official backend required');
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),enabled=E('input'),reason=E('textarea'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Weekly check-in policy');shell.className='dialog-card';status.setAttribute('role','status');
 enabled.type='checkbox';enabled.name='enabled';reason.name='reason';reason.maxLength=500;
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save weekly availability'),reload=E('button','Reload saved policy'),close=E('button','Close');save.type='submit';reload.type=close.type='button';
 form.append(field('Weekly manual check-in enabled',enabled),field('Audit reason · 5–500 characters',reason),save);
 shell.append(E('h3','Weekly check-in policy'),E('p','Seven recurring rewards: 500 / 1000 / 2000 / 3000 / 4000 / 5000 / 10000 coins. Manual claim, Asia/Riyadh midnight, missed days do not reset progress. Existing signup coins and legacy daily preferences are preserved. Legacy daily must be OFF before enabling; the server prevents same-day double credits.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,actor=null,subscription,snapshot=null,expired=false;
 const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of [...pending])stop()};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};
 const disable=value=>{for(const input of [enabled,reason,save])input.disabled=value};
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
 async function read(){if(busy||!current())return;snapshot=null;const row=await run('owner_load_weekly_checkin_policy_v1');if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor){status.textContent='Policy response unverified. Reload before editing.';return;}
  snapshot=row;enabled.checked=row.enabled;reason.value='';disable(false);status.textContent='Saved weekly policy: '+(row.enabled?'ON':'OFF')+' · legacy daily '+(row.legacy_daily_enabled?'ON':'OFF')+' · revision '+row.revision+'. No settings changed.';
 }
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;
  const why=reason.value.trim(),desired=enabled.checked,expected=snapshot;
  if(Array.from(why).length<5||Array.from(why).length>500){status.textContent='Enter an audit reason of 5–500 characters.';return;}
  if(desired===expected.enabled){status.textContent='No changes to save.';return;}
  if(desired&&expected.legacy_daily_enabled){status.textContent='Legacy daily is ON. Review that policy before enabling weekly check-in.';return;}
  snapshot=null;
  const row=await run('owner_save_weekly_checkin_policy_v1',{p_enabled:desired,p_expected_revision:expected.revision,p_reason:why},true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor||row.revision===expected.revision||row.enabled!==desired){status.textContent='Save response unverified. Reload before another change.';return;}
  status.textContent='Policy saved and verified. Reload before another change.';
 };
 reload.onclick=read;await read();
 if(current()&&actor){const future=E('div');shell.append(future);const fc=()=>current()&&future.isConnected&&dialog.isConnected;try{const {mountWeeklyCheckinFutureSchedule}=await import('./weekly-checkin-future-rate-held.mjs?v=20261230-future-held-115bd129f1b2');if(fc())await mountWeeklyCheckinFutureSchedule({root:future,client,actor,origin:client.supabaseUrl,isCurrent:fc});}catch{if(fc())future.textContent='Future rate proposal unavailable. Existing weekly policy unchanged.';}}
}
