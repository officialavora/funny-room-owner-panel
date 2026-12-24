export const normalizeInviteCode=value=>typeof value==='string'&&/^[A-F0-9]{10}$/i.test(value)&&value.length===10?value.toUpperCase():'';
// Align with native inviteLinks.mjs: one valid ref OR one valid room, never both.
export const normalizeRoomPublicId=value=>{
 const key=typeof value==='string'?value:typeof value==='number'&&Number.isSafeInteger(value)?String(value):'';
 return /^[1-9][0-9]{0,14}$/.test(key)?key:'';
};
export function parsePublicInviteQuery(search){
 if(typeof search!=='string'||search.length>512)return null;
 let result=null;
 for(const field of search.replace(/^\?/,'').split('&')){
  const i=field.indexOf('=');if(i<0)continue;
  try{const kind=decodeURIComponent(field.slice(0,i));if(kind!=='ref'&&kind!=='room')continue;
   const raw=decodeURIComponent(field.slice(i+1)),key=kind==='ref'?normalizeInviteCode(raw):normalizeRoomPublicId(raw);
   if(!key||result)return null;result={kind,key};
  }catch{return null}
 }
 return result;
}
export function inviteFromQuery(search){const r=parsePublicInviteQuery(search);return r?.kind==='ref'?r.key:'';}
export function legacyInviteDestination(search){
 const r=parsePublicInviteQuery(search);
 return r?'../?'+r.kind+'='+encodeURIComponent(r.key)+'#invite':'../#invite';
}
const PLAY_STORE='https://play.google.com/store/apps/details?id=com.funnyroomdev.funnyroom';
export function androidInviteInstall(search){
 const code=inviteFromQuery(search);
 const url=new URL(PLAY_STORE);
 if(code)url.searchParams.set('referrer',new URLSearchParams({fr_v:'1',fr_invite:code}).toString());
 return url.href;
}
export function mountInvite(doc,location,clipboard,{appleDevice=false}={}){
 const parsed=parsePublicInviteQuery(location.search),room=parsed?.kind==='room',code=parsed?.kind==='ref'?parsed.key:'';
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
 if(!parsed||!doc.getElementById('invite-code'))return false;
 const output=doc.getElementById('invite-code'), row=doc.getElementById('code-row');
 const open=doc.getElementById('open-app'), status=doc.getElementById('copy-status');
 output.textContent=parsed.key;
 if(room){
  output.setAttribute?.('aria-label','Room ID');
  for(const id of ['inviter-form','invite-signup-note','invite-reward-note']){const e=doc.getElementById(id);if(e)e.hidden=true;}
  doc.getElementById('code-note').textContent='Room ID';
 }else doc.getElementById('code-note').textContent=stage?'Use the separate Funny Room Staging app on your test phone.':'Copy this code before downloading, or open Funny Room if it is already installed.';
 row.hidden=false;
 open.href=(stage?'funnyroom-staging':'funnyroom')+'://'+(room?'room/'+encodeURIComponent(parsed.key):'invite?ref='+encodeURIComponent(code));
 open.hidden=false;
 const copy=doc.getElementById('copy-code');
 if(copy&&copy.dataset.inviteCopyBound!=='true'){
  copy.dataset.inviteCopyBound='true';
  copy.addEventListener('click',async()=>{
   const current=room?normalizeRoomPublicId(output.textContent):normalizeInviteCode(output.textContent);
   if(!current)return;
   try{await clipboard.writeText(current);status.textContent=room?'Room ID copied.':'Invite code copied.';}
   catch{status.textContent=room?'Room ID':'Copy is unavailable here. Select and copy the invite code manually.';output.focus();}
  });
 }
 return true;
}
if(typeof document!=='undefined'){
 const appleDevice=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 mountInvite(document,window.location,navigator.clipboard,{appleDevice});
}

