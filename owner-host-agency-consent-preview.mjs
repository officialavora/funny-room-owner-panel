// Separate canonical consent readback for the existing Founder Role Applications page.
const READ='agency_host_invite_founder_list_v1';
const PLACEMENT_PREVIEW='agency_host_invite_founder_placement_preview_v1';
const PLACE='agency_host_invite_founder_place_v1';
const ACTION='agency_roster_host_only';
const ELIGIBLE='eligible_for_founder_roster_placement';
const placements=Object.freeze({
 placed_historical:'Agency roster placement already recorded.',
 receipt_conflict:'Placement receipt conflicts. No action is available.',
 consent_not_accepted:'Current invitation consent is not accepted.',
 agency_authority_changed:'Agency authority has changed.',
 recipient_not_eligible:'This Host cannot be placed in the Agency roster.',
 existing_agency_relationship:'An Agency relationship already exists.',
 eligible_for_founder_roster_placement:'Eligible for Founder Agency roster placement only.'
});
const REVOKE='agency_host_invite_founder_revoke_v1';
const max=50;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const states=Object.freeze({
 pending:'Pending invitation',accepted:'Consent accepted',declined:'Invitation declined',
 cancelled:'Invitation cancelled',revoked:'Consent revoked'
});
const id=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const hasPlacement=r=>Object.hasOwn(r,'placed_at')||Object.hasOwn(r,'placement_state')||Object.hasOwn(r,'global_host_changed');
const cleanBase=row=>typeof row?.id==='string'&&uuid.test(row.id)&&row.expires_at===null&&
 Object.hasOwn(states,row.status)&&id(row.recipient_public_id)&&(row.inviter_public_id===null||id(row.inviter_public_id))&&
 typeof row.organization_name==='string'&&row.organization_name.trim().length>0&&row.organization_name.length<=200;
const isPlaced=row=>row.placement_state==='agency_roster_host_placed'&&row.consent_only===false&&row.global_host_changed===false&&
 typeof row.placed_at==='string'&&Number.isFinite(Date.parse(row.placed_at));
const listPlacedEvidence=row=>!hasPlacement(row)?row.consent_only===true:
 (isPlaced(row)?['accepted','revoked'].includes(row.status):
 row.consent_only===true&&row.global_host_changed===false&&row.placed_at===null&&
 (row.placement_state==='consent_only'?row.status==='accepted':row.placement_state==='not_placed'));
const goodRows=xs=>Array.isArray(xs)&&xs.length<=max&&new Set(xs.map(x=>x?.id)).size===xs.length&&
 xs.every(row=>cleanBase(row)&&listPlacedEvidence(row));
export async function attachHostAgencyConsentPreview({root,client,actor,isCurrent,confirmRevoke=prompt=>globalThis.confirm?.(prompt)===true,confirmPlace=prompt=>globalThis.confirm?.(prompt)===true}){
 if(!root||typeof actor!=='string'||!uuid.test(actor)||typeof isCurrent!=='function'||typeof client?.auth?.getUser!=='function'||typeof client?.rpc!=='function')return false;
 const current=()=>isCurrent()&&root.isConnected!==false;
 const verify=async()=>{if(!current())return false;const {data,error}=await client.auth.getUser();return current()&&!error&&data?.user?.id===actor;};
 const fetchVerified=async()=>{
  if(!await verify())return null;
  const {data,error}=await client.rpc(READ,{p_limit:max});
  if(error||!goodRows(data)||!await verify())return null;
  return data;
 };
 let initial;
 try{initial=await fetchVerified();}catch{return false;}
 if(initial===null||!current()||root.querySelector('[data-host-agency-consent-preview]'))return false;
 const doc=root.ownerDocument,el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const section=el('section');section.className='card';section.setAttribute('data-host-agency-consent-preview','');
 const heading=el('h3','Host–Agency invitation consent'),detail=el('p','Invitation consent and Agency roster placement are recorded separately. Neither grants global Host status, salary, or payment. Revoking consent here does not remove existing Agency membership. Official role applications are separate.');
 const status=el('p');status.setAttribute('role','status');
 const rows=el('ul'),reload=el('button','Refresh invitation consent');reload.type='button';
 let busy=false;const getRows=()=>[...rows.querySelectorAll('button')], targetSame=(a,b)=>a.id===b.id&&a.organization_name===b.organization_name&&
  a.recipient_public_id===b.recipient_public_id&&a.inviter_public_id===b.inviter_public_id;
 const same=(a,b)=>targetSame(a,b)&&a.consent_only===b.consent_only&&(a.placed_at??null)===(b.placed_at??null);
 const active=()=>current()&&root.contains(section);
 const lock=()=>{busy=true;reload.disabled=true;for(const b of getRows())b.disabled=true;};
 const unlock=()=>{busy=false;if(active()){reload.disabled=false;for(const b of getRows())b.disabled=false;}};
 const revoke=async(row,input)=>{
  if(!active()||busy||!root.contains(input))return;
  const reason=input.value.trim();
  if(!reason||reason.length>500){status.textContent='Enter a reason of 1–500 characters before revoking consent.';return;}
  if(confirmRevoke('Revoke accepted invitation consent for Host ID '+row.recipient_public_id+' at '+row.organization_name+'? This will not change a role, Agency membership, salary or payment.')!==true)return;
  if(!active()||busy||!root.contains(input))return;
  lock();status.textContent='Verifying current consent before revocation…';
  let attempted=false;
  try{
   const fresh=await fetchVerified();
   if(!active())return;
   if(!fresh?.some(next=>same(row,next)&&next.status==='accepted')){
    rows.replaceChildren();status.textContent='Consent or Founder session changed. Refresh before taking action.';return;
   }
   attempted=true;
   const {data,error}=await client.rpc(REVOKE,{p_invitation:row.id,p_reason:reason});
   if(!active())return;
   if(error||!goodRows([data])||!same(row,data)||data.status!=='revoked'){
    rows.replaceChildren();status.textContent='Revocation result not verified. Refresh before retrying.';return;
   }
   const checked=await fetchVerified();
   if(!active())return;
   if(!checked?.some(next=>same(row,next)&&next.status==='revoked')){
    rows.replaceChildren();status.textContent='Revocation could not be confirmed in consent history. Refresh before retrying.';return;
   }
   draw(checked);status.textContent='Invitation consent revoked and verified. No role or membership was removed.';
  }catch{if(active()){rows.replaceChildren();status.textContent=attempted?'Revocation result not verified. Refresh before retrying.':'Could not verify current consent. Refresh before taking action.';}}
  finally{unlock();}
 };
 const previewPlacement=async (row,afterWrite=false)=>{
  const fresh=await fetchVerified();
  const listed=fresh?.find(next=>targetSame(row,next)&&next.status==='accepted');
  if(!active()||!listed||(!same(row,listed)&&!(afterWrite&&isPlaced(listed))))return null;
  const {data,error}=await client.rpc(PLACEMENT_PREVIEW,{p_invitation:row.id});
  if(error||!cleanBase(data)||!same(listed,data)||data.status!=='accepted'||data.action!==ACTION||
     data.global_host_changed!==false||!Object.hasOwn(placements,data.placement_state)||!await verify())return null;
  return data;
 };
 const draw=data=>{
  rows.replaceChildren();
  for(const row of data){
   const inviter=row.inviter_public_id===null?'Inviter ID no longer available':'Inviter ID '+row.inviter_public_id;
   const li=el('li',row.organization_name+' • Host ID '+row.recipient_public_id+' • '+states[row.status]+' • '+inviter);
   if(isPlaced(row))li.append(el('p','Agency roster placement recorded. This is historical evidence, not current membership or global Host status.'));
   if(row.status==='accepted'){
    const label=el('label','Revocation reason'),input=el('input');input.type='text';input.maxLength=500;label.append(input);
    const button=el('button','Revoke accepted consent');button.type='button';button.onclick=()=>revoke(row,input);
    li.append(label,button);
    if(!isPlaced(row)){
    const preview=el('button','Check Agency roster placement');preview.type='button';
    const placement=el('div'),message=el('p');placement.setAttribute('data-roster-placement-review','');
    const enabled=()=>{if(active()&&root.contains(input)){button.disabled=false;preview.disabled=false;}};
    preview.onclick=async()=>{
     if(!active()||busy||!root.contains(input))return;
     lock();placement.replaceChildren(message);message.textContent='Checking Agency roster eligibility…';
     try{
      const state=await previewPlacement(row);
      if(!active()||!root.contains(input))return;
      if(!state){message.textContent='Agency roster placement could not be verified. Refresh before trying again.';return;}
      message.textContent=placements[state.placement_state];
      if(state.placement_state!==ELIGIBLE)return;
      const placeLabel=el('label','Agency roster placement reason'),reason=el('input');
      reason.type='text';reason.maxLength=500;placeLabel.append(reason);
      const place=el('button','Place Host in Agency roster');place.type='button';
      place.onclick=async()=>{
       if(!active()||busy||!root.contains(place))return;
       const why=reason.value.trim();if(!why||why.length>500){message.textContent='Enter a reason of 1–500 characters.';return;}
       lock();let attempted=false;
       try{
        const still=await previewPlacement(row);
        if(!active()||!root.contains(place))return;
        if(still?.placement_state!==ELIGIBLE){placement.replaceChildren(message);message.textContent='Consent or eligibility changed. Check again before proceeding.';return;}
        if(confirmPlace('Place Host ID '+row.recipient_public_id+' in '+row.organization_name+' Agency roster only? This does not grant global Host, salary, or payment.')!==true){place.disabled=false;return;}
        if(!active()||!root.contains(place))return;
        const confirmed=await previewPlacement(row);
        if(!active()||!root.contains(place))return;
        if(confirmed?.placement_state!==ELIGIBLE){placement.replaceChildren(message);message.textContent='Consent or eligibility changed. Check again before proceeding.';return;}
        attempted=true;
        const {data,error}=await client.rpc(PLACE,{p_invitation:row.id,p_reason:why,p_confirm_org_host_only:true});
        if(!active())return;
        if(error||data?.id!==row.id||data.recipient_public_id!==row.recipient_public_id||data.action!==ACTION||
         data.global_host_changed!==false||!['placed','placed_historical'].includes(data.placement_state))
          throw Error('unexpected placement receipt');
        const after=await previewPlacement(row,true);
        if(!active())return;
        if(after?.placement_state!=='placed_historical')throw Error('placement history not verified');
        placement.replaceChildren(message);message.textContent='Agency roster placement verified. Global Host and salary were not changed.';
       }catch{if(active()){placement.replaceChildren(message);message.textContent=attempted?'Placement result not verified. Refresh and check history before retrying.':'Placement conditions could not be verified.';}}
       finally{unlock();enabled();}
      };
      placement.append(placeLabel,place);
     }catch{if(active())message.textContent='Agency roster placement could not be verified.';}
     finally{unlock();enabled();}
    };
    li.append(preview,placement);
    }
   }
   rows.append(li);
  }
  status.textContent=data.length===0?'No invitation consent records returned.':
   data.length===max?'Showing up to 50 invitation consent records (the server may have more).':data.length+' invitation consent records shown.';
 };
 reload.onclick=async()=>{
  if(!current()||busy)return;
  lock();rows.replaceChildren();status.textContent='Checking invitation consent…';
  try{const next=await fetchVerified();if(!current()||!root.contains(section))return;
   if(next===null){status.textContent='Consent history could not be verified. Reopen Role Applications.';return;}
   draw(next);
  }catch{if(current()&&root.contains(section))status.textContent='Consent history could not be verified. Reopen Role Applications.';}
  finally{unlock();}
 };
 section.append(heading,detail,status,rows,reload);draw(initial);
 if(!current())return false;
 root.append(section);return true;
}
