export const normalizeInviteCode=value=>typeof value==='string'&&/^[A-F0-9]{10}$/i.test(value)&&value.length===10?value.toUpperCase():'';
export function inviteFromQuery(search){
 const values=new URLSearchParams(search).getAll('ref');
 return values.length===1?normalizeInviteCode(values[0]):'';
}
export function legacyInviteDestination(search){
 const code=inviteFromQuery(search);
 return code?'../?ref='+encodeURIComponent(code)+'#invite':'../#invite';
}
export function mountInvite(doc,location,clipboard){
 const code=inviteFromQuery(location.search);
 const stage=doc.documentElement?.dataset?.stageInvite==='true';
 if(!code||!doc.getElementById('invite-code'))return false;
 const output=doc.getElementById('invite-code'), row=doc.getElementById('code-row');
 const open=doc.getElementById('open-app'), status=doc.getElementById('copy-status');
 output.textContent=code;
 doc.getElementById('code-note').textContent=stage?'Use the separate Funny Room Staging app on your test phone.':'Copy this code before downloading, or open Funny Room if it is already installed.';
 row.hidden=false;
 open.href=(stage?'funnyroom-staging':'funnyroom')+'://invite?ref='+encodeURIComponent(code);
 open.hidden=false;
 doc.getElementById('copy-code').addEventListener('click',async()=>{
  try{await clipboard.writeText(code);status.textContent='Invite code copied.';}
  catch{status.textContent='Copy is unavailable here. Select and copy the invite code manually.';output.focus();}
 });
 return true;
}
if(typeof document!=='undefined')mountInvite(document,window.location,navigator.clipboard);

