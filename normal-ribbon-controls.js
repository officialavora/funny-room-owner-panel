export const parseRibbonDuration=value=>/^\d{1,13}$/.test(value.trim())&&Number.isSafeInteger(Number(value.trim()))&&Number(value.trim())<=10000&&Number(value.trim())>=1000?Number(value.trim()):null;
const valid=row=>row&&typeof row.enabled==='boolean'&&Number.isSafeInteger(row.duration_ms)&&row.duration_ms>=1000&&row.duration_ms<=10000&&typeof row.revision==='string'&&Number.isFinite(Date.parse(row.revision));
export async function showNormalRibbonControls({client,document,isCurrent=()=>true,deadlineMs=15000,requestId=()=>crypto.randomUUID()}){
 if(!['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co'].includes(client?.supabaseUrl))throw Error('Official backend required');
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),enabled=E('input'),duration=E('input'),reason=E('textarea'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Normal gift ribbon');shell.className='dialog-card';status.setAttribute('role','status');
 enabled.type='checkbox';enabled.name='enabled';duration.name='duration';duration.inputMode='numeric';reason.name='reason';reason.maxLength=500;
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save ribbon policy'),reload=E('button','Reload saved policy'),close=E('button','Close');save.type='submit';reload.type=close.type='button';
 form.append(field('Enable ordinary gift ribbon',enabled),field('Display duration · milliseconds',duration),field('Audit reason · 5–500 characters',reason),save);
 shell.append(E('h3','Normal gift ribbon'),E('p','Displays recent ordinary gifts from eligible public unlocked rooms. Lucky gifts, blocked users, private rooms and reversed receipts are excluded. This does not change gift sending, wallet balances or the Grab bar.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,actor=null,subscription,snapshot=null,expired=false;
 const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of [...pending])stop()};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};
 const disable=value=>{for(const input of [enabled,duration,reason,save])input.disabled=value};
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
 async function read(){if(busy||!current())return;snapshot=null;const row=await run('owner_load_normal_gift_ribbon_policy_v1');if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor){status.textContent='Policy response unverified. Reload before editing.';return;}
  snapshot=row;enabled.checked=row.enabled;duration.value=String(row.duration_ms);reason.value='';disable(false);status.textContent='Saved panel state: '+(row.enabled?'ON':'OFF')+' · revision '+row.revision+'. No settings changed.';
 }
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;
  const duration_ms=parseRibbonDuration(duration.value),why=reason.value.trim(),desired=enabled.checked,expected=snapshot;
  if(duration_ms===null){status.textContent='Enter whole milliseconds from 1,000 to 10,000.';return;}
  if(Array.from(why).length<5||Array.from(why).length>500){status.textContent='Enter an audit reason of 5–500 characters.';return;}
  if(desired===expected.enabled&&duration_ms===expected.duration_ms){status.textContent='No changes to save.';return;}
  snapshot=null;
  const row=await run('owner_save_normal_gift_ribbon_policy_v1',{p_enabled:desired,p_duration_ms:duration_ms,p_expected_updated_at:expected.revision,p_reason:why},true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor||row.revision===expected.revision||row.enabled!==desired||row.duration_ms!==duration_ms){status.textContent='Save response unverified. Reload before another change.';return;}
  status.textContent='Policy saved and verified. Reload before another change.';
 };
 reload.onclick=read;await read();
}
