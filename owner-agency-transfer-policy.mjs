// Existing Founder-only host_agency DRAFT RPCs; no authorization/activation/payment.
const origins=Object.freeze({production:'https://zspcgyhchaqpiyujyxqp.supabase.co',staging:'https://supaxsiylqysvzutwjrw.supabase.co'});
const MAX=900000000000000n;
const integer=v=>typeof v==='string'&&/^(0|[1-9][0-9]{0,14})$/.test(v)&&BigInt(v)<=MAX;
export function parseAgencyDraft(v){
 if(v?.route!=='host_agency'||v.currency!=='USD'||!integer(v.revision)||(v.minimum_minor!==null&&(!integer(v.minimum_minor)||BigInt(v.minimum_minor)<1n))||v.agency_owner_floor_minor!=='0'||v.fee_bps!==0||v.host_own_agency_only!==true||v.options_are_draft!==true||v.activates_withdrawals!==false||v.request_window!=='future_disabled')throw Error('Agency transfer policy could not be verified.');
 return Object.freeze({revision:v.revision,minimum:v.minimum_minor});
}
export function agencyDraftAmount(noMin,amount){
 if(noMin===true)return null;
 if(typeof amount!=='string'||!/^(0|[1-9][0-9]{0,12})(\.[0-9]{1,2})?$/.test(amount))throw Error('Enter a positive exact USD minimum.');
 const [w,f='']=amount.split('.'),n=BigInt(w)*100n+BigInt(f.padEnd(2,'0'));
 if(n<1n||n>MAX)throw Error('Enter a positive exact USD minimum.');
 return n.toString();
}
const usd=v=>v===null?'':String(BigInt(v)/100n)+'.'+String(BigInt(v)%100n).padStart(2,'0');
export function createAgencyPolicyApi({client,actorId,origin,environment,isCurrent}){
 if(origins[environment]!==origin||!actorId||typeof isCurrent!=='function')throw Error('Invalid Owner environment.');
 let busy=false,uncertain=false,verified=null;
 const check=async()=>{if(!isCurrent()||String(client.supabaseUrl).replace(/\/$/,'')!==origin)throw Error('Owner scope changed.');const u=await client.auth.getUser();if(u.error||u.data?.user?.id!==actorId||!isCurrent())throw Error('Owner session changed.');};
 const read=async()=>{if(busy)throw Error('Request already in progress.');busy=true;try{await check();const r=await client.rpc('owner_load_usd_withdrawal_review_v1',{p_route:'host_agency'});await check();if(r.error)throw r.error;verified=parseAgencyDraft(r.data);uncertain=false;return verified;}finally{busy=false;}};
 return Object.freeze({read,isLocked:()=>busy||uncertain,save:async({expected,minimum,reason,confirmed})=>{
  if(busy||uncertain||!verified||verified!==expected||confirmed!==true)throw Error('Reload and review this exact draft.');
  if(minimum!==null&&(!integer(minimum)||BigInt(minimum)<1n))throw Error('Invalid minimum.');
  if(typeof reason!=='string'||reason.trim().length<8||reason.trim().length>250||/[\x00-\x1f\x7f]/.test(reason))throw Error('Reason must be 8–250 characters.');
  if(minimum===verified.minimum)return verified; // no needless audit or revision on identical choice
  busy=true;try{await check();uncertain=true;const r=await client.rpc('owner_save_usd_withdrawal_review_v1',{p_route:'host_agency',p_expected_revision:expected.revision,p_minimum_minor:minimum,p_agency_owner_floor_minor:'0',p_fee_bps:0,p_reason:reason.trim()});await check();if(r.error)throw r.error;const next=parseAgencyDraft(r.data);if(BigInt(next.revision)!==BigInt(expected.revision)+1n||next.minimum!==minimum)throw Error('Unexpected draft receipt; reload before retrying.');verified=next;uncertain=false;return next;}finally{busy=false;}
 }});
}
export function mountAgencyTransferPolicy(root,{api,isCurrent}){
 const doc=root.ownerDocument,node=(tag,txt)=>{let e=doc.createElement(tag);if(txt)e.textContent=txt;return e;};
 root.className='section card';root.replaceChildren();
 const title=node('h3','Agency Transfer'),status=node('p','Loading policy…'),info=node('p','Own Agency Owner · No fee · Draft only; transfer remains unavailable.');
 const label=node('label',' No fixed minimum'),check=node('input');check.type='checkbox';label.prepend(check);
 const amount=node('input');amount.type='text';amount.inputMode='decimal';amount.placeholder='Minimum USD';amount.setAttribute('aria-label','Agency transfer minimum USD');
 const reason=node('input');reason.type='text';reason.maxLength=250;reason.placeholder='Reason for change';reason.setAttribute('aria-label','Policy audit reason');
 const save=node('button','Save draft'),reload=node('button','Reload');save.className='mini';reload.className='mini';save.disabled=true;amount.disabled=true;check.disabled=true;
 root.append(title,info,status,label,amount,reason,save,reload);let snapshot=null,working=false;
 const current=()=>root.isConnected&&isCurrent();const controls=()=>{if(!current())return;save.disabled=working||!snapshot||api.isLocked();check.disabled=working||!snapshot;amount.disabled=working||!snapshot||check.checked;reload.disabled=working;};
 const show=v=>{snapshot=v;check.checked=v.minimum===null;amount.value=usd(v.minimum);status.textContent='Minimum: '+(v.minimum===null?'None (positive USD only)':'$'+usd(v.minimum));controls();};
 const load=async()=>{if(working)return;working=true;controls();try{const v=await api.read();if(current())show(v);}catch{if(current()){snapshot=null;status.textContent='Could not verify policy. Reload to retry.';}}finally{working=false;controls();}};
 check.onchange=controls;reload.onclick=()=>void load();save.onclick=async()=>{if(working||!snapshot||api.isLocked())return;try{const min=agencyDraftAmount(check.checked,amount.value);if(min===snapshot.minimum){status.textContent='No change needed.';return;}if(!globalThis.confirm('Save the Agency Transfer minimum draft? No money moves and the transfer route remains disabled.'))return;working=true;controls();const v=await api.save({expected:snapshot,minimum:min,reason:reason.value,confirmed:true});if(current())show(v);}catch{if(current()){status.textContent=api.isLocked()?'Result needs verification. Reload before any further edit.':'Draft could not be saved. Check amount and reason.';}}finally{working=false;controls();}};
 void load();
}
