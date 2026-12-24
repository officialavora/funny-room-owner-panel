import {legacyBrandRedirectStarted,safePublicQuery} from '../legacy-brand-redirect.mjs?v=20261224-brand-legacy-v2';
if(!legacyBrandRedirectStarted&&window.top===window.self&&!document.querySelector('base')){
 const query=safePublicQuery(window.location.search);
 if(query&&(!window.location.hash||window.location.hash==='#invite')){
  const next=new URL('../'+query.query+'#invite',window.location.href);
  window.location.replace(next.href);
 }
}
