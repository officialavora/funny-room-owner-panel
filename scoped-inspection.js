// Read only the rows already authorized by the existing staff directory RPCs.
export async function showScopedInspection({kind,publicId,client,document,isCurrent=()=>true}){
 const id=String(publicId??'');
 if(!['user','room'].includes(kind)||!/^[1-9][0-9]*$/.test(id))throw Error('A valid permanent ID is required.');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const dialog=document.createElement('dialog');
 dialog.setAttribute('data-scoped-inspection','');
 dialog.setAttribute('aria-label',kind==='user'?'User details':'Room details');
 const form=document.createElement('form');form.method='dialog';form.className='dialog-card';
 const title=document.createElement('h3');title.textContent=kind==='user'?'User details':'Room details';
 const content=document.createElement('div');content.textContent='Loading authorized details…';
 const close=document.createElement('button');close.type='submit';close.className='primary';close.textContent='Close';
 form.append(title,content,close);dialog.append(form);document.body.append(dialog);
 let live=true,subscription;
 const retire=()=>{live=false;subscription?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});
 dialog.addEventListener('cancel',retire,{once:true});
 dialog.showModal();
 const current=()=>live&&isCurrent();
 async function bounded(read){
  let timer;
  try{return await Promise.race([Promise.resolve().then(read),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Details took too long. Close and try again.')),15000);})]);}
  finally{clearTimeout(timer);}
 }
 try{
  const first=await bounded(()=>client.auth.getUser());
  if(!current())return;
  const actor=first.data?.user?.id;
  if(first.error||!actor)throw Error('Sign in again to inspect this record.');
  subscription=client.auth.onAuthStateChange?.((_event,session)=>{if(session?.user?.id!==actor){dialog.close();retire();}})?.data?.subscription;
  const name=kind==='user'?'staff_list_users_v2':'staff_list_rooms';
  const args=kind==='user'?{p_search:id,p_limit:100}:{p_live_only:false,p_search:id,p_limit:100};
  const result=await bounded(()=>client.rpc(name,args));
  if(!current())return;
  const latest=await bounded(()=>client.auth.getUser());
  if(!current())return;
  if(latest.error||latest.data?.user?.id!==actor)throw Error('Account changed. Reopen this record.');
  if(result.error)throw Error('These details are unavailable in your current scope.');
  if(!Array.isArray(result.data))throw Error('Details could not be verified.');
  const matches=result.data.filter(row=>row&&String(row.public_id)===id);
  if(matches.length!==1)throw Error('This exact record is unavailable in your current scope.');
  const row=matches[0];
  const fields=kind==='user'?[['ID','public_id'],['Name','display_name'],['Country','country_code'],['Status','status'],['Level','level'],['VIP level','vip_level'],['Online','is_online'],['Created','created_at']]:[['ID','public_id'],['Room','name'],['Country','country_code'],['Owner ID','owner_public_id'],['Owner','owner_name'],['Live','is_live'],['Locked','is_locked'],['Mode','room_mode'],['Seats','seat_count'],['Members','member_count'],['Seated','seated_count'],['Created','created_at']];
  content.replaceChildren();
  const list=document.createElement('dl');
  for(const [label,key] of fields){
   const term=document.createElement('dt'),value=document.createElement('dd');
   term.textContent=label;value.textContent=typeof row[key]==='boolean'?(row[key]?'Yes':'No'):String(row[key]??'—');
   list.append(term,value);
  }
  content.append(list);
 }catch(error){if(current()){content.textContent=error.message;content.setAttribute('role','alert');}}
 finally{if(live&&!isCurrent()){dialog.close();retire();}}
}
