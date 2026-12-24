const keys=['actor_id','environment','revision','enabled','site_enabled','rewards_enabled'];
export function validateFestivalVisibility(v,actor,lane){
 return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))&&v.actor_id===actor&&v.environment===lane&&typeof v.revision==='string'&&/^[1-9]\d{0,18}$/.test(v.revision)&&['enabled','site_enabled','rewards_enabled'].every(k=>typeof v[k]==='boolean')?v:null;
}
export async function attachFestivalPublicVisibility({root,client,actor,lane,isCurrent,onSaved=()=>{}}){
 const doc=root.ownerDocument,current=()=>root.isConnected&&isCurrent();let busy=false,receipt=null;
 const el=(tag,s)=>{const n=doc.createElement(tag);n.textContent=s;return n};
 const status=el('p','Checking Festival visibility…');status.setAttribute('role','status');const heading=el('h4','Festival Rewards · public website');const note=el('p','This separate category controls website metadata only. It does not publish, enable, settle or change any event or Coins. Existing site and Rewards master controls still apply.');
 const form=el('form',''),label=el('label',''),box=doc.createElement('input');box.type='checkbox';label.append(box,doc.createTextNode(' Show Festival rewards on public website'));const reason=doc.createElement('textarea');reason.placeholder='Audit reason (5–500 characters)';reason.minLength=5;reason.maxLength=500;reason.required=true;const save=el('button','Save Festival visibility');save.type='submit';const reload=el('button','Refresh Festival visibility');reload.type='button';form.append(label,reason,save);form.hidden=true;root.replaceChildren(heading,note,status,reload,form);
 async function rpc(name,args={}){
  if(!current())throw Error('Owner view changed');const before=await client.auth.getSession();const token=before?.data?.session?.access_token;
  if(before.error||before.data?.session?.user?.id!==actor||!token||!current())throw Error('Session changed');
  const result=await client.rpc(name,args).setHeader('Authorization','Bearer '+token);const after=await client.auth.getSession();
  if(result.error||after.error||after.data?.session?.user?.id!==actor||!current())throw Error('Receipt unavailable');
  const v=validateFestivalVisibility(result.data,actor,lane);if(!v)throw Error('Invalid receipt');return v;
 }
 const lock=v=>{busy=v;[box,reason,save,reload].forEach(n=>n.disabled=v)};
 const show=v=>{if(!current())return;receipt=v;box.checked=v.enabled;reason.value='';form.hidden=false;status.textContent='Verified '+lane+' · revision '+v.revision+' · '+(v.enabled&&v.site_enabled&&v.rewards_enabled?'Visible':'Hidden');};
 const load=async()=>{if(!current()||busy)return;lock(true);receipt=null;form.hidden=true;try{show(await rpc('owner_load_festival_public_visibility_v1'))}catch{if(current())status.textContent='Festival visibility unavailable; no change made.'}finally{if(current())lock(false)}};
 reload.addEventListener('click',load);form.addEventListener('submit',async ev=>{ev.preventDefault();if(!current()||busy||!receipt)return;const r=reason.value.trim();if(r.length<5||r.length>500)return;const old=receipt,enabled=box.checked;lock(true);try{const saved=await rpc('owner_save_festival_public_visibility_v1',{p_expected_revision:old.revision,p_enabled:enabled,p_reason:r});if(saved.enabled!==enabled||BigInt(saved.revision)!==BigInt(old.revision)+(old.enabled===enabled?0n:1n))throw Error('Unexpected revision');show(saved);onSaved();}catch{if(current()){receipt=null;form.hidden=true;status.textContent='Save outcome unverified. Refresh before any retry.'}}finally{if(current())lock(false)}});
 await load();return {load};
}
