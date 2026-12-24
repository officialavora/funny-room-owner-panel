import {keys,validateManifest,visible} from './download/public-site-visibility.mjs?v=20261224-site-visibility-v1';
// Read-only preview of effective public presentation; never sends a notification.
export function previewVisibilityChanges(before,after){
 if(!before||!after||typeof before.site_enabled!=='boolean'||typeof after.site_enabled!=='boolean'||keys.some(k=>typeof before.sections?.[k]!=='boolean'||typeof after.sections?.[k]!=='boolean'))throw Error('Invalid visibility change preview');
 const out=[];
 if(before.site_enabled!==after.site_enabled)out.push({section:'site_enabled',operation:after.site_enabled?'show':'hide'});
 for(const k of keys)if(visible(before,k)!==visible(after,k))out.push({section:k,operation:visible(after,k)?'show':'hide'});
 return out;
}
export async function attachPublicSiteVisibility({root,client,actor,lane,isCurrent}){
 let busy=false,receipt=null;
 const current=()=>isCurrent()&&root.isConnected;
 const checkSession=async()=>{const {data,error}=await client.auth.getSession();if(error||!current()||data?.session?.user?.id!==actor||!data.session.access_token)throw Error('Session changed');return data.session.access_token};
 const rpc=async(name,args={})=>{const token=await checkSession();const {data,error}=await client.rpc(name,args).setHeader('Authorization','Bearer '+token);await checkSession();if(error)throw error;const m=data?.actor_id===actor?validateManifest(data.manifest,lane):null;if(!m)throw Error('Invalid visibility receipt');return m};
 const doc=root.ownerDocument;
 function el(tag,txt){let x=doc.createElement(tag);if(txt!==undefined)x.textContent=txt;return x}
 const status=el('p','Checking published visibility…');status.setAttribute('role','status');
 const heading=el('h3','Public Website Visibility');const note=el('p','Only public presentation changes. App rewards, payouts and legal access remain unchanged. Previously published files remain directly accessible.');
 const form=el('form');const checks={};const add=(id,text)=>{let label=el('label'),box=el('input');box.type='checkbox';box.name=id;label.append(box,doc.createTextNode(' '+text));form.append(label);checks[id]=box};
 add('site_enabled','Public website ON');
 for(const key of keys)add(key,key.replace(/^policy-reward-/,'Reward: ').replace(/^policy-/,'').replaceAll('-',' '));
 const reasonLabel=el('label','Reason (5–500 characters)');const reason=el('textarea');reason.required=true;reason.minLength=5;reason.maxLength=500;reasonLabel.append(reason);form.append(reasonLabel);
 const preview=el('div');preview.setAttribute('aria-live','polite');form.append(preview);const proposed=()=>({site_enabled:checks.site_enabled.checked,sections:Object.fromEntries(keys.map(k=>[k,checks[k].checked]))});function paint(){preview.replaceChildren(el('h4','Public visibility change preview'));if(!receipt)return;const changes=previewVisibilityChanges(receipt,proposed());preview.append(el('p',changes.length?'Effective public display changes only; no content deletion or notification is sent by this preview.':'No effective public display change.'));const list=el('ul');for(const x of changes)list.append(el('li',(x.operation==='show'?'Show: ':'Hide: ')+x.section.replace(/^policy-reward-/,'Reward: ').replace(/^policy-/,'').replaceAll('-',' ')));if(changes.length)preview.append(list);}for(const box of Object.values(checks))box.addEventListener('change',paint);
 const save=el('button','Save visibility');save.type='submit';save.className='primary';form.append(save);form.hidden=true;
 const reload=el('button','Refresh current visibility');reload.type='button';
 const notices=el('section');notices.dataset.policyNoticeControl='';const dynamic=el('section');dynamic.dataset.dynamicPolicyPublication='';const festival=el('section');festival.dataset.festivalPublicVisibility='';const currency=el('section');currency.dataset.countryCurrencyControl='';root.replaceChildren(heading,note,status,reload,form,festival,notices,dynamic,currency);
 void import('./owner-country-currency.mjs?v=20261224-v1').then(({attachCountryCurrency})=>{if(current())return attachCountryCurrency({root:currency,client,actor,lane,isCurrent:current});}).catch(()=>{if(current())currency.textContent='Country / Currency calculator controls unavailable.';});
 void import('./owner-festival-public-visibility.mjs?v=20261224-festival-public-review-v1').then(({attachFestivalPublicVisibility})=>{if(current())return attachFestivalPublicVisibility({root:festival,client,actor,lane,isCurrent:current,onSaved:()=>void load()});}).catch(()=>{if(current())festival.textContent='Festival public visibility unavailable; no change made.';});
 void import('./owner-policy-change-notice-control.mjs?v=d144ecee4afb').then(({attachPolicyNoticeControl})=>{if(current())return attachPolicyNoticeControl({root:notices,client,actor,lane,isCurrent:current});}).catch(()=>{if(current())notices.textContent='Policy notification settings unavailable; no notification sent.';});
 void import('./owner-dynamic-policy-publication.mjs?v=20261224-explicit-dynamic-publication-v1').then(({attachDynamicPolicyPublication})=>{if(current())return attachDynamicPolicyPublication({root:dynamic,client,actor,lane,isCurrent:current});}).catch(()=>{if(current())dynamic.textContent='Verified dynamic publication unavailable; no update or notification sent.';});
 function show(m){if(!current())return;receipt=m;checks.site_enabled.checked=m.site_enabled;for(const k of keys)checks[k].checked=m.sections[k];reason.value='';form.hidden=false;paint();status.textContent='Verified '+lane+' · revision '+m.revision;}
 function lock(v){busy=v;save.disabled=v;reload.disabled=v;for(const c of Object.values(checks))c.disabled=v;reason.disabled=v}
 async function load(){if(!current()||busy)return;lock(true);form.hidden=true;receipt=null;try{show(await rpc('owner_load_public_site_visibility_v1'))}catch{if(current())status.textContent='Visibility unavailable; no change made.'}finally{if(current())lock(false)}}
 reload.addEventListener('click',load);
 form.addEventListener('submit',async event=>{event.preventDefault();if(!current()||busy||!receipt)return;const r=reason.value.trim();if(r.length<5||r.length>500)return;lock(true);try{const payload={p_expected_revision:receipt.revision,p_site_enabled:checks.site_enabled.checked,p_sections:Object.fromEntries(keys.map(k=>[k,checks[k].checked])),p_reason:r};show(await rpc('owner_save_public_site_visibility_v1',payload));}catch{if(current()){receipt=null;form.hidden=true;status.textContent='Save outcome unverified. Refresh current visibility before any retry.'}}finally{if(current())lock(false)}});
 await load();
}
