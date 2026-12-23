import {keys,validateManifest} from './download/public-site-visibility.mjs?v=20261224-site-visibility-v1';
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
 const save=el('button','Save visibility');save.type='submit';save.className='primary';form.append(save);form.hidden=true;
 const reload=el('button','Refresh current visibility');reload.type='button';
 root.replaceChildren(heading,note,status,reload,form);
 function show(m){if(!current())return;receipt=m;checks.site_enabled.checked=m.site_enabled;for(const k of keys)checks[k].checked=m.sections[k];reason.value='';form.hidden=false;status.textContent='Verified '+lane+' · revision '+m.revision;}
 function lock(v){busy=v;save.disabled=v;reload.disabled=v;for(const c of Object.values(checks))c.disabled=v;reason.disabled=v}
 async function load(){if(!current()||busy)return;lock(true);form.hidden=true;receipt=null;try{show(await rpc('owner_load_public_site_visibility_v1'))}catch{if(current())status.textContent='Visibility unavailable; no change made.'}finally{if(current())lock(false)}}
 reload.addEventListener('click',load);
 form.addEventListener('submit',async event=>{event.preventDefault();if(!current()||busy||!receipt)return;const r=reason.value.trim();if(r.length<5||r.length>500)return;lock(true);try{const payload={p_expected_revision:receipt.revision,p_site_enabled:checks.site_enabled.checked,p_sections:Object.fromEntries(keys.map(k=>[k,checks[k].checked])),p_reason:r};show(await rpc('owner_save_public_site_visibility_v1',payload));}catch{if(current()){receipt=null;form.hidden=true;status.textContent='Save outcome unverified. Refresh current visibility before any retry.'}}finally{if(current())lock(false)}});
 await load();
}
