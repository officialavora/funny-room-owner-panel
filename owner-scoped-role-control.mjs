const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const inPlay=new Set(['active','temporary','suspended','under_review']);
const allowedScopes=new Set(['global','country','agency','seller','merchant']);
const publicId=v=>{const s=String(v??'').trim();if(!/^[1-9]\d{0,18}$/.test(s)||BigInt(s)>9223372036854775807n)throw Error('Enter a valid Permanent ID.');return s;};
const verifiedMarkers=r=>r&&typeof r.effective==='boolean'&&['starts_at','expires_at','suspended_at','revoked_at'].every(k=>Object.hasOwn(r,k)&&(r[k]===null||typeof r[k]==='string'&&Number.isFinite(Date.parse(r[k]))));
export const requiresNewAppointment=(r,now=Date.now())=>verifiedMarkers(r)&&(r.status==='revoked'||r.status==='expired'||r.revoked_at!==null||(r.expires_at!==null&&Date.parse(r.expires_at)<=now));
export const blocksNewAppointment=(r,now=Date.now())=>!verifiedMarkers(r)||(!requiresNewAppointment(r,now)&&inPlay.has(r.status));
const canEdit=(r,now=Date.now())=>Boolean(verifiedMarkers(r)&&uuid.test(r.assignment_id)&&inPlay.has(r.status)&&!requiresNewAppointment(r,now)&&!['root_founder','moderator'].includes(r.role_key));
export function roleEffectiveLabel(r,now=Date.now()){if(!verifiedMarkers(r))return 'effective status unverified';if(r.revoked_at!==null||r.status==='revoked')return 'revoked marker · new approved assignment required';if(r.status==='expired'||r.expires_at!==null&&Date.parse(r.expires_at)<=now)return 'expired · new approved assignment required';if(r.effective)return 'effective';if(r.starts_at!==null&&Date.parse(r.starts_at)>now)return 'scheduled';if(r.status==='suspended'||r.suspended_at!==null&&Date.parse(r.suspended_at)<=now)return 'suspended / restore required';return 'not effective';}
export function roleActionOptions(r,now=Date.now()){if(!canEdit(r,now))return [];const options=[];if(r.effective)options.push(['Suspend','suspended']);else if(r.revoked_at===null&&(r.expires_at===null||Date.parse(r.expires_at)>now)&&(r.starts_at===null||Date.parse(r.starts_at)<=now)&&(r.status==='suspended'||r.status==='under_review'||r.suspended_at!==null))options.push(['Restore','active']);options.push(['Remove','revoked']);return options;}
const roleMatch=(rows, id)=>rows.find(r=>r.assignment_id===id);
const fingerprint=r=>[r.assignment_id,r.role_key,r.context_type,String(r.context_id),r.status,r.starts_at??null,r.expires_at??null,r.suspended_at??null,r.revoked_at??null,r.effective].join('|');

export function mountScopedRoleControl(root,{client,actor,isCurrent}){
 if(!root||!uuid.test(actor??'')||!isCurrent())return;
 const doc=root.ownerDocument,make=(tag,label)=>{const el=doc.createElement(tag);if(label!==undefined)el.textContent=label;return el;};
 const title=make('h3','Assign and manage scoped roles');
 const input=make('input');input.placeholder='Permanent ID';input.inputMode='numeric';input.setAttribute('aria-label','Permanent ID');
 const lookup=make('button','Look up');lookup.type='button';
 const info=make('output');info.setAttribute('aria-live','polite');
 const body=make('div'),confirmation=make('div');
 root.replaceChildren(title,input,lookup,info,body,confirmation);
 let serial=0,busy=false,profile=null,rows=[],available=[];
 const check=()=>{if(!root.isConnected||!isCurrent())throw Error('Panel session changed. Reopen Authority.');};
 async function call(name,args,admit=()=>true){check();const {data:session}=await client.auth.getSession();check();if(session?.session?.user?.id!==actor||!admit())throw Error('Panel session or target changed. Reopen Authority.');const {data,error}=await client.rpc(name,args);check();if(error)throw new Error(error.message||'Server request failed.');return data;}
 async function read(id){const d=await call('owner_authority_dashboard',{p_public_id:id});if(!uuid.test(d?.profile?.id??'')||String(d.profile.public_id)!==id||!Array.isArray(d.roles)||!Array.isArray(d.available_roles)||!d.roles.every(verifiedMarkers))throw Error('Permanent ID could not be verified.');return d;}
 const clear=()=>{serial++;profile=null;rows=[];available=[];body.replaceChildren();confirmation.replaceChildren();};
 const notice=s=>{if(root.isConnected&&isCurrent())info.textContent=s;};
 const controlsFor=d=>{profile=d.profile;rows=d.roles;available=d.available_roles.filter(r=>typeof r.role_key==='string'&&!['root_founder','moderator'].includes(r.role_key));render();};
 async function refresh(){if(busy)return;clear();const seq=serial;let id;try{id=publicId(input.value);busy=true;const d=await read(id);if(seq===serial){controlsFor(d);notice('Role assignments loaded.');}}catch(e){if(seq===serial)notice(e.message);}finally{busy=false;}}
 input.oninput=()=>{clear();notice('');};lookup.onclick=()=>void refresh();
 const confirm=(line,submit)=>{confirmation.replaceChildren(make('p',line));const yes=make('button','Confirm'),cancel=make('button','Cancel');yes.type=cancel.type='button';cancel.onclick=()=>confirmation.replaceChildren();yes.onclick=()=>{confirmation.replaceChildren();void submit();};confirmation.append(yes,cancel);};
 async function apply(snapshot,verb,verify,name,args,readback){
  if(busy)return;busy=true;const seq=serial;
  try{
   if(input.value.trim()!==snapshot.publicId)throw Error('Target changed. Look up again.');
   const d=await read(snapshot.publicId);
   if(seq!==serial||d.profile.id!==snapshot.target||!verify(d))throw Error('Assignment changed. Reload and review before applying.');
   await call(name,args,()=>seq===serial&&input.value.trim()===snapshot.publicId);if(seq!==serial)return;
   const result=await read(snapshot.publicId);if(seq!==serial)return;if(!readback(result))throw Error('Server did not confirm the expected role state.');controlsFor(result);notice(verb+' confirmed by server readback.');
  }catch(e){if(seq===serial){clear();notice(e.message+' Verify the current state before retrying.');}}finally{busy=false;}
 }
 function label(r){return r.role_key==='bd_leader'?'BDM':String(r.title||r.display_name||r.role_key);}
 function render(){
  body.replaceChildren();confirmation.replaceChildren();const target=profile.id,id=String(profile.public_id),snapshot={target,publicId:id};
  body.append(make('h4',String(profile.display_name||'Member')+' • ID '+id));
  const protectedTarget=target===actor||profile.status!=='active'||rows.some(r=>r.role_key==='root_founder');
  for(const row of rows){
   const line=make('div');line.append(make('span',label(row)+' • '+row.context_type+':'+row.context_id+' • '+row.status+' · '+roleEffectiveLabel(row)));
   if(!protectedTarget&&canEdit(row))for(const [verb,status] of roleActionOptions(row)){
    const b=make('button',verb);b.type='button';b.onclick=()=>{
     const reason=editReason.value.trim();if(reason.length<3)return notice('Enter the reason before changing a role.');
     const args={p_assignment:row.assignment_id,p_status:status,p_reason:reason};
     confirm(verb+' '+label(row)+' for ID '+id+' in '+row.context_type+':'+row.context_id+'?',()=>apply(snapshot,verb,d=>{const fresh=roleMatch(d.roles,row.assignment_id);return canEdit(fresh)&&roleActionOptions(fresh).some(([,offered])=>offered===status)&&fingerprint(fresh)===fingerprint(row);},'owner_set_role_state',args,d=>{const next=roleMatch(d.roles,row.assignment_id);return status==='revoked'?!next||next.status==='revoked':next?.status===status&&next.effective===(status==='active');}));
    };line.append(b);
   }
   body.append(line);
  }
  if(protectedTarget){body.append(make('p','Protected or inactive account: role assignments are read-only.'));return;}
  const editReason=make('input');editReason.setAttribute('aria-label','Reason');editReason.placeholder='Required reason';editReason.maxLength=500;
  const role=make('select');role.setAttribute('aria-label','Role');for(const r of available){const o=make('option',label(r));o.value=r.role_key;role.append(o);}
  const scope=make('select');scope.setAttribute('aria-label','Scope');for(const item of allowedScopes){const o=make('option',item);o.value=item;scope.append(o);}
  const ctx=make('input');ctx.setAttribute('aria-label','Scope ID');ctx.placeholder='Agency scope ID';
  const expiry=make('input');expiry.type='datetime-local';expiry.setAttribute('aria-label','Optional expiry in your local time');
  const sync=()=>{const s=scope.value;ctx.disabled=s!=='agency';ctx.value=s==='global'?'*':s==='country'?String(profile.country_code||'').toUpperCase():s==='agency'?'':id;};scope.onchange=sync;sync();
  const grant=make('button','Assign scoped role');grant.type='button';grant.disabled=!available.length;grant.onclick=()=>{
   try{
    const key=role.value,s=scope.value,context=ctx.value.trim(),reason=editReason.value.trim();
    if(!available.some(x=>x.role_key===key)||!allowedScopes.has(s)||!context||reason.length<3)throw Error('Choose a role and scope and enter a reason.');
    const future=expiry.value?new Date(expiry.value):null;if(future&&(!Number.isFinite(+future)||+future<=Date.now()))throw Error('Choose a future expiry.');
    const found=d=>d.roles.some(r=>r.role_key===key&&r.context_type===s&&String(r.context_id)===context&&blocksNewAppointment(r));
    if(found({roles:rows}))throw Error('Already assigned in this scope. Use that assignment row.');
    const priorIDs=new Set(rows.map(r=>r.assignment_id));
    const args={p_user:target,p_role:key,p_context_type:s,p_context_id:context,p_expires_at:future?.toISOString()??null,p_reason:reason,p_primary:false};
    confirm('Assign '+label(available.find(r=>r.role_key===key))+' to ID '+id+' in '+s+':'+context+'?',()=>apply(snapshot,'Assignment',d=>d.profile.status==='active'&&d.available_roles.some(r=>r.role_key===key)&&!found(d),'owner_assign_multi_role',args,d=>d.roles.some(r=>r.role_key===key&&r.context_type===s&&String(r.context_id)===context&&r.effective===true&&!priorIDs.has(r.assignment_id))));
   }catch(e){notice(e.message);}
  };
  body.append(make('p','Role title and scope are separate from real Agency/Host roster, BD/BDM team relationships and staff payroll designation. Use the corresponding verified relationship or payroll control for those actions.'),editReason,role,scope,ctx,expiry,grant);
 }
}
