export function parseRoomIds(value){
 const text=value.trim();if(!text)return [];
 const ids=text.split(',').map(x=>x.trim());
 if(ids.length>3||ids.some(x=>!/^\d{1,15}$/.test(x)||BigInt(x)<=0n||BigInt(x)>=1000000000000000n))return null;
 const numbers=ids.map(Number);return new Set(numbers).size===numbers.length?numbers:null;
}
const valid=row=>row&&typeof row.enabled==='boolean'&&Number.isSafeInteger(row.revision)&&row.revision>=0&&Array.isArray(row.roomIds)&&row.roomIds.length<=3&&row.roomIds.every(x=>Number.isSafeInteger(x)&&x>0&&x<1000000000000000)&&new Set(row.roomIds).size===row.roomIds.length;
export async function showSignupRoomControls({client,document,isCurrent=()=>true,deadlineMs=15000,requestId=()=>crypto.randomUUID()}){
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),enabled=E('input'),rooms=E('input'),reason=E('textarea'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','New ID room suggestion');shell.className='dialog-card';status.setAttribute('role','status');
 enabled.type='checkbox';enabled.name='enabled';rooms.name='room_ids';reason.name='reason';reason.maxLength=500;
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save room suggestion'),reload=E('button','Reload saved policy'),close=E('button','Close');save.type='submit';reload.type=close.type='button';
 form.append(field('Show room suggestion after new ID setup',enabled),field('Public room IDs · up to 3, comma separated',rooms),field('Audit reason · 8–500 characters',reason),save);
 shell.append(E('h3','New ID room suggestion'),E('p','The server keeps this policy ready. The switch controls whether new users see it. Blank room IDs use the existing BABY-room fallback. Rooms must be public and unlocked when enabling.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,actor=null,subscription,snapshot=null,expired=false;
 const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of [...pending])stop()};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};
 const disable=value=>{for(const input of [enabled,rooms,reason,save])input.disabled=value};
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
 async function read(){if(busy||!current())return;snapshot=null;const row=await run('owner_read_signup_room_suggestion_v1');if(!current()||row===undefined)return;
  if(!valid(row)){status.textContent='Policy response unverified. Reload before editing.';return;}
  snapshot=row;enabled.checked=row.enabled;rooms.value=row.roomIds.join(', ');reason.value='';disable(false);status.textContent='Saved panel state: '+(row.enabled?'ON':'OFF')+' · revision '+row.revision+'. No settings changed.';
 }
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;
  const ids=parseRoomIds(rooms.value),why=reason.value.trim(),desired=enabled.checked,expected=snapshot;
  if(ids===null){status.textContent='Enter up to 3 different positive room IDs.';return;}
  if(Array.from(why).length<8||Array.from(why).length>500){status.textContent='Enter an audit reason of 8–500 characters.';return;}
  if(desired===expected.enabled&&JSON.stringify(ids)===JSON.stringify(expected.roomIds)){status.textContent='No changes to save.';return;}
  snapshot=null;
  const row=await run('owner_save_signup_room_policy_v2',{p_enabled:desired,p_room_ids:ids,p_expected_revision:expected.revision,p_reason:why,p_request_id:requestId()},true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.revision!==expected.revision+1||row.enabled!==desired||JSON.stringify(row.roomIds)!==JSON.stringify(ids)){status.textContent='Save response unverified. Reload before another change.';return;}
  status.textContent='Policy saved and verified. Reload before another change.';
 };
 reload.onclick=read;await read();
}
