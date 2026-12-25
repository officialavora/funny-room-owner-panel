import {allPolicyShort} from './all-policy-short.mjs?v=20261224-all-tab-v1';
import {LEGAL_LANGUAGES} from './legal-languages.mjs?v=20261224-legal-v7';
import {mountLandingLocale,landingLocale,landingText} from './landing-locale.mjs?v=20261225-withdrawal-availability-v1';
import {parsePublicInviteQuery} from './invite/invite.mjs?v=20261224-room-invite-v1';
import {initialPublicRewardsHash,legacyBrandRedirectStarted} from './legacy-brand-redirect.mjs?v=20261224-brand-legacy-v3';
const legacyDirectoryHashes=new Set(['#policy-cd','#policy-cs-leader','#policy-cs','#policy-event-manager']); // Retired public bookmarks only.
const languages=new Set(LEGAL_LANGUAGES);
const documents=new Set(['privacy','terms','community','child-safety','delete-account','complaints']);
export function policyDocumentHref(language,slug){
 if(landingLocale(language)===language&&!languages.has(language))language='en';if(!languages.has(language)||!documents.has(slug))return null;
 return './policies/'+(language==='en'?'':language+'/')+slug+'/';
}
export function inviteRouteVisible(url){
 return url.hash==='#invite'||(!url.hash&&Boolean(parsePublicInviteQuery(url.search)));
}
const rewardsDirectoryHash='#policy-rewards';
const rewardSectionHashes=new Set(["#policy-room-rewards","#policy-reward-welcome","#policy-reward-check-in","#policy-reward-tasks","#policy-reward-follow","#policy-reward-gifts","#policy-reward-cashback","#policy-reward-lucky-gift","#policy-reward-svip","#policy-reward-recharge","#policy-reward-invite","#policy-reward-birthday","#policy-reward-ranking","#policy-reward-spin","#policy-reward-rocket","#policy-reward-weekly-star","#policy-reward-family","#policy-reward-cp","#policy-reward-agency","#policy-reward-bd","#policy-reward-pk","#policy-reward-game","#policy-reward-festival"]);
function navigationHash(hash){return rewardSectionHashes.has(hash)?rewardsDirectoryHash:hash;}
export function policyRouteVisible(hash,sections){
 return hash==='#policies'||legacyDirectoryHashes.has(hash)||sections.includes(navigationHash(hash));
}
export function selectedPolicySection(hash,sections){
 const current=navigationHash(hash);
 return sections.includes(current)?current:'#policy-app-rules';
}
export function policyCloseDestination(previousHash,search){
 if(['','#invite','#download'].includes(previousHash))return previousHash;
 return parsePublicInviteQuery(search)?'#invite':'#download';
}
export function enhancePolicyToggle({doc,win,sections,onRoute}){
 const groups={
  policy:{triggers:[...doc.querySelectorAll('[data-policy-toggle]')],close:doc.getElementById('policy-close'),open:()=>policyRouteVisible(win.location.hash,sections),destination:()=>policyCloseDestination(previous,win.location.search)},
  invite:{triggers:[...doc.querySelectorAll('[data-invite-toggle]')],close:doc.getElementById('invite-close'),open:()=>inviteRouteVisible(win.location),destination:()=>'#download'}
 };
 let previous=groups.policy.open()?null:win.location.hash,restore=null;
 const sync=()=>{
  if(!groups.policy.open())previous=win.location.hash;
  for(const g of Object.values(groups))for(const trigger of g.triggers)trigger.setAttribute('aria-expanded',String(g.open()));
  onRoute();
  if(restore&&!restore.group.open()){
   const {target}=restore;restore=null;
   if(target)win.requestAnimationFrame(()=>{target.focus({preventScroll:true});target.scrollIntoView?.({block:'nearest',inline:'nearest'});});
  }
 };
 const closeGroup=g=>{
  if(!g.open())return;
  restore={group:g,target:g.opener||g.triggers.at(-1)||null};
  win.location.hash=g.destination();
 };
 for(const g of Object.values(groups)){
  for(const el of g.triggers){
   el.setAttribute('role','button');
   el.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button>0||event.metaKey||event.altKey||event.ctrlKey||event.shiftKey)return;
    g.opener=el;
    if(g.open()){event.preventDefault();closeGroup(g);}
    // Otherwise use the link's real href to open and create history.
   });
   el.addEventListener('keydown',event=>{
    if(event.key!==' '||event.repeat||event.defaultPrevented)return;
    event.preventDefault();el.click();
   });
  }
  if(g.close){g.close.hidden=false;g.close.addEventListener('click',()=>closeGroup(g));}
 }
 doc.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.defaultPrevented||event.target?.closest?.('select'))return;
  const opened=Object.values(groups).find(g=>g.open());
  if(opened){event.preventDefault();closeGroup(opened);}
 });
 win.addEventListener('hashchange',sync);
 sync();
}
export function visiblePolicyScrollSection(entries,offset,hash){
 return entries.filter(([destination,section])=>{
  if(destination===rewardsDirectoryHash&&navigationHash(hash)!==rewardsDirectoryHash)return false;
  if(!section.getClientRects().length)return false;
  return section.getBoundingClientRect().top<=offset;
 }).at(-1)?.[0]??null;
}
export function mountPolicyHub(doc,win){
 const nav=doc.getElementById('policy-section-nav');
 const picker=doc.getElementById('policy-language');
 if(!nav||!picker)return;
 if(!legacyBrandRedirectStarted&&typeof doc.querySelector==='function'){
  const initial=initialPublicRewardsHash({href:win.location?.href,topLevel:win.top===win.self,hasBase:doc.querySelector('base')!==null});
  if(initial&&typeof win.location?.replace==='function')win.location.replace(initial);
 }
 const tabs=doc.getElementById('policy-role-tabs');
 const links=[...tabs.querySelectorAll(':scope > a[href^="#policy-"]')];
 const quickLink=doc.querySelector?.('[data-policy-quick-link]');
 if(quickLink)links.unshift(quickLink);
 const entries=links.map(a=>[a.getAttribute('href'),doc.getElementById(a.hash.slice(1))]).filter(([,s])=>s);
 const landingLocale=mountLandingLocale({doc,win,picker});
 const syncLanguage=()=>{
  landingLocale?.apply();
  const allTab=links.find(a=>a.hash==='#policy-all');
  if(allTab){const locale=picker.value;allTab.textContent=allPolicyShort(locale);allTab.setAttribute('aria-label',landingText('policy.all',locale)||'All Policy & Rewards');}
  for(const anchor of doc.querySelectorAll('a[data-policy-slug]')){
   const next=policyDocumentHref(picker.value,anchor.dataset.policySlug);
   if(next)anchor.setAttribute('href',next);
   let badge=anchor.querySelector?.('[data-urdu-fallback]');if(!badge){badge=doc.createElement('small');badge.textContent=' (English)';badge.setAttribute('data-urdu-fallback','');badge.setAttribute('lang','en');badge.setAttribute('dir','ltr');anchor.appendChild(badge);}badge.hidden=languages.has(picker.value);
  }
  for(const l of ['bn','ru','id','ne','tr','es','fr','ja','fil','pa','ml','bho','ta','as','gu','te','mai','mr','kn','or','fa','kok','sw','sd','zh','doi','pt','ko','it','nl','pl','sv','da','nb','ms','th','vi','de','fi','el','ro','he','uk','cs']){const el=doc.getElementById('legal-fallback-'+l);if(el)el.hidden=picker.value!==l;}
 };
 syncLanguage();
 picker.addEventListener('change',syncLanguage);
 const label=doc.getElementById('policy-language-control');
 if(label)label.hidden=false;
 const rewardLinks=[...nav.querySelectorAll('.policy-reward-types a[href^="#policy-"]')];
 const setCurrent=hash=>{
  const selected=navigationHash(hash);
  for(const a of links){
   a.setAttribute('aria-expanded',String(a.hash===selected));
   if(a.hash!==selected||(a.hash===rewardsDirectoryHash&&hash!==selected)){a.removeAttribute('aria-current');continue;}
   if(a.getAttribute('aria-current')!=='location')a.setAttribute('aria-current','location');
   if(a===quickLink)continue;
   const b=a.getBoundingClientRect(),n=tabs.getBoundingClientRect();
   // Physical deltas work for both LTR and RTL scroll containers, and keep the selected tab visible.
   if(b.left<n.left)tabs.scrollLeft+=b.left-n.left-8;
   else if(b.right>n.right)tabs.scrollLeft+=b.right-n.right+8;
   if(b.top<n.top)tabs.scrollTop+=b.top-n.top-8;
   else if(b.bottom>n.bottom)tabs.scrollTop+=b.bottom-n.bottom+8;
  }
 };
 picker.addEventListener('change',()=>setCurrent(win.location.hash));
 const routeTo=hash=>{win.location.hash=hash;};
 const wirePolicyLink=a=>{
  a.setAttribute('role','button');
  a.addEventListener('click',event=>{
   if(event.defaultPrevented||event.button>0||event.metaKey||event.altKey||event.ctrlKey||event.shiftKey)return;
   event.preventDefault();
   routeTo(navigationHash(win.location.hash)===a.hash?'#policies':a.hash);
  });
  a.addEventListener('keydown',event=>{
   if(event.key!==' '||event.repeat||event.defaultPrevented)return;
   event.preventDefault();
   a.click();
  });
 };
 for(const a of links)wirePolicyLink(a);
 const directory=doc.getElementById('policies');
 const inviteDetails=doc.getElementById('invite-details');
 const toolbar=doc.getElementById('policy-toolbar');
 // Keep hash anchors below the measured mobile toolbar, even after a language change/wrap.
 const measureToolbar=()=>{
  const height=Math.ceil(toolbar?.getBoundingClientRect?.().height||0);
  if(height>0)directory?.style?.setProperty?.('--policy-toolbar-height',height+'px');
 };
 if(toolbar&&typeof win.ResizeObserver==='function'){
  const observer=new win.ResizeObserver(measureToolbar);observer.observe(toolbar);
 }
 const destinations=entries.map(([hash])=>hash);
 const rewardsDirectory=doc.getElementById(rewardsDirectoryHash.slice(1));
 for(const link of rewardLinks){
  link.setAttribute('role','button');
  link.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button>0||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
   e.preventDefault();routeTo(link.hash===win.location.hash?rewardsDirectoryHash:link.hash);
  });
  link.addEventListener('keydown',e=>{
   if(e.key!==' '||e.repeat||e.defaultPrevented)return;
   e.preventDefault();link.click();
  });
 }

 const syncHash=()=>{
  const hash=win.location.hash;
  // Preserve old Follow bookmarks while keeping a single canonical Task reward section.
  if(hash==='#policy-reward-follow'){
   if(typeof win.location.replace==='function')win.location.replace('#policy-reward-tasks');
   else win.location.hash='#policy-reward-tasks';
   return;
  }
  const wasVisible=directory?.classList?.contains('is-policy-route');
  const visible=policyRouteVisible(hash,destinations);
  const rewardsVisible=navigationHash(hash)===rewardsDirectoryHash;
  const wasRewardsVisible=rewardsDirectory?.classList?.contains('is-rewards-route');
  rewardsDirectory?.classList?.toggle('is-rewards-route',rewardsVisible);
  directory?.classList?.toggle('is-policy-route',visible);
  directory?.classList?.toggle('is-all-policy-route',hash==='#policy-all');
  for(const [destination,panel] of entries)panel.classList.toggle('is-selected-policy',destination===hash);
  for(const link of rewardLinks)doc.getElementById(link.hash.slice(1))?.classList.toggle('is-selected-policy',link.hash===hash);
  directory?.classList?.toggle('has-selected-policy',destinations.includes(navigationHash(hash)));
  inviteDetails?.classList?.toggle('is-invite-route',inviteRouteVisible(win.location));
  measureToolbar();
  setCurrent(hash);
  for(const link of rewardLinks){
   const selected=link.hash===hash;
   link.setAttribute('aria-expanded',String(selected));
   if(selected){
    link.setAttribute('aria-current','location');
    // Rewards remain a fully expanded, unscrolled vertical list.
   }else link.removeAttribute('aria-current');
  }
  if(!wasVisible&&legacyDirectoryHashes.has(hash))win.requestAnimationFrame(()=>directory?.scrollIntoView());
  if(visible&&(!wasVisible||(rewardsVisible&&!wasRewardsVisible))&&destinations.includes(navigationHash(hash))&&win.CSS?.supports?.('selector(:has(*))')!==true){
   win.requestAnimationFrame(()=>doc.getElementById(hash.slice(1))?.scrollIntoView());
  }
 };
 enhancePolicyToggle({doc,win,sections:destinations,onRoute:syncHash});

}
if(typeof document!=='undefined')mountPolicyHub(document,window);



