export function showWithdrawalPinReset({root,rpc,isCurrent}){
 const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const box=el('section');box.className='section card';const id=el('input'),reason=el('input'),status=el('p'),lookup=el('button','Check PIN reset'),approve=el('button','Approve requested PIN reset');
 id.inputMode='numeric';id.setAttribute('aria-label','User permanent ID');reason.maxLength=500;reason.setAttribute('aria-label','PIN reset audit reason');
 for(const b of [lookup,approve]){b.type='button';b.className='mini';}approve.disabled=true;
 let revision=0,busy=false,snapshot=null;
 const invalidate=()=>{revision++;snapshot=null;approve.disabled=true;status.textContent='Check the current user before approving.';};id.oninput=invalidate;reason.oninput=invalidate;
 box.append(el('h3','Withdrawal PIN & Forgot PIN'),el('p','Applies to Company, Merchant and Seller withdrawals. PINs are never displayed. A reset only permits the user to set a new PIN after a fresh sign-in; it does not approve or pay a withdrawal.'),el('label','User permanent ID'),id,el('label','Reset audit reason'),reason,lookup,approve,status);root.replaceChildren(box);
 const call=async action=>{if(busy||!isCurrent())return;const publicId=id.value.trim(),why=reason.value.trim(),ticket=revision;
  if(!/^[1-9][0-9]{0,14}$/.test(publicId)){status.textContent='Enter a valid permanent ID.';return;}
  const pinned=snapshot;
  if(action==='approve'&&(!pinned||pinned.publicId!==publicId||!pinned.requestedAt||pinned.approvedAt||why.length<5||!globalThis.confirm('Approve PIN reset for ID '+publicId+'? The user must sign in again and choose their own new PIN.')))return;
  busy=true;lookup.disabled=true;approve.disabled=true;
  try{const value=await rpc('owner_withdrawal_pin_reset_v1',{p_public_id:publicId,p_action:action,p_expected_revision:action==='approve'?pinned.revision:null,p_reason:action==='approve'?why:''});if(!isCurrent()||revision!==ticket)return;
   if(value?.publicId!==publicId||typeof value.configured!=='boolean'||(value.revision!==null&&!/^[0-9]+$/.test(value.revision)))throw Error('PIN reset response was not verified.');
   snapshot=value;status.textContent=value.approvedAt?'Reset approved. The user must sign out and sign in again, then set a new PIN.':value.requestedAt?'User requested a PIN reset. Verify their identity before approval.':value.configured?'PIN configured; no reset request.':'No PIN configured. Initial setup requires a fresh sign-in.';
  }catch(e){if(isCurrent()&&revision===ticket){snapshot=null;status.textContent=e.message||'Reset result unavailable. Check status before retrying.';}}
  finally{busy=false;if(isCurrent()){lookup.disabled=false;approve.disabled=!(snapshot?.requestedAt&&!snapshot.approvedAt&&reason.value.trim().length>=5);}}
 };
 lookup.onclick=()=>void call('status');approve.onclick=()=>void call('approve');
}
