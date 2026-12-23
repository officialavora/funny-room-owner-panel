export const normalizeInviteCode=value=>typeof value==='string'&&/^[A-F0-9]{10}$/i.test(value)&&value.length===10?value.toUpperCase():'';
export function inviteFromQuery(search){
 const values=new URLSearchParams(search).getAll('ref');
 return values.length===1?normalizeInviteCode(values[0]):'';
}
export function legacyInviteDestination(search){
 const code=inviteFromQuery(search);
 return code?'../?ref='+encodeURIComponent(code)+'#invite':'../#invite';
}
const PLAY_STORE='https://play.google.com/store/apps/details?id=com.funnyroomdev.funnyroom';
export function androidInviteInstall(search){
 const code=inviteFromQuery(search);
 const url=new URL(PLAY_STORE);
 if(code)url.searchParams.set('referrer',new URLSearchParams({fr_v:'1',fr_invite:code}).toString());
 return url.href;
}
export function mountInvite(doc,location,clipboard,{appleDevice=false}={}){
 const code=inviteFromQuery(location.search);
 const input=doc.getElementById('inviter-code-input');if(input&&code)input.value=code;
 const stage=doc.documentElement?.dataset?.stageInvite==='true';
 const download=doc.getElementById('android-download');
 const install=doc.getElementById('invite-install');
 // Staging stays on its own existing routes; iOS retains the availability information.
 if(!stage){
  const play=androidInviteInstall(location.search);
  if(download)download.href=play;
  if(install&&!appleDevice)install.href=play;
 }
 if(!code||!doc.getElementById('invite-code'))return false;
 const output=doc.getElementById('invite-code'), row=doc.getElementById('code-row');
 const open=doc.getElementById('open-app'), status=doc.getElementById('copy-status');
 output.textContent=code;
 doc.getElementById('code-note').textContent=stage?'Use the separate Funny Room Staging app on your test phone.':'Copy this code before downloading, or open Funny Room if it is already installed.';
 row.hidden=false;
 open.href=(stage?'funnyroom-staging':'funnyroom')+'://invite?ref='+encodeURIComponent(code);
 open.hidden=false;
 const copy=doc.getElementById('copy-code');
 if(copy&&copy.dataset.inviteCopyBound!=='true'){
  copy.dataset.inviteCopyBound='true';
  copy.addEventListener('click',async()=>{
   const current=normalizeInviteCode(output.textContent);
   if(!current)return;
   try{await clipboard.writeText(current);status.textContent='Invite code copied.';}
   catch{status.textContent='Copy is unavailable here. Select and copy the invite code manually.';output.focus();}
  });
 }
 return true;
}
if(typeof document!=='undefined'){
 const appleDevice=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 mountInvite(document,window.location,navigator.clipboard,{appleDevice});
}

