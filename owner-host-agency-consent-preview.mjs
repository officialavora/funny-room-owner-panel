// Separate canonical consent readback for the existing Founder Role Applications page.
const READ='agency_host_invite_founder_list_v1';
const REVOKE='agency_host_invite_founder_revoke_v1';
const max=50;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const states=Object.freeze({
 pending:'Pending invitation',accepted:'Consent accepted',declined:'Invitation declined',
 cancelled:'Invitation cancelled',revoked:'Consent revoked'
});
const id=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const goodRows=xs=>Array.isArray(xs)&&xs.length<=max&&new Set(xs.map(x=>x?.id)).size===xs.length&&xs.every(row=>
 typeof row?.id==='string'&&uuid.test(row.id)&&row.consent_only===true&&row.expires_at===null&&
 Object.hasOwn(states,row.status)&&id(row.recipient_public_id)&&(row.inviter_public_id===null||id(row.inviter_public_id))&&
 typeof row.organization_name==='string'&&row.organization_name.trim().length>0&&row.organization_name.length<=200);
export async function attachHostAgencyConsentPreview({root,client,actor,isCurrent,confirmRevoke=prompt=>globalThis.confirm?.(prompt)===true}){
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
 const heading=el('h3','Host–Agency invitation consent'),detail=el('p','Consent history only. Accepting or revoking an invitation does not appoint a Host or change Agency membership, salary or payment. Official role applications and active assignments are separate.');
 const status=el('p');status.setAttribute('role','status');
 const rows=el('ul'),reload=el('button','Refresh invitation consent');reload.type='button';
 let busy=false;const getRows=()=>[...rows.querySelectorAll('button')], same=(a,b)=>a.id===b.id&&a.organization_name===b.organization_name&&
  a.recipient_public_id===b.recipient_public_id&&a.inviter_public_id===b.inviter_public_id&&a.consent_only===true&&b.consent_only===true;
 const active=()=>current()&&root.contains(section);
 const lock=()=>{busy=true;reload.disabled=true;for(const b of getRows())b.disabled=true;};
 const unlock=()=>{busy=false;if(active())reload.disabled=false;};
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
 const draw=data=>{
  rows.replaceChildren();
  for(const row of data){
   const inviter=row.inviter_public_id===null?'Inviter ID no longer available':'Inviter ID '+row.inviter_public_id;
   const li=el('li',row.organization_name+' • Host ID '+row.recipient_public_id+' • '+states[row.status]+' • '+inviter);
   if(row.status==='accepted'){
    const label=el('label','Revocation reason'),input=el('input');input.type='text';input.maxLength=500;label.append(input);
    const button=el('button','Revoke accepted consent');button.type='button';button.onclick=()=>revoke(row,input);
    li.append(label,button);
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
