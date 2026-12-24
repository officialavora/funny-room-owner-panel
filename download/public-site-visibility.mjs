export const roles=['policy-host','policy-agency','policy-bd','policy-bdm','policy-admin','policy-super-admin','policy-coin-seller','policy-tips'];
export const rewards=['policy-room-rewards',...['welcome','check-in','tasks','gifts','cashback','lucky-gift','svip','recharge','invite','birthday','ranking','spin','rocket','weekly-star','family','cp','agency','bd','pk','game'].map(x=>'policy-reward-'+x)];
export const keys=['download','invite','policy-all','policy-rewards',...roles,...rewards];
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
export function validateManifest(v,lane,now=Date.now()){
 if(!exact(v,['schema','environment','checked_at','revision','site_enabled','sections'])||v.schema!=='funnyroom.public-site.visibility.v1'||v.environment!==lane||!(/^[1-9]\d{0,18}$/).test(v.revision)||typeof v.revision!=='string'||typeof v.site_enabled!=='boolean'||!exact(v.sections,keys)||keys.some(k=>typeof v.sections[k]!=='boolean'))return null;
 const t=Date.parse(v.checked_at);return Number.isFinite(t)&&t<=now+3000&&now-t<=30000?v:null;
}
export function visible(v,k){
 if(k==='policy-app-rules')return true;
 if(!v?.site_enabled||!v.sections[k])return false;
 if(rewards.includes(k))return v.sections['policy-rewards'];
 if(k==='policy-rewards')return rewards.some(r=>v.sections[r]);
 return true;
}
export function combinedRolesVisible(v){return visible(v,'policy-all')&&['policy-host','policy-agency','policy-bd'].every(k=>visible(v,k))}
export const visibleWithFestival=(v,k,festivalVisible=false)=>k==='policy-rewards'?visible(v,k)||Boolean(v?.site_enabled&&v.sections?.['policy-rewards']&&festivalVisible):visible(v,k);
export function publicPolicyEntryHash(v,festivalVisible=false){
 if(visible(v,'policy-room-rewards'))return '#policy-room-rewards';
 return visibleWithFestival(v,'policy-rewards',festivalVisible)?'#policy-rewards':'#policy-app-rules';
}
export function hiddenPolicyFallback(v,hash,festivalVisible=false){
 return rewards.includes(hash)&&visibleWithFestival(v,'policy-rewards',festivalVisible)?'#policy-rewards':'#policy-app-rules';
}
export function applyManifest(doc,v,festivalVisible=false){
 const mark=(el,show)=>{if(el)el.toggleAttribute('data-site-withheld',!show)};
 for(const k of keys){const show=visibleWithFestival(v,k,festivalVisible);if(k!=='download')mark(doc.getElementById(k==='invite'?'invite-details':k),show);if(k==='invite')mark(doc.getElementById('invite'),show);for(const a of doc.querySelectorAll('a[href="#'+k+'"]'))mark(a,show)}
 mark(doc.getElementById('combined-role-pay'),combinedRolesVisible(v));
 mark(doc.getElementById('combined-reward-summary'),visible(v,'policy-all')&&visibleWithFestival(v,'policy-rewards',festivalVisible));
 for(const a of doc.querySelectorAll('#combined-reward-links a'))mark(a,a.hash==='#policy-reward-festival'?Boolean(v?.site_enabled&&v.sections['policy-rewards']&&festivalVisible):visible(v,a.hash.slice(1)));
 for(const a of doc.querySelectorAll('[data-invite-toggle]'))mark(a,visible(v,'invite'));
 // Landing policy banners open Rewards; essential App Rules are separate permanent links.
 mark(doc.querySelector('.android-card'),visible(v,'download'));
 mark(doc.querySelector('.ios-card'),visible(v,'download'));
 mark(doc.querySelector('.policy-share-row'),!!v?.site_enabled&&visibleWithFestival(v,'policy-rewards',festivalVisible));
 for(const el of doc.querySelectorAll('.platform-grid > *'))if(el.querySelector('#invite-card-title'))mark(el,visible(v,'invite'));
 mark(doc.getElementById('download'),!!v?.site_enabled);
 mark(doc.getElementById('site-availability'),!v?.site_enabled);
 mark(doc.querySelector('.site-legal-access'),!v?.site_enabled);
 // Keep a working policy entry even when the Rewards landing is switched off.
 for(const a of doc.querySelectorAll('[data-policy-toggle]')){a.setAttribute('href',publicPolicyEntryHash(v,festivalVisible));mark(a,!!v?.site_enabled);}
 mark(doc.querySelector('main'),!!v?.site_enabled);
 doc.documentElement.removeAttribute('data-site-checking');
}
export function mountSiteVisibility(doc,win,{read,lane,now=Date.now}){
 let current=null,serial=0,timer,expiry,renderedSignature=null,festivalVisible=null;
 const apply=()=>{applyManifest(doc,current,festivalVisible);const hash=win.location.hash.slice(1);const sig=current?JSON.stringify([current.revision,current.site_enabled,current.sections,festivalVisible]):'unavailable';const changed=sig!==renderedSignature,firstReveal=renderedSignature==='unavailable'&&!!current?.site_enabled;renderedSignature=sig;if(current?.site_enabled&&keys.includes(hash)&&!visibleWithFestival(current,hash,festivalVisible)&&!(hash==='policy-rewards'&&current.sections['policy-rewards']&&festivalVisible===null)){const next=hiddenPolicyFallback(current,hash,festivalVisible);if(win.location.hash!==next)win.location.replace(next);}else if(changed&&current?.site_enabled){win.dispatchEvent(new win.Event('hashchange'));if(firstReveal&&hash){win.requestAnimationFrame?.(()=>{if(win.location.hash.slice(1)===hash&&current?.site_enabled)doc.getElementById(hash)?.scrollIntoView?.({block:'start',behavior:'instant'});});}}};
 async function refresh(){const id=++serial;win.clearTimeout(timer);try{const r=await read();if(id===serial)current=validateManifest(r,lane,now());}catch{if(id===serial)current=null;}if(id!==serial)return;apply();win.clearTimeout(expiry);if(current)expiry=win.setTimeout(()=>{current=null;apply()},Math.max(0,Date.parse(current.checked_at)+30000-now()));timer=win.setTimeout(refresh,10000)}
 apply();void refresh();
 win.addEventListener('hashchange',apply);
 const onFestival=e=>{festivalVisible=e.detail===true?true:e.detail===false?false:null;apply()};win.addEventListener('funnyroom-festival-visibility',onFestival);
 doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState!=='hidden'){current=null;apply();void refresh()}});
 const summary=doc.getElementById('combined-reward-links');
 if(summary&&win.MutationObserver)new win.MutationObserver(apply).observe(summary,{childList:true,subtree:true});
 return {refresh,stop(){++serial;win.clearTimeout(timer);win.clearTimeout(expiry);win.removeEventListener('funnyroom-festival-visibility',onFestival);current=null;festivalVisible=false;apply()}};
}
