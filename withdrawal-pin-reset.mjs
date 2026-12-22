// App integration should pass the running same-project auth client, actor and origin.
export function createWithdrawalPinPanelRpc({client,actorId,origin,isCurrent}){
 if(!client?.auth?.getSession||typeof actorId!=='string'||!actorId||
   !['https://supaxsiylqysvzutwjrw.supabase.co','https://zspcgyhchaqpiyujyxqp.supabase.co'].includes(origin))throw Error('Protected panel session missing');
 const valid=x=>{try{
  if(x?.user?.id!==actorId)return false;
  const part=x.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  const claims=JSON.parse(atob(part));return claims.sub===actorId&&claims.iss===origin+'/auth/v1'&&claims.role==='authenticated'&&claims.is_anonymous!==true;
 }catch{return false;}};
 return async(name,args)=>{
  if(!isCurrent()||name!=='owner_withdrawal_pin_reset_v1'||Object.keys(args??{}).sort().join(',')!=='p_action,p_expected_revision,p_public_id,p_reason')
    throw Error('PIN reset outside current Founder view');
  let timer,expired=false;const abort=new AbortController();
  try{return await Promise.race([(async()=>{
   const before=await client.auth.getSession(),s=before.data?.session;
   if(before.error||!valid(s)||expired||!isCurrent())throw Error('Account or panel changed');
   let q=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);
   if(typeof q.abortSignal==='function')q=q.abortSignal(abort.signal);
   const result=await q,after=await client.auth.getSession();
   if(after.error||!valid(after.data?.session)||!isCurrent()||expired)throw Error('Account or panel changed; check current status');
   if(result.error)throw result.error;return result.data;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('PIN status outcome not verified'));},15000);})]);}
  finally{clearTimeout(timer);}
 };
}
// Owner Panel reset workflow; never reads, writes or displays a user's PIN.
export function showWithdrawalPinReset({root,rpc,isCurrent,client,actorId,origin}){
 if(client)rpc=createWithdrawalPinPanelRpc({client,actorId,origin,isCurrent});
 if(!root||typeof rpc!=='function'||typeof isCurrent!=='function')throw Error('Missing protected withdrawal panel');
 const d=root.ownerDocument;const el=(tag,text='')=>{const e=d.createElement(tag);e.textContent=text;return e;};
 const box=el('section');box.className='section card';
 const fields=(name,max)=>{const l=el('label',name),n=el('input');n.maxLength=max;l.append(n);return [l,n];};
 const [idLabel,id]=fields('User permanent ID',19),[reasonLabel,reason]=fields('PIN reset audit reason',500);
 const lookup=el('button','Check PIN reset'),approve=el('button','Approve requested PIN reset'),status=el('p'),check=el('input');
 const checkLabel=el('label','I verified the user and am approving their requested PIN reset.');check.type='checkbox';checkLabel.prepend(check);
 id.inputMode='numeric';for(const b of [lookup,approve]){b.type='button';b.className='mini';}
 status.setAttribute('role','status');
 box.append(el('h3','Withdrawal PIN & Forgot PIN'),el('p','Company, Merchant and Seller PINs stay private. Approval only allows a new PIN after a fresh sign-in. It never approves or pays a withdrawal.'),idLabel,reasonLabel,lookup,checkLabel,approve,status);
 root.replaceChildren(box);
 let generation=0,busy=false,snapshot=null;
 const validId=x=>/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
 const validRev=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x)&&BigInt(x)<=9223372036854775807n;
 const date=x=>x===null||(typeof x==='string'&&Number.isFinite(Date.parse(x)));
 const context=()=>isCurrent()&&box.isConnected;
 const pending=x=>Boolean(x?.requestedAt&&!x.approvedAt&&validRev(x.revision));
 const key=()=>id.value.trim();
 function sync(){lookup.disabled=busy;check.disabled=busy||!pending(snapshot);approve.disabled=busy||!pending(snapshot)||snapshot.publicId!==key()||!check.checked||reason.value.trim().length<5;}
 id.oninput=()=>{generation++;snapshot=null;check.checked=false;status.textContent='Check the current user before approving.';sync();};
 reason.oninput=()=>{check.checked=false;sync();};check.onchange=sync;
 function validate(x,expected){
  if(x?.publicId!==expected||typeof x.configured!=='boolean'||(x.revision!==null&&!validRev(x.revision))||
   !date(x.requestedAt)||!date(x.approvedAt)||!date(x.lockedUntil)||((x.requestedAt||x.approvedAt)&&!validRev(x.revision))
   ||(x.approvedAt&&(!x.requestedAt||Date.parse(x.approvedAt)<Date.parse(x.requestedAt))))throw Error('PIN status could not be verified.');
  return x;
 }
 function label(x){return x.approvedAt?'Reset approved. The user must sign out, sign in again, and set their own PIN.':
    x.requestedAt?'A reset is pending. Verify the user before approving.':
    x.configured?'PIN configured; no pending reset.':'No PIN configured. Initial setup requires a fresh sign-in.';}
 const invoke=async(action,publicId,rev=null,why='')=>{
  if(!context())throw Error('Panel changed');
  const r=await rpc('owner_withdrawal_pin_reset_v1',{p_public_id:publicId,p_action:action,p_expected_revision:rev,p_reason:why});
  if(r?.error)throw Error(r.error.message||'PIN request unavailable');
  return validate((r&&Object.hasOwn(r,'data'))?r.data:r,publicId);
 };
 lookup.onclick=async()=>{
  if(!context()||busy)return;const who=key();if(!validId(who)){status.textContent='Enter a valid permanent ID.';return;}
  const run=++generation;busy=true;snapshot=null;check.checked=false;sync();
  try{const r=await invoke('status',who);if(context()&&run===generation){snapshot=r;status.textContent=label(r);}}
  catch{if(context()&&run===generation)status.textContent='PIN status unavailable. No change sent.';}
  finally{busy=false;if(context())sync();}
 };
 approve.onclick=async()=>{
  if(!context()||busy||approve.disabled)return;const before=snapshot,why=reason.value.trim(),who=key();
  const run=++generation;busy=true;check.checked=false;sync();
  try{
   const approved=await invoke('approve',who,before.revision,why);
   if(!context()||run!==generation)return;
   if(!approved.approvedAt||approved.requestedAt!==before.requestedAt||BigInt(approved.revision)!==BigInt(before.revision)+1n)throw Error();
   const readback=await invoke('status',who);
   if(!context()||run!==generation)return;
   if(readback.revision!==approved.revision||readback.approvedAt!==approved.approvedAt||readback.requestedAt!==before.requestedAt)throw Error();
   snapshot=readback;reason.value='';status.textContent=label(readback);
  }catch{if(context()&&run===generation){snapshot=null;status.textContent='Approval outcome not verified. Check current PIN reset status before trying again.';}}
  finally{busy=false;if(context())sync();}
 };
 sync();
 return ()=>{generation++;box.remove();};
}
