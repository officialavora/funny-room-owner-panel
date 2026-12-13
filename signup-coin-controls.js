export const parseCoinAmount=value=>/^\d{1,13}$/.test(value.trim())&&Number.isSafeInteger(Number(value.trim()))&&Number(value.trim())<=1000000000000?Number(value.trim()):null;
const valid=row=>row&&typeof row.enabled==='boolean'&&Number.isSafeInteger(row.amount)&&row.amount>=0&&row.amount<=1000000000000&&typeof row.revision==='string'&&Number.isFinite(Date.parse(row.revision));
export async function showSignupCoinControls({client,document,isCurrent=()=>true,deadlineMs=15000,requestId=()=>crypto.randomUUID()}){
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),enabled=E('input'),coins=E('input'),reason=E('textarea'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Signup coin reward');shell.className='dialog-card';status.setAttribute('role','status');
 enabled.type='checkbox';enabled.name='enabled';coins.name='coins';coins.inputMode='numeric';reason.name='reason';reason.maxLength=500;
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save signup reward'),reload=E('button','Reload saved policy'),close=E('button','Close');save.type='submit';reload.type=close.type='button';
 form.append(field('Enable one-time signup coins',enabled),field('Coins per new account',coins),field('Audit reason · 5–500 characters',reason),save);
 shell.append(E('h3','Signup coin reward'),E('p','One-time welcome coins use the existing server reward engine. Saving affects future accounts only. Daily rewards, previous credits and wallet history are separate.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,actor=null,subscription,snapshot=null,expired=false;
 const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of [...pending])stop()};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};
 const disable=value=>{for(const input of [enabled,coins,reason,save])input.disabled=value};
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
 async function read(){if(busy||!current())return;snapshot=null;const row=await run('owner_load_signup_coin_policy_v1');if(!current()||row===undefined)return;
  if(!valid(row)){status.textContent='Policy response unverified. Reload before editing.';return;}
  snapshot=row;enabled.checked=row.enabled;coins.value=String(row.amount);reason.value='';disable(false);status.textContent='Saved panel state: '+(row.enabled?'ON':'OFF')+' · revision '+row.revision+'. No settings changed.';
 }
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;
  const amount=parseCoinAmount(coins.value),why=reason.value.trim(),desired=enabled.checked,expected=snapshot;
  if(amount===null){status.textContent='Enter whole coins from 0 to 1,000,000,000,000.';return;}
  if(Array.from(why).length<5||Array.from(why).length>500){status.textContent='Enter an audit reason of 5–500 characters.';return;}
  if(desired===expected.enabled&&amount===expected.amount){status.textContent='No changes to save.';return;}
  snapshot=null;
  const row=await run('owner_save_signup_coin_policy_v1',{p_enabled:desired,p_amount:amount,p_expected_updated_at:expected.revision,p_reason:why},true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.revision===expected.revision||row.enabled!==desired||row.amount!==amount){status.textContent='Save response unverified. Reload before another change.';return;}
  status.textContent='Policy saved and verified. Reload before another change.';
 };
 reload.onclick=read;await read();
}
