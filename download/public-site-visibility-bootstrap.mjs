import {mountSiteVisibility,validateManifest} from './public-site-visibility.mjs?v=20261224-verified-transport-v2';
const url='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_site_visibility_v1';
const key='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
// Stable read-only RPC: bounded alternate transport, no cached or unverifiable content.
export async function readVerifiedVisibility(fetcher=fetch,now=Date.now){
 for(const method of ['POST','GET']){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const options={method,headers:{apikey:key,...(method==='POST'?{'Content-Type':'application/json'}:{})},cache:'no-store',signal:controller.signal};
   if(method==='POST')options.body='{}';
   const r=await fetcher(url,options);if(!r.ok)continue;
   const raw=await r.json(),v=Array.isArray(raw)&&raw.length===1?raw[0]:raw;
   if(validateManifest(v,'production',now()))return v;
  }catch{/* A bounded second read never bypasses the strict visibility manifest. */}
  finally{clearTimeout(timer);}
 }
 throw Error('Verified public visibility unavailable');
}
if(typeof document!=='undefined')mountSiteVisibility(document,window,{lane:'production',read:()=>readVerifiedVisibility()});
