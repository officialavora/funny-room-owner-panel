const valid=row=>row&&typeof row.hidden==='boolean'&&typeof row.revision==='string'&&/^(0|[1-9][0-9]*)$/.test(row.revision)&&BigInt(row.revision)<=9223372036854775807n;
export async function showRoomDiscoveryControls({client,document,publicId,isCurrent=()=>true,deadlineMs=15000}){
 if(!['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co'].includes(client?.supabaseUrl))throw Error('Official backend required');
 if(typeof publicId!=='string'||!/^[1-9][0-9]{0,17}$/.test(publicId))throw Error('Exact room ID required');
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),enabled=E('input'),reason=E('textarea'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Room discovery visibility');shell.className='dialog-card';status.setAttribute('role','status');
 enabled.type='checkbox';enabled.name='enabled';reason.name='reason';reason.maxLength=500;
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save discovery visibility'),reload=E('button','Reload saved policy'),close=E('button','Close');save.type='submit';reload.type=close.type='button';
 form.append(field('Hide this room from discovery',enabled),field('Audit reason · 5–500 characters',reason),save);
 shell.append(E('h3','Room discovery visibility'),E('p','Control the discovery listing for this room. Existing locks, admission, membership and direct entry policies remain separate. Hiding also excludes the room from recommendations and country room counts.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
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
 async function read(){if(busy||!current())return;snapshot=null;const row=await run('owner_load_room_discovery_policy_v2',{p_room_public_id:publicId});if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor||row.room_public_id!==publicId){status.textContent='Policy response unverified. Reload before editing.';return;}
  snapshot=row;enabled.checked=row.hidden;reason.value='';disable(false);status.textContent='Saved listing state: '+(row.hidden?'Hidden':'Listed')+' · revision '+row.revision+'. No settings changed.';
 }
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;
  const why=reason.value.trim(),desired=enabled.checked,expected=snapshot;
  if(Array.from(why).length<5||Array.from(why).length>500){status.textContent='Enter an audit reason of 5–500 characters.';return;}
  if(desired===expected.hidden){status.textContent='No changes to save.';return;}
  snapshot=null;
  const row=await run('owner_save_room_discovery_policy_v2',{p_room_public_id:publicId,p_hidden:desired,p_expected_revision:expected.revision,p_reason:why},true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor||row.room_public_id!==publicId||row.revision!==String(BigInt(expected.revision)+1n)||row.hidden!==desired){status.textContent='Save response unverified. Reload before another change.';return;}
  status.textContent='Policy saved and verified. Reload before another change.';
 };
 reload.onclick=read;await read();
}
