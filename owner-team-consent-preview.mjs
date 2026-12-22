// Founder Team Consent is a separate read-only card under existing Role Applications.
const LIST='owner_team_relationship_consent_list_v1';
const PREVIEW='owner_team_relationship_consent_preview_v1';
const CONFIRM='owner_confirm_initial_agency_bd_consent_v1';
const BDM_V3='owner_bdm_scope_consent_v3';
const confirmArgs=(x,reason,key)=>({p_consent:x.requestKey,p_accepted_hash:x.acceptedHash,p_canonical_request:key,p_reason:reason});
const confirmVersion=x=>x?.linkVersion;
const validConfirmReceipt=(r,x,key)=>uuid(key)&&['canonical_link_recorded','already_recorded'].includes(r?.status)&&
 r?.effectiveMonth===x.effectiveMonth&&r.linkVersion===1&&r.receiptId===key&&r.paid===false;
const limit=20;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);
const publicId=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const derivedAt=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const scopes=['agencyPublicId','bdPublicId','bdmPublicId','senderPublicId','recipientPublicId'];
const relation={agency_bd:'Agency → BD',bd_bdm:'BD → BDM'};
const states={pending:'Pending',accepted:'Accepted',declined:'Declined',rejected:'Rejected',cancelled:'Cancelled',revoked:'Revoked',expired:'Expired'};
const previewCodes={...states,consumed:'Consent already used for a canonical link.',consent_only:'Consent only. There is no BD → BDM confirmation control here.',
 initial_link_ready:'The initial Agency → BD link is eligible for a separate Founder confirmation. Nothing was linked here.',
 accepted_held:'Consent accepted. The link is held for further eligibility checks.'};
const validBase=x=>x&&uuid(x.requestKey)&&Object.hasOwn(relation,x.relation)&&Object.hasOwn(states,x.state)&&scopes.every(k=>
 k==='bdmPublicId'&&x.relation==='agency_bd'?x[k]===null:publicId(x[k]))&&
 (x.effectiveMonth===null||typeof x.effectiveMonth==='string'&&/^20\d{2}-(0[1-9]|1[0-2])-01$/.test(x.effectiveMonth))&&
 typeof x.consumed==='boolean'&&derivedAt(x.expiresAt);
const v3Row=r=>r?.consentVersion===3&&r.relation==='bd_bdm'&&r.effectiveMonth===null&&derivedAt(r.effectiveAtUtc);
const validBdmV3=(x,r)=>x?.schemaVersion===3&&x.requestKey===r.requestKey&&scopes.every(k=>x[k]===r[k])&&
 Object.hasOwn(states,x.state)&&x.readOnly===true&&x.paid===false&&x.scopeGrain==='entire_agency_owner_team'&&
 derivedAt(x.effectiveAtUtc)&&Date.parse(x.effectiveAtUtc)===Date.parse(r.effectiveAtUtc)&&
 /^\d{4}-\d{2}-01$/.test(x.effectiveSaudiMonth)&&derivedAt(x.expiresAt)&&typeof x.confirmAvailable==='boolean'&&typeof x.consumed==='boolean'&&
 (x.acceptedHash===null||/^[a-f0-9]{64}$/.test(x.acceptedHash))&&
 (x.consumed?uuid(x.canonicalPreviewToken)&&x.decisionRevision==='1'&&x.confirmAvailable===false:x.canonicalPreviewToken===null&&x.decisionRevision===null)&&
 (!x.confirmAvailable||x.state==='accepted'&&x.acceptedHash!==null);
const cursor=r=>({at:r.createdAt,key:r.requestKey});
const textScope=x=>'Agency ID '+x.agencyPublicId+' • BD ID '+x.bdPublicId+(x.bdmPublicId?' • BDM ID '+x.bdmPublicId:'');
const timeKey=s=>{
 const milli=Date.parse(s);
 const frac=s.match(/\.(\d{1,6})(?=Z|[+-]\d{2}:?\d{2}$)/i)?.[1]??'';
 return BigInt(milli)*1000n+BigInt(frac.padEnd(6,'0').slice(3)||'0');
};
const order=(a,b)=>{const x=timeKey(a.at),y=timeKey(b.at);return x===y?a.key.localeCompare(b.key):x<y?-1:1;};
const validList=(x,before)=>x?.schemaVersion===1&&x.readOnly===true&&x.founderOnly===true&&Array.isArray(x.requests)&&
 x.requests.length<=limit&&new Set(x.requests.map(y=>y?.requestKey)).size===x.requests.length&&
 x.requests.every((r,i)=>validBase(r)&&(r.consentVersion!==3||v3Row(r))&&r.mustReadExactPreview===true&&derivedAt(r.createdAt)&&
 (i===0?(!before||order(cursor(r),before)<0):order(cursor(r),cursor(x.requests[i-1]))<0));
const same=(a,b)=>a.requestKey===b.requestKey&&a.relation===b.relation&&a.effectiveMonth===b.effectiveMonth&&scopes.every(k=>a[k]===b[k]);
const validPreview=(x,row)=>validBase(x)&&same(x,row)&&x.schemaVersion===1&&x.readOnly===true&&x.linked===false&&x.paid===false&&
 typeof x.scopeStillCurrent==='boolean'&&typeof x.confirmAvailable==='boolean'&&Object.hasOwn(previewCodes,x.confirmationState)&&
 (x.acceptedAt===null||derivedAt(x.acceptedAt))&&
 (x.acceptedHash===null||typeof x.acceptedHash==='string'&&/^[0-9a-f]{32,64}$/.test(x.acceptedHash))&&
 (x.consumed?uuid(x.canonicalReceiptKey)&&(Number.isSafeInteger(x.canonicalLinkVersion)&&x.canonicalLinkVersion>0||
 typeof x.canonicalLinkVersion==='string'&&/^[1-9][0-9]{0,18}$/.test(x.canonicalLinkVersion)):x.canonicalReceiptKey===null&&x.canonicalLinkVersion===null)&&
 (x.confirmAvailable?(x.confirmationState==='initial_link_ready'&&x.relation==='agency_bd'&&x.state==='accepted'&&
 x.scopeStillCurrent===true&&!x.consumed&&!!x.effectiveMonth&&!!x.acceptedHash):x.confirmationState!=='initial_link_ready')&&
 (x.relation!=='bd_bdm'||!x.confirmAvailable);
// One secure-origin durable UUID per Founder, project and consent. Never store raw audit reasons.
const projectOf=client=>({
 'https://supaxsiylqysvzutwjrw.supabase.co':'staging',
 'https://zspcgyhchaqpiyujyxqp.supabase.co':'production'
})[client?.supabaseUrl];
const durableCommandKey=(project,actor,request)=>'fr/team-consent-command/v1/'+project+'/'+actor+'/'+request;
async function getExactDurableCommand({storage,cryptoApi,key,snapshot,reason}){
 const bytes=new TextEncoder().encode(JSON.stringify({snapshot,reason}));
 const digest=Array.from(new Uint8Array(await cryptoApi.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 const prev=storage.getItem(key);
 if(prev!==null){
  const saved=JSON.parse(prev);
  if(saved.command!==digest||!uuid(saved.canonicalKey))throw Error('The prepared command changed. Review canonical consent history; do not submit a different command.');
  return saved.canonicalKey;
 }
 const canonicalKey=cryptoApi.randomUUID();if(!uuid(canonicalKey))throw Error('Secure request ID unavailable.');
 const record=JSON.stringify({canonicalKey,command:digest});storage.setItem(key,record);
 if(storage.getItem(key)!==record)throw Error('The command could not be stored safely.');
 return canonicalKey;
}

export async function attachTeamConsentPreview({root,client,actor,isCurrent,commandLocks,commandCrypto,commandStorage,
 confirmLink=prompt=>globalThis.confirm?.(prompt)===true}){
 const project=projectOf(client);
 if(!root||!uuid(actor)||typeof isCurrent!=='function'||typeof client?.auth?.getUser!=='function'||typeof client?.rpc!=='function')return false;
 const current=()=>isCurrent()&&root.isConnected!==false;
 const verify=async()=>{if(!current())return false;const {data,error}=await client.auth.getUser();return current()&&!error&&data?.user?.id===actor;};
 const read=async(name,args,validate)=>{
  if(!await verify())return null;
  const {data,error}=await client.rpc(name,args);
  if(error||!validate(data)||!await verify())return null;
  return data;
 };
 const list=before=>read(LIST,{p_limit:limit,p_before_at:before?.at??null,p_before_key:before?.key??null},x=>validList(x,before));
 let first;
 try{first=await list(null);}catch{return false;}
 if(!first||!current()||root.querySelector('[data-founder-team-consent-preview]'))return false;
 const doc=root.ownerDocument,el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const card=el('section');card.className='card';card.setAttribute('data-founder-team-consent-preview','');
 const heading=el('h3','Agency–BD–BDM consent requests'),intro=el('p','Consent does not by itself link a team, change a role or release salary. Only an exact eligible initial link or an explicitly accepted initial BDM whole-Agency scope can be separately confirmed.');
 const rows=el('ul'),status=el('p'),details=el('div'),refresh=el('button','Refresh team consent'),more=el('button','Load older team consent');
 refresh.type=more.type='button';status.setAttribute('role','status');details.setAttribute('role','status');
 let serial=0,last=null,busyConfirm=false;const seen=new Set();
 const active=n=>current()&&root.contains(card)&&n===serial;
 const ensurePreview=(selected,row)=>read(PREVIEW,{p_request:row.requestKey},x=>validPreview(x,row)&&x.confirmAvailable===true&&
  x.effectiveMonth===selected.effectiveMonth&&x.acceptedHash===selected.acceptedHash&&x.acceptedAt===selected.acceptedAt);
 const mountConfirm=(selected,row,n)=>{
  if(selected.confirmAvailable!==true||selected.relation!=='agency_bd'||selected.consumed||!project)return;
  const controls=el('div'),label=el('label','Founder audit reason'),reason=el('input'),confirm=el('button','Confirm initial Agency → BD link');
  reason.type='text';reason.maxLength=250;confirm.type='button';label.append(reason);controls.append(label,confirm);details.append(controls);
  confirm.onclick=async()=>{
   if(!active(n)||busyConfirm||!root.contains(controls))return;
   const note=reason.value.trim();
   if(note.length<8||note.length>250){status.textContent='Enter an audit reason of 8–250 characters.';return;}
   const locks=commandLocks??globalThis.navigator?.locks,cryptoApi=commandCrypto??globalThis.crypto;
   if(!locks?.request||typeof cryptoApi?.randomUUID!=='function'||typeof cryptoApi?.subtle?.digest!=='function'){
    status.textContent='Secure command storage is unavailable in this browser. No link was sent.';return;
   }
   busyConfirm=true;confirm.disabled=true;refresh.disabled=true;more.disabled=true;
   let attempted=false;
   try{
    const verified=await ensurePreview(selected,row);
    if(!active(n)||!root.contains(controls))return;
    if(!verified){details.replaceChildren();status.textContent='Consent or authority changed. Review the request again.';return;}
    if(confirmLink('Link '+textScope(verified)+' from '+verified.effectiveMonth.slice(0,7)+'? This confirms the initial Agency → BD connection only. It does not release salary.')!==true)return;
    const key=durableCommandKey(project,actor,verified.requestKey);
    await locks.request(key,async()=>{
     if(!active(n)||!root.contains(controls))return;
     const now=await ensurePreview(selected,row);
     if(!active(n)||!root.contains(controls))return;
     if(!now){details.replaceChildren();status.textContent='Consent or scope changed. Review canonical history before retrying.';return;}
     const storage=commandStorage??globalThis.localStorage;
     const canonicalKey=await getExactDurableCommand({storage,cryptoApi,key,reason:note,snapshot:[now.requestKey,now.effectiveMonth,
      now.acceptedHash,now.acceptedAt,...scopes.map(k=>now[k])]});
     if(!active(n)||!root.contains(controls)||!await verify())return;
     attempted=true;
     const {data,error}=await client.rpc(CONFIRM,confirmArgs(now,note,canonicalKey));
     if(!active(n))return;
     if(error||!validConfirmReceipt(data,now,canonicalKey))throw Error('The canonical receipt could not be verified.');
     const receipt=await read(PREVIEW,{p_request:row.requestKey},x=>validPreview(x,row)&&x.confirmationState==='consumed'&&x.consumed===true&&
      x.canonicalReceiptKey===canonicalKey&&String(x.canonicalLinkVersion)===String(confirmVersion(data)));
     if(!active(n))return;
     if(!receipt)throw Error('Canonical relationship readback could not be verified.');
     details.replaceChildren();details.textContent='Initial Agency → BD link verified for '+receipt.effectiveMonth.slice(0,7)+'. No salary was paid.';
     status.textContent='Canonical link receipt verified.';
    });
   }catch{if(active(n)){details.replaceChildren();status.textContent=attempted?'Confirmation result unverified. Check canonical history; retry only the same exact command.':'Secure confirmation could not be prepared. Check the request again.';}}
   finally{busyConfirm=false;if(active(n)){refresh.disabled=false;more.disabled=!last;if(root.contains(controls))confirm.disabled=false;}}
  };
 };
 const mountBdmV3Confirm=(selected,row,n)=>{
  if(!selected.confirmAvailable||selected.consumed||!project)return;
  const controls=el('div'),label=el('label','Founder audit reason'),reason=el('input'),confirm=el('button','Confirm exact initial BDM team');
  reason.type='text';reason.maxLength=500;confirm.type='button';label.append(reason);controls.append(label,confirm);details.append(controls);
  const fresh=()=>read(BDM_V3,{p_action:'preview',p_request:row.requestKey},x=>validBdmV3(x,row)&&x.confirmAvailable&&!x.consumed&&
   x.acceptedHash===selected.acceptedHash&&Date.parse(x.effectiveAtUtc)===Date.parse(selected.effectiveAtUtc));
  confirm.onclick=async()=>{
   if(!active(n)||busyConfirm||!root.contains(controls))return;
   const note=reason.value.trim(),locks=commandLocks??globalThis.navigator?.locks,cryptoApi=commandCrypto??globalThis.crypto;
   if(note.length<8||note.length>500){status.textContent='Enter an audit reason of 8–500 characters.';return;}
   if(!locks?.request||typeof cryptoApi?.randomUUID!=='function'||typeof cryptoApi?.subtle?.digest!=='function'){
    status.textContent='Secure command storage is unavailable. No BDM decision was sent.';return;}
   busyConfirm=true;confirm.disabled=true;refresh.disabled=true;more.disabled=true;
   let attempted=false;
   try{
    const exact=await fresh();if(!active(n)||!root.contains(controls))return;
    if(!exact){details.replaceChildren();status.textContent='The BDM scope changed. Review the request again.';return;}
    if(confirmLink('Confirm the entire specified Agency team ('+textScope(exact)+') for BDM, effective '+new Date(exact.effectiveAtUtc).toISOString()+' UTC? No salary is paid by this action.')!==true)return;
    const key=durableCommandKey(project,actor,'bdm-v3/'+exact.requestKey);
    await locks.request(key,async()=>{
     if(!active(n)||!root.contains(controls))return;
     const now=await fresh();if(!active(n)||!root.contains(controls))return;
     if(!now){details.replaceChildren();status.textContent='The BDM scope changed. Check canonical history.';return;}
     const localKey=await getExactDurableCommand({storage:commandStorage??globalThis.localStorage,cryptoApi,key,reason:note,
      snapshot:[now.requestKey,now.effectiveAtUtc,now.scopeGrain,now.acceptedHash,...scopes.map(k=>now[k])]});
     if(!active(n)||!root.contains(controls)||!await verify())return;
     attempted=true;
     const {data,error}=await client.rpc(BDM_V3,{p_action:'confirm',p_request:now.requestKey,p_accepted_hash:now.acceptedHash,p_confirmation_key:localKey,p_reason:note});
     if(!active(n))return;
     if(error||!['canonical_future_team_recorded','already_recorded'].includes(data?.status)||!uuid(data.canonicalPreviewToken)||
      data.decisionRevision!=='1'||data.scopeGrain!=='entire_agency_owner_team'||data.paid!==false||Date.parse(data.effectiveAtUtc)!==Date.parse(now.effectiveAtUtc))throw Error('Canonical decision receipt could not be verified.');
     const receipt=await read(BDM_V3,{p_action:'preview',p_request:now.requestKey},x=>validBdmV3(x,row)&&x.consumed&&!x.confirmAvailable&&
      x.acceptedHash===now.acceptedHash&&x.canonicalPreviewToken===data.canonicalPreviewToken&&x.decisionRevision===data.decisionRevision);
     if(!active(n))return;
     if(!receipt)throw Error('Canonical BDM readback could not be verified.');
     details.replaceChildren();details.textContent='Exact initial BDM decision verified for '+new Date(receipt.effectiveAtUtc).toISOString()+' UTC. No salary was paid.';
     status.textContent='Canonical BDM decision receipt verified.';
    });
   }catch{if(active(n)){details.replaceChildren();status.textContent=attempted?'Confirmation unverified. Check canonical history and retry only the same exact command.':'Secure BDM confirmation could not be prepared.';}}
   finally{busyConfirm=false;if(active(n)){refresh.disabled=false;more.disabled=!last;if(root.contains(controls))confirm.disabled=false;}}
  };
 };
 const draw=reply=>{
  const chunk=reply.requests;
  for(const r of chunk){
   if(seen.has(r.requestKey))continue;seen.add(r.requestKey);
   const item=el('li',relation[r.relation]+' • '+states[r.state]+' • '+textScope(r)+
     (v3Row(r)?' • Exact effective UTC time '+new Date(r.effectiveAtUtc).toISOString():r.effectiveMonth?' • Requested effective month '+r.effectiveMonth.slice(0,7):' • Legacy consent only, no effective date'));
   const check=el('button','Review exact team consent');check.type='button';
   check.onclick=async()=>{
    if(busyConfirm)return;const n=++serial;check.disabled=true;more.disabled=true;details.textContent='Checking exact consent scope…';
    try{
     if(v3Row(r)){
      const x=await read(BDM_V3,{p_action:'preview',p_request:r.requestKey},y=>validBdmV3(y,r));
      if(active(n))details.textContent=x?'BD → BDM • '+textScope(x)+' • Entire specified Agency team • '+states[x.state]+
       ' • Effective UTC '+new Date(x.effectiveAtUtc).toISOString()+' • Saudi month '+x.effectiveSaudiMonth+
       (x.consumed?' • Canonical decision recorded, revision '+x.decisionRevision:x.confirmAvailable?' • Exact scope verified for a separate Founder confirmation.':' • Consent only / scope held.'):
       'Exact BDM consent could not be verified. No action was taken.';
      if(x&&active(n))mountBdmV3Confirm(x,r,n);
      return;
     }
     const x=await read(PREVIEW,{p_request:r.requestKey},y=>validPreview(y,r));
     if(!active(n))return;
     details.textContent=x?relation[x.relation]+' • '+textScope(x)+' • '+states[x.state]+' • '+previewCodes[x.confirmationState]:
       'Exact team consent could not be verified. No action was taken.';
     if(x)mountConfirm(x,r,n);
    }catch{if(active(n))details.textContent='Exact team consent could not be verified. No action was taken.';}
    finally{if(current()&&root.contains(check))check.disabled=false;if(active(n))more.disabled=!last;}
   };
   item.append(check);rows.append(item);
  }
  last=chunk.length===limit?cursor(chunk[chunk.length-1]):null;more.disabled=!last;
  status.textContent=seen.size?seen.size+' team consent records shown.':'No team consent requests returned.';
 };
 const reload=async(before)=>{
  if(busyConfirm)return;const n=++serial;refresh.disabled=true;more.disabled=true;details.textContent='';
  if(!before){rows.replaceChildren();seen.clear();last=null;}
  try{const x=await list(before);if(!active(n))return;
   if(!x){status.textContent='Team consent could not be verified. Reopen Role Applications.';return;}
   draw(x);
  }catch{if(active(n))status.textContent='Team consent could not be verified. Reopen Role Applications.';}
  finally{if(active(n)){refresh.disabled=false;more.disabled=!last;}}
 };
 refresh.onclick=()=>reload(null);more.onclick=()=>last&&reload(last);
 card.append(heading,intro,status,rows,details,refresh,more);draw(first);
 if(!current())return false;root.append(card);return true;
}
