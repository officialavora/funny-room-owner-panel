// One additive Stage-only page. Reuse the official SDK and auth storage; no custom sign in.
const SITE='https://officialavora.github.io', DIRECTORY='/funny-room-owner-panel/staging-mp3-check/';
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
const PREF='funny-room-owner-staging-remember', KEY='funny-room-owner-staging-auth-v1';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export function isDirectStageRoute(href){
 try{const u=new URL(href);return u.origin===SITE&&[DIRECTORY,DIRECTORY+'index.html'].includes(u.pathname)&&!u.search&&!u.hash&&!u.username&&!u.password;}
 catch{return false;}
}
// This parses only local claims for routing/session continuity. Stage Auth and RLS validate the token.
export function stageSessionIdentity(session){
 try{
  const actor=session?.user?.id,token=session?.access_token;
  if(!uuid.test(actor??'')||typeof token!=='string'||token.length>8192||token.split('.').length!==3)return null;
  const piece=token.split('.')[1],c=JSON.parse(atob(piece.replaceAll('-','+').replaceAll('_','/')));
  if(c.iss!==STAGE+'/auth/v1'||c.sub!==actor||c.role!=='authenticated'||c.is_anonymous===true||!uuid.test(c.session_id??''))return null;
  return Object.freeze({actor,sessionId:c.session_id});
 }catch{return null;}
}
const same=(a,b)=>a&&b&&a.actor===b.actor&&a.sessionId===b.sessionId;
function exactMessage(code){
 switch(code){
 case 'not-signed-in':return 'No active direct Staging session here. Return to the Staging Owner Panel, then open this link in that same tab.';
 case 'role':return 'The active Staging account does not have verified Founder access.';
 case 'changed':return 'The Staging session changed. Recheck before starting a test.';
 default:return 'Could not verify the Staging session. No test was started.';
 }
}
const failure=code=>Object.assign(Error('Stage session unavailable'),{code});

export function installDirectStageCheck({host,doc,loadOfficial,loadFixture}){
 const status=doc.querySelector('#state'),button=doc.querySelector('#verify'),root=doc.querySelector('#test');
 if(!isDirectStageRoute(host.location.href)){
  status.textContent='Unavailable outside the official direct Staging tool URL.';button.disabled=true;
  return;
 }
 let client=null,publicKey=null,busy=false,pageAlive=true,generation=0,subscription=null;
 const invalidate=message=>{
  generation++;subscription?.unsubscribe?.();subscription=null;root.replaceChildren();
  if(message)status.textContent=message;
  button.disabled=false;
 };
 host.addEventListener('pagehide',()=>{pageAlive=false;invalidate();},{once:true});
 // Back/forward cache may preserve this page; do not reuse the old verification.
 host.addEventListener('pageshow',()=>{pageAlive=true;});
 button.onclick=async()=>{
  if(busy||!pageAlive||!isDirectStageRoute(host.location.href))return;
  invalidate();busy=true;button.disabled=true;status.textContent='Checking your direct Staging session…';
  const epoch=generation;let mounted=false;
  const onPage=()=>pageAlive&&generation===epoch&&isDirectStageRoute(host.location.href);
  try{
   if(!client){
    const {createClient,createRememberStorage,STAGE_AUTH_URL,STAGE_PUBLIC_KEY}=await loadOfficial();
    if(!onPage()||STAGE_AUTH_URL!==STAGE||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(STAGE_PUBLIC_KEY??''))throw failure('changed');
    const pref=createRememberStorage(host,PREF);
    publicKey=STAGE_PUBLIC_KEY;
    client=createClient(STAGE,publicKey,{auth:{storage:pref.storage,storageKey:KEY,persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});
   }
   const current=async()=>{
    const r=await client.auth.getSession(),session=r.data?.session,pin=stageSessionIdentity(session);
    if(r.error||!pin)throw failure('not-signed-in');
    if(!onPage())throw failure('changed');
    return {session,pin};
   };
   const initial=await current();
   const authorized=await client.auth.getUser(initial.session.access_token);
   if(authorized.error||authorized.data?.user?.id!==initial.pin.actor||authorized.data?.user?.is_anonymous===true)throw failure('not-signed-in');
   const read=async name=>{
    const r=await client.rpc(name,{}).setHeader('Authorization','Bearer '+initial.session.access_token);
    if(r.error||!onPage())throw failure('role');return r.data;
   };
   const access=await read('current_staff_access');if(access?.is_staff!==true)throw failure('role');
   const authority=await read('current_authority_contexts');if(authority?.is_founder!==true)throw failure('role');
   const mode=await read('owner_stage_mp3_status_v1');if(mode?.environment!=='staging')throw failure('role');
   if(mode.panel_enabled!==false){
    status.textContent='Global Stage MP3 must already be OFF for this private rehearsal. Nothing was changed.';return;
   }
   if(!same((await current()).pin,initial.pin))throw failure('changed');
   const {mountPrivateMp3Test}=await loadFixture();
   if(!onPage()||!same((await current()).pin,initial.pin))throw failure('changed');
   subscription=client.auth.onAuthStateChange((event,s)=>{
    if(!onPage())return;
    if(event==='SIGNED_OUT'||!same(stageSessionIdentity(s),initial.pin)){
      // Don't run SDK/auth operations from within auth event dispatch.
      queueMicrotask(()=>{if(onPage())invalidate(exactMessage('changed'));});
    }
   }).data?.subscription;
   mountPrivateMp3Test({root,client,publicKey,isCurrent:onPage,validateSession(s){
    if(!same(stageSessionIdentity(s),initial.pin))throw failure('changed');
   }});
   mounted=true;status.textContent='Staging Founder verified. No test has started.';
  }catch(e){if(onPage()){root.replaceChildren();status.textContent=exactMessage(e?.code);}}
  finally{busy=false;if(onPage())button.disabled=mounted;}
 };
}

if(typeof document!=='undefined'){
 installDirectStageCheck({host:globalThis,doc:document,
  loadOfficial:async()=>{
   const [{createClient},{createRememberStorage},{STAGE_AUTH_URL,STAGE_PUBLIC_KEY}]=await Promise.all([
    import('https://esm.sh/@supabase/supabase-js@2'),import('../login-preferences.js?v=20261212-stage-isolation'),import('../staging-recovery-route.mjs?v=20261214-recovery1')
   ]);
   return {createClient,createRememberStorage,STAGE_AUTH_URL,STAGE_PUBLIC_KEY};
  },
  loadFixture:()=>import('./fixture.mjs?v=20261216-diagnostics1')
 });
}
