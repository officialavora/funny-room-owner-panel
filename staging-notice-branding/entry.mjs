import {mountNoticeBranding} from './branding.mjs?v=20261216-combined1';
const SITE='https://officialavora.github.io',PATH='/funny-room-owner-panel/staging-notice-branding/';
const state=document.querySelector('#state'),root=document.querySelector('#branding');let dispose=null,alive=true;
addEventListener('pagehide',()=>{alive=false;dispose?.();},{once:true});
async function open(){
 const route=new URL(location.href);if(route.origin!==SITE||![PATH,PATH+'index.html'].includes(route.pathname)||route.search||route.hash)throw Error('Use the official direct Staging notice branding page.');
 const [{createClient},{createRememberStorage},{STAGE_AUTH_URL,STAGE_PUBLIC_KEY}]=await Promise.all([import('https://esm.sh/@supabase/supabase-js@2'),import('../login-preferences.js?v=20261212-stage-isolation'),import('../staging-recovery-route.mjs?v=20261214-recovery1')]);
 if(STAGE_AUTH_URL!=='https://supaxsiylqysvzutwjrw.supabase.co')throw Error('Staging identity mismatch.');
 const preferences=createRememberStorage(globalThis,'funny-room-owner-staging-remember');
 const client=createClient(STAGE_AUTH_URL,STAGE_PUBLIC_KEY,{auth:{storage:preferences.storage,storageKey:'funny-room-owner-staging-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 dispose=await mountNoticeBranding({root,client,isCurrent:()=>alive});if(alive)state.textContent='Staging only • Founder access is checked by the server.';
}
open().catch(e=>{state.textContent=e.message||'Could not open Staging branding. Return to the Staging Owner Panel.';});
