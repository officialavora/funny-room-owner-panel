// Existing Owner Command session, existing backend, no new login or wallet route.
export function relationshipId(value){
 const s=String(value??'').trim(), n=Number(s);
 if(!/^\d+$/.test(s)||!Number.isSafeInteger(n)||n<1)throw Error('Enter a valid permanent user ID.');
 return n;
}
export function relationshipMonth(value){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))throw Error('Choose an effective month.');
 return value+'-01';
}
export function nextRiyadhMonth(now=new Date()){
 const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit'}).formatToParts(now);
 const y=Number(parts.find(p=>p.type==='year').value),m=Number(parts.find(p=>p.type==='month').value);
 return new Date(Date.UTC(y,m,1)).toISOString().slice(0,7);
}
export function membershipPayload(subject,kind,from,destination,role,reason,request){
 if(!['agency','family'].includes(kind)||(!from&&!destination))throw Error('Choose the source or destination.');
 if(from&&!subject[kind].memberships.some(m=>m.organization_id===from))throw Error('Source changed. Reload.');
 if(destination&&(!['member','host','admin','manager'].includes(role)||!destination.owner_public_id))throw Error('Destination or role invalid.');
 if(subject[kind].owned.length)throw Error('Organization owner is protected. Use the separate ownership procedure.');
 return {p_public_id:relationshipId(subject.public_id),p_kind:kind,p_from:from||null,p_to:destination?.organization_id||null,p_to_owner_public_id:destination?relationshipId(destination.owner_public_id):null,p_role:destination?role:null,p_expected:subject[kind],p_reason:reason,p_request:request};
}
export function bdPayload(subject,parent,month,reason,request){
 if(!subject.agency.owned.length)throw Error('Select an active agency owner.');
 const effective=relationshipMonth(month), existing=subject.bd_links.find(x=>x.month===effective);
 return {p_owner_public_id:relationshipId(subject.public_id),p_bd_public_id:parent?relationshipId(parent.public_id):null,p_month:effective,p_expected_version:Number(existing?.version||0),p_reason:reason,p_request:request};
}
export function staffPayload(subject,parent,reason,request){
 if(!parent||subject.staff.assignments.length!==1||relationshipId(subject.public_id)===relationshipId(parent.public_id))throw Error('Select a different eligible parent and one unambiguous managed assignment.');
 return {p_public_id:relationshipId(subject.public_id),p_parent_public_id:relationshipId(parent.public_id),p_expected:subject.staff,p_reason:reason,p_request:request};
}
export function validateRelationshipReceipt(result,payload,operation){
 const user=payload.p_public_id??payload.p_owner_public_id;
 if(!result||result.request_id!==payload.p_request||result.operation!==operation||Number(result.public_id)!==user||!result.after)throw Error('Receipt could not be verified. Reload record before another action.');
 if(operation==='membership'){
  const a=result.after.memberships;
  if(!Array.isArray(a)||result.kind!==payload.p_kind)throw Error('Membership receipt invalid.');
  if(payload.p_to&&!a.some(x=>x.organization_id===payload.p_to&&x.role===payload.p_role&&Number(x.owner_public_id)===payload.p_to_owner_public_id))throw Error('Destination not confirmed.');
  if(payload.p_from&&payload.p_from!==payload.p_to&&a.some(x=>x.organization_id===payload.p_from))throw Error('Source removal not confirmed.');
 }
 if(operation==='bd'&&(result.after.month!==payload.p_month||Number(result.after.version)!==payload.p_expected_version+1||(result.after.bd_public_id===null?null:Number(result.after.bd_public_id))!==payload.p_bd_public_id))throw Error('BD receipt mismatch.');
 if(operation==='staff'&&(!Array.isArray(result.after.assignments)||result.after.assignments.length!==1||Number(result.after.assignments[0].parent_public_id)!==payload.p_parent_public_id||result.after.assignments[0].id!==payload.p_expected.assignments[0].id))throw Error('Staff receipt mismatch.');
 return result;
}
const make=(tag,txt,attributes={})=>{let e=document.createElement(tag);if(txt!=null)e.textContent=txt;Object.assign(e,attributes);return e;};
const option=(value,label)=>make('option',label,{value:String(value)});
const summary=(snap)=>snap?.memberships?.length?snap.memberships.map(m=>m.name+' · owner ID '+m.owner_public_id+' · '+m.role).join(' / '):'Not enrolled';
export async function showOwnerRelationships({root,client,isCurrent,toast}){
 const {data,error}=await client.auth.getUser();const actor=data?.user?.id;if(error||!actor||!isCurrent())return;
 let subject=null,dest=null,preview=null,busy=false,revision=0;
 const sameSubject=()=>!!subject&&String(input.value).trim()===String(subject.public_id);
 const current=()=>isCurrent()&&root.isConnected;
 const section=make('section',null,{className:'section card'}), title=make('h3','Relationship controls'), desc=make('p','Permanent ID · Agency / Hosting · Family · BD · staff parent. Founder only. Every change requires review and a reason.',{className:'muted'});
 const form=make('div',null,{className:'actions'}), input=make('input',null,{placeholder:'Permanent user ID',inputMode:'numeric',ariaLabel:'Permanent user ID'}), load=make('button','Load ID',{className:'mini',type:'button'});
 const status=make('p','Enter the user ID to inspect all existing links.',{role:'status',className:'muted'}), detail=make('div'), editor=make('div');form.append(input,load);section.append(title,desc,form,status,detail,editor);root.replaceChildren(section);
 async function fresh(){const x=await client.auth.getUser();if(x.error||x.data?.user?.id!==actor||!current())throw Error('Session changed. Reopen Owner Panel.');}
 async function rpc(name,args,stillValid=()=>true){await fresh();if(!stillValid())throw Error('ID changed before confirmation.');const r=await client.rpc(name,args);if(r.error)throw Error(r.error.message||'Server rejected the request');await fresh();return r.data;}
 async function lookup(value){return rpc('owner_relationship_lookup_v1',{p_public_id:relationshipId(value)});}
 function report(text,bad=false){if(current()){status.textContent=text;toast?.(text,bad);}}
 function draw(){
  detail.replaceChildren(editor);editor.replaceChildren();
  if(!subject)return;
  const name=make('h4',subject.name+' · ID '+subject.public_id+' · '+subject.status);
  const overview=make('div');
  for(const [kind,label] of [['agency','Agency / Hosting'],['family','Family']])overview.append(make('p',label+': '+summary(subject[kind])+(subject[kind].owned.length?' · owns '+subject[kind].owned.map(o=>o.name).join(', '):'')));
  overview.append(make('p','BD schedule: '+(subject.bd_links.map(x=>x.month+' → '+(x.bd_public_id??'Unassigned')+' (v'+x.version+')').join(' / ')||'No link')));
  overview.append(make('p','Staff: '+(subject.staff.assignments.map(x=>x.role+' · '+x.scope+':'+x.scope_id+' · parent ID '+(x.parent_public_id??'None')+' · '+x.status).join(' / ')||'No managed role')));
  const history=make('details');history.append(make('summary','Recent change records ('+subject.history.length+')'));
  for(const row of subject.history){const item=make('details');item.append(make('summary',row.at+' · '+row.operation+' · ID '+(row.actor_public_id??'—')+' · '+row.reason),make('p','Request: '+row.request_id),make('pre',JSON.stringify({before:row.before,after:row.after},null,2),{style:'white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px'}));history.append(item);}
  detail.replaceChildren(name,overview,history,editor);
  const heading=make('h4','Change relationship'), type=make('select',null,{ariaLabel:'Relationship type'});
  for(const [v,l] of [['agency','Agency / Hosting'],['family','Family'],['bd','Agency → BD schedule'],['staff','Staff → new Admin / parent']])type.append(option(v,l));
  const fields=make('div'), review=make('div');editor.append(heading,type,fields,review);
  function mode(){
   ++revision;dest=null;preview=null;fields.replaceChildren();review.replaceChildren();
   type.dataset.active=type.value;const operation=type.value, membership=operation==='agency'||operation==='family';
   const from=make('select',null,{ariaLabel:'Current organization'}), target=make('input',null,{placeholder:membership?'Destination owner ID':'New BD / parent user ID',inputMode:'numeric',ariaLabel:'Destination permanent ID'});
   const targetLookup=make('button','Check destination',{className:'mini',type:'button'}), destinations=make('select',null,{ariaLabel:'Destination organization'}), role=make('select',null,{ariaLabel:'New membership role'});
   const targetInfo=make('p','No destination selected.',{className:'muted'}), remove=make('input',null,{type:'checkbox',ariaLabel:'Remove current relation'}), removeLabel=make('label',membership?'Remove from selected organization (no destination)':'Detach BD at selected effective month');
   removeLabel.prepend(remove);
   const month=make('input',null,{type:'month',ariaLabel:'Effective month'}), reason=make('textarea',null,{placeholder:'Required reason (3–500 characters)',maxLength:500,ariaLabel:'Change reason'}), verify=make('button','Preview change',{className:'mini',type:'button'});
   if(membership){
    from.append(option('','Not currently enrolled (add)'));for(const m of subject[operation].memberships)from.append(option(m.organization_id,m.name+' · '+m.role));if(subject[operation].memberships.length===1)from.value=subject[operation].memberships[0].organization_id;
    for(const roleKey of ['host','member','admin','manager'])role.append(option(roleKey,roleKey));role.value=operation==='agency'?'host':'member';
    fields.append(make('label','Current organization'),from,removeLabel);
   }else if(operation==='bd'){fields.append(make('p','Current or past payroll is not rewritten. Choose the allowed effective month; future month is the default safe option.'),make('label','Effective month'),month,removeLabel);month.value=nextRiyadhMonth();}
   else fields.append(make('p','Only one existing managed assignment with a valid higher-ranking parent can be moved. Roles and permissions stay unchanged.'));
   fields.append(target,targetLookup,targetInfo);if(membership)fields.append(destinations,make('label','Role in destination'),role);fields.append(reason,verify);
   function invalidate(){preview=null;review.replaceChildren();}
   for(const e of [from,role,month,reason,destinations])e.addEventListener('input',invalidate);
   target.oninput=()=>{++revision;dest=null;targetInfo.textContent='Check destination again.';destinations.replaceChildren();invalidate();};
   remove.onchange=()=>{target.disabled=targetLookup.disabled=destinations.disabled=role.disabled=remove.checked;invalidate();};
   targetLookup.onclick=async()=>{if(busy||remove.checked)return;const rev=++revision;busy=true;targetLookup.disabled=true;invalidate();try{const x=await lookup(target.value);if(!current()||rev!==revision)return;dest=x;targetInfo.textContent=x.name+' · ID '+x.public_id+' · '+x.status;destinations.replaceChildren();if(membership){for(const o of x[operation].owned)destinations.append(option(o.organization_id,o.name));if(!x[operation].owned.length)targetInfo.textContent+=' · No active '+operation;}else if(operation==='bd'){targetInfo.textContent+=' · '+(x.staff.assignments.filter(a=>['bd','bd_leader'].includes(a.role)).map(a=>a.role+' '+a.status).join(', ')||'No BD role');}else targetInfo.textContent+=' · '+x.staff.assignments.map(a=>a.role+' / '+a.status).join(', '); }catch(e){report(e.message,true);}finally{busy=false;if(current())targetLookup.disabled=remove.checked;}};
   verify.onclick=()=>{
    if(busy||!subject)return;invalidate();try{
     if(!sameSubject())throw Error('Load the entered permanent ID before previewing.');
     const why=reason.value.trim();if(why.length<3||why.length>500)throw Error('Enter the change reason.');
     const id=crypto.randomUUID();let payload,operationName,description;
     if(membership){
      const selected=remove.checked?null:dest?.[operation]?.owned.find(x=>x.organization_id===destinations.value);
      if(!remove.checked&&!selected)throw Error('Check and select an active destination organization.');
      const targetOrg=selected?{...selected,owner_public_id:dest.public_id}:null;
      payload=membershipPayload(subject,operation,from.value,targetOrg,role.value,why,id);operationName='membership';
      description=summary(subject[operation])+' → '+(selected?selected.name+' · '+role.value+' · owner ID '+dest.public_id:'Remove selected membership');
     }else if(operation==='bd'){
      if(!remove.checked&&(!dest||!dest.staff.assignments.some(x=>['bd','bd_leader'].includes(x.role)&&['active','temporary'].includes(x.status))))throw Error('Check a destination with an active BD role.');
      payload=bdPayload(subject,remove.checked?null:dest,month.value,why,id);operationName='bd';description='Effective '+payload.p_month+' → '+(remove.checked?'Unassigned':dest.name+' · ID '+dest.public_id)+' (expected v'+payload.p_expected_version+')';
     }else{
      if(!dest)throw Error('Check the new parent ID.');payload=staffPayload(subject,dest,why,id);operationName='staff';description='Preserve role and permissions; parent '+subject.staff.assignments[0].parent_public_id+' → '+dest.name+' · ID '+dest.public_id;
     }
     preview={payload,operationName};const confirm=make('button','Confirm audited change',{className:'primary',type:'button'}), text=make('p','Subject ID '+subject.public_id+' · '+description+' · Reason: '+why);
     review.append(make('h4','Review before saving'),text,confirm);
     confirm.onclick=async()=>{
      if(!preview||busy||!current())return;if(!sameSubject()){invalidate();report('Load the entered permanent ID before confirming.',true);return;}const saved=preview, savedRev=revision;busy=true;confirm.disabled=true;verify.disabled=true;load.disabled=true;input.disabled=true;
      try{const r=await rpc('owner_relationship_'+saved.operationName+'_v1',saved.payload,()=>revision===savedRev&&sameSubject());validateRelationshipReceipt(r,saved.payload,saved.operationName);if(!current()||revision!==savedRev)return;const refreshed=await lookup(saved.payload.p_public_id??saved.payload.p_owner_public_id);if(!current()||revision!==savedRev)return;subject=refreshed;draw();report('Saved and read back. Receipt '+r.request_id);}
      catch(e){if(current()){review.replaceChildren(make('p','Do not repeat blindly. Reload this user and inspect the recorded receipt. '+e.message));report('Change not confirmed; reload record.',true);}}
      finally{busy=false;if(current()){load.disabled=false;input.disabled=false;}}
     };
    }catch(e){report(e.message,true);}
   };
  }
  type.onchange=()=>{if(!busy)mode();else{type.value=type.dataset.active;report('Wait for the active request.',true);}};mode();
 }
 input.oninput=()=>{++revision;subject=null;preview=null;dest=null;detail.replaceChildren();report('Load the entered permanent ID before previewing.');};
 load.onclick=async()=>{if(busy)return;busy=true;load.disabled=true;subject=null;preview=null;dest=null;detail.replaceChildren();const rev=++revision;try{const requested=relationshipId(input.value);const x=await lookup(requested);if(!current()||rev!==revision)return;if(relationshipId(x?.public_id)!==requested)throw Error('Lookup did not confirm the entered permanent ID.');input.value=String(requested);subject=x;draw();report('Current links loaded. No changes made.');}catch(e){report(e.message,true);}finally{busy=false;if(current())load.disabled=false;}};
}
