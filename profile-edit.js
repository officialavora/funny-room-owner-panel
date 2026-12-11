const count=value=>Array.from(value).length;
export async function showProfileEdit({client,document,publicId,isCurrent=()=>true,deadlineMs=15000}){
 if(typeof publicId==='number'&&!Number.isSafeInteger(publicId))throw Error('Invalid permanent ID');
 const id=String(publicId??'').trim();
 if(!/^[1-9]\d{0,18}$/.test(id)||BigInt(id)>9223372036854775807n)throw Error('Invalid permanent ID');
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),form=E('form'),name=E('input'),bio=E('textarea'),reason=E('textarea');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Edit user profile');shell.className='dialog-card';
 name.name='display_name';bio.name='bio';reason.name='reason';name.maxLength=80;bio.maxLength=480;reason.maxLength=1000;
 const field=(text,input)=>{const label=E('label',text);label.append(input);return label};
 const save=E('button','Save verified changes'),reload=E('button','Reload server profile (discards unsaved edits)'),close=E('button','Close'),status=E('p');
 save.type='submit';reload.type=close.type='button';status.setAttribute('role','status');
 form.append(field('Display name',name),field('Bio',bio),field('Audit reason (8–500 characters)',reason),save);
 shell.append(E('h3','Edit user · ID '+id),E('p','This editor changes name and bio only. Existing profile media and account rights are preserved.'),form,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,snapshot=null,actor=null,subscription,expired=false;
 const pending=new Set(),current=()=>live&&isCurrent();
 const cancel=()=>{for(const stop of [...pending])stop()};
 const retire=()=>{if(!live)return;live=false;cancel();subscription?.unsubscribe?.();dialog.remove()};
 const disable=value=>{for(const input of [name,bio,reason,save])input.disabled=value};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();dialog.showModal();
 async function bounded(read){let stop;const controller=new AbortController();
  try{return await Promise.race([Promise.resolve().then(()=>{if(expired||!current())throw Error();const result=read();return typeof result?.abortSignal==='function'?result.abortSignal(controller.signal):result}),new Promise((_,reject)=>{stop=()=>{controller.abort();reject(Error('Retired'))};pending.add(stop)})]);}
  finally{pending.delete(stop)}
 }
 async function auth(){const r=await bounded(()=>client.auth.getUser());const next=r.data?.user?.id;
  if(r.error||!next||actor&&next!==actor)throw Error();actor=next;
  if(!subscription)subscription=client.auth.onAuthStateChange?.((_event,session)=>{if(session?.user?.id!==actor)dialog.close()})?.data?.subscription;
 }
 const valid=row=>row&&typeof row==='object'&&!Array.isArray(row)&&typeof row.public_id==='string'&&row.public_id===id&&typeof row.display_name==='string'&&typeof row.bio==='string'&&typeof row.revision==='string'&&Number.isFinite(Date.parse(row.revision));
 async function run(action,write=false){
  if(busy||!current())return;busy=true;expired=false;disable(true);reload.disabled=true;status.textContent=write?'Verifying profile update…':'Loading authorized profile…';
  const timer=setTimeout(()=>{expired=true;cancel()},deadlineMs);
  try{await auth();if(!current())return;const result=await bounded(action);if(!current())return;
   await auth();if(!current())return;if(result.error||!valid(result.data))throw Error();return result.data;
  }catch{cancel();if(current())status.textContent=write?'Outcome not verified. Reload the server profile before another change.':'Profile could not be verified for this account and user scope.';}
  finally{clearTimeout(timer);busy=false;if(live&&!isCurrent()){dialog.close();retire()}else if(current())reload.disabled=false;}
 }
 async function read(){if(busy||!current())return;snapshot=null;
  const row=await run(()=>client.rpc('owner_load_profile_edit_v1',{p_public_id:id}));if(!current()||!row)return;
  snapshot=row;name.value=row.display_name;bio.value=row.bio;reason.value='';disable(false);status.textContent='Verified current profile. Add an audit reason before saving.';
 }
 form.onsubmit=async event=>{event.preventDefault();if(busy||!current()||!snapshot)return;
  const display=name.value.trim(),description=bio.value.trim(),why=reason.value.trim();
  const patch={};if(name.value!==snapshot.display_name&&display!==snapshot.display_name)patch.display_name=display;if(bio.value!==snapshot.bio&&description!==snapshot.bio)patch.bio=description;
  if(('display_name' in patch&&(count(display)<2||count(display)>40))||('bio' in patch&&count(description)>240)||count(why)<8||count(why)>500){status.textContent='Check name (2–40), bio (0–240) and reason (8–500) characters.';return;}
  if(!Object.keys(patch).length){status.textContent='No profile changes to save.';return;}
  const expected=snapshot; snapshot=null;
  const row=await run(()=>client.rpc('owner_patch_user_profile_v1',{p_public_id:id,p_patch:patch,p_expected_updated_at:expected.revision,p_reason:why}),true);
  if(!current()||!row)return;
  if(Object.entries(patch).some(([key,value])=>row[key]!==value)||row.revision===expected.revision){status.textContent='Update response not verified. Reload before another change.';return;}
  status.textContent='Profile update verified. Reload before another change.';
 };
 reload.onclick=read;await read();
}
