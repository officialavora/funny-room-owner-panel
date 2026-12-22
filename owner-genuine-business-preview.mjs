export function mountGenuineBusinessPreview(root,{client,actor,isCurrent}){
 if(!root||!actor||!isCurrent())return;
 const doc=root.ownerDocument,make=(tag,s)=>{const e=doc.createElement(tag);e.textContent=s;return e;};
 const title=make('h3','Business Start Preview');
 const detail=make('p','Read-only. All banners, IDs, roles and memberships, rooms, relations, Moments, media, existing settings, balances, accounting and backups are protected. There is no reset or backup execution here.');
 const go=make('button','Check preservation');go.type='button';
 const status=make('output','No target or counter selected.');status.setAttribute('aria-live','polite');
 const gates=doc.createElement('ul');root.replaceChildren(title,detail,go,status,gates);
 let busy=false;
 const current=()=>root.isConnected&&isCurrent();
 go.onclick=async()=>{
  if(busy||!current())return;
  busy=true;go.disabled=true;status.textContent='Checking preserved areas…';gates.replaceChildren();
  try{
   const {data:s}=await client.auth.getSession();
   if(!current())return;
   if(s?.session?.user?.id!==actor)throw Error('Founder sign-in changed.');
   const {data:d,error}=await client.rpc('owner_genuine_business_preflight_v1');if(!current())return;
   const safe=d?.kind==='genuine_business_preservation_preflight_v1'&&d.state==='execution_held'&&d.execution_allowed===false&&d.operation_created===false&&d.reset_requested===false&&d.backup_created===false&&d.target_scope===null&&Array.isArray(d.selected_reset_categories)&&d.selected_reset_categories.length===0&&Array.isArray(d.baseline_catalog_missing)&&Array.isArray(d.remaining_gates);
   if(error||!safe)throw Error('Preservation check could not be verified.');
   status.textContent=d.baseline_catalog_missing.length?'Required catalog coverage is missing. Nothing changed.':'Required database catalog entries are present. Nothing changed.';
   for(const reason of d.remaining_gates)if(typeof reason==='string')gates.append(make('li',reason));
  }catch(error){if(current())status.textContent=(error.message||'Preview is unavailable.')+' No reset was requested.';}
  finally{busy=false;if(current())go.disabled=false;}
 };
}
