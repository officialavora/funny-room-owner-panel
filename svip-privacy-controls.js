const valid=row=>row&&Number.isInteger(row.tier)&&row.tier>=1&&row.tier<=10&&typeof row.ghost_enabled==='boolean'&&typeof row.anti_enabled==='boolean'&&typeof row.revision==='string'&&/^(0|[1-9][0-9]*)$/.test(row.revision)&&BigInt(row.revision)<=9223372036854775807n;
export async function showSvipPrivacyControls({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co'].includes(client?.supabaseUrl))throw Error('Official backend required');
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),enabled=E('input'),anti=E('input'),tier=E('select'),reason=E('textarea'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','SVIP privacy tier policy');shell.className='dialog-card';status.setAttribute('role','status');
 enabled.type=anti.type='checkbox';enabled.name='enabled';anti.name='anti';tier.name='tier';for(let n=1;n<=10;n++){const o=E('option','SVIP '+n);o.value=String(n);tier.append(o);}reason.name='reason';reason.maxLength=500;
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save tier policy'),reload=E('button','Reload saved policy'),close=E('button','Close');save.type='submit';reload.type=close.type='button';
 form.append(field('Tier',tier),field('Ghost Visit available',enabled),field('Anti-tracking available',anti),field('Audit reason · 5–500 characters',reason),save);
 shell.append(E('h3','SVIP privacy tier policy'),E('p','Choose availability per SVIP tier. Members must enable their own privacy preferences. Reading this dialog changes no policy or membership. Existing anonymous visits remain anonymous.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,actor=null,subscription,snapshot=null,rows=[],expired=false;
 const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of [...pending])stop()};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};
 const disable=value=>{for(const input of [enabled,anti,tier,reason,save])input.disabled=value};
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
 function selectTier(){snapshot=rows.find(x=>x.tier===Number(tier.value));if(!snapshot){disable(true);return;}enabled.checked=snapshot.ghost_enabled;anti.checked=snapshot.anti_enabled;reason.value='';disable(false);status.textContent='Saved tier '+snapshot.tier+' · revision '+snapshot.revision+'. No settings changed.';}
 async function read(){if(busy||!current())return;snapshot=null;rows=[];const result=await run('owner_load_svip_privacy_policies_v4');if(!current()||result===undefined)return;
  if(!result||result.actor_id!==actor||!Array.isArray(result.rows)||result.rows.length!==10||!result.rows.every(valid)||new Set(result.rows.map(x=>x.tier)).size!==10){status.textContent='Policy response unverified. Reload before editing.';return;}
  rows=result.rows;selectTier();
 }
 tier.onchange=selectTier;
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;
  const why=reason.value.trim(),desired=enabled.checked,desiredAnti=anti.checked,expected=snapshot;
  if(Array.from(why).length<5||Array.from(why).length>500){status.textContent='Enter an audit reason of 5–500 characters.';return;}
  if(desired===expected.ghost_enabled&&desiredAnti===expected.anti_enabled){status.textContent='No changes to save.';return;}
  snapshot=null;rows=[];
  const row=await run('owner_save_svip_privacy_policy_v4',{p_tier:expected.tier,p_ghost_enabled:desired,p_anti_enabled:desiredAnti,p_expected_revision:expected.revision,p_reason:why},true);
  if(!current()||row===undefined)return;
  if(!valid(row)||row.actor_id!==actor||row.tier!==expected.tier||row.revision!==String(BigInt(expected.revision)+1n)||row.ghost_enabled!==desired||row.anti_enabled!==desiredAnti){status.textContent='Save response unverified. Reload before another change.';return;}
  status.textContent='Policy saved and verified. Reload before another change.';
 };
 reload.onclick=read;await read();
}
