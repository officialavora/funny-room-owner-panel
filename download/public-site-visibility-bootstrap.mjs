import {mountSiteVisibility} from './public-site-visibility.mjs?v=20261224-site-visibility-v1';
// Production public page uses only its existing public publishable key.
const url='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_site_visibility_v1';
const key='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
mountSiteVisibility(document,window,{lane:'production',read:async()=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),5000);try{const r=await fetch(url,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:controller.signal});if(!r.ok)throw Error('Unavailable');return await r.json()}finally{clearTimeout(timer)}}});
