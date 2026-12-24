import {validatePolicyNoticeControl} from './owner-policy-change-notice-control.mjs?v=d144ecee4afb';
const origins={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
const common=['policy-room-rewards','policy-reward-family','policy-reward-lucky-gift'];
const labels={'policy-room-rewards':'Room reward','policy-reward-family':'Family reward','policy-reward-lucky-gift':'Lucky Gift','policy-reward-cp':'CP reward plan','policy-reward-svip':'SVIP reward plan','policy-reward-weekly-star':'Weekly Star reward plan','policy-reward-invite':'Invite reward plan','policy-reward-game':'Game reward plan','policy-reward-agency':'Agency reward plan','policy-reward-bd':'BD reward plan','policy-reward-pk':'PK reward plan'};
export const dynamicPublicationSections=lane=>lane==='staging'?common.slice():lane==='production'?Object.keys(labels):[];
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
const rev=v=>typeof v==='string'&&/^(0|[1-9][0-9]{0,15})$/.test(v)&&BigInt(v)<=9007199254740991n;
const sha=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const fields=(v,k)=>object(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const isJson=(v,n=0)=>n<12&&(v===null||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||typeof v==='string'&&/^[a-z0-9_ -]{1,160}$/i.test(v)&&!uuid(v)||Array.isArray(v)&&v.length<=150&&v.every(x=>isJson(x,n+1))||object(v)&&Object.keys(v).length<=60&&Object.entries(v).every(([k,x])=>/^[a-z0-9_]{1,80}$/i.test(k)&&!/(actor|user_id|member_id|private|token|email|url|request|password|secret|account_id|device)/i.test(k)&&isJson(x,n+1)));
const snapshot=v=>fields(v,['visible'])&&v.visible===false||fields(v,['visible','payload'])&&v.visible===true&&object(v.payload)&&Object.keys(v.payload).length>=1&&Object.keys(v.payload).every(k=>['current','published_plan'].includes(k)&&object(v.payload[k]))&&isJson(v);
export function validateDynamicPublicationPreview(v,{actor,lane,section}){
 if(!dynamicPublicationSections(lane).includes(section)||!uuid(actor))throw Error('Unsupported projection scope');
 if(fields(v,['state'])&&v.state==='unavailable')return v;
 if(!fields(v,['state','section','environment','actor_id','expected_revision','expected_sha256','snapshot','previous'])||v.actor_id!==actor||v.environment!==lane||v.section!==section||!['baseline_required','unchanged','changed'].includes(v.state)||!rev(v.expected_revision)||!sha(v.expected_sha256)||!snapshot(v.snapshot)||!(v.previous===null||snapshot(v.previous))||JSON.stringify(v).length>140000)throw Error('Unverified publication preview');
 if(v.state==='baseline_required'?(v.previous!==null||v.expected_revision!=='0'):(v.previous===null||v.expected_revision==='0'))throw Error('Projection baseline mismatch');
 return v;
}
export function publicationChange(v){
 if(v.state==='baseline_required')return 'Baseline only — no notice';
 if(v.state==='unchanged')return 'No verified public change';
 if(v.state!=='changed')return 'Unavailable';
 return v.previous.visible===false?'Added':v.snapshot.visible===false?'Removed':'Edited';
}
export function prepareDynamicPublication(v,ctx,requestId){
 validateDynamicPublicationPreview(v,ctx);
 if(!['baseline_required','changed'].includes(v.state)||!uuid(requestId))throw Error('No explicit publication available');
 return {p_section:v.section,p_expected_revision:v.expected_revision,p_expected_sha256:v.expected_sha256,p_request_id:requestId};
}
export function validateDynamicPublicationResult(v,preview,ctx){
 validateDynamicPublicationPreview(preview,ctx);
 const base=['state','section','state_revision','actor_id','environment'];
 if(!object(v)||v.actor_id!==ctx.actor||v.environment!==ctx.lane||v.section!==ctx.section||!rev(v.state_revision))throw Error('Unverified publication receipt');
 if(v.state==='baseline_recorded_no_notice'){if(!fields(v,base)||preview.state!=='baseline_required'||v.state_revision!=='1')throw Error('Baseline receipt mismatch');return v;}
 if(v.state==='unchanged'){if(!fields(v,base)||v.state_revision!==preview.expected_revision)throw Error('Unchanged receipt mismatch');return v;}
 if(!fields(v,[...base,'revision','notice_id','idempotent'])||preview.state!=='changed'||v.state_revision!==(BigInt(preview.expected_revision)+1n).toString()||!rev(v.revision)||v.revision==='0'||typeof v.idempotent!=='boolean'||!['not_sent_off','not_sent_pre_enable','sent'].includes(v.state)||(v.state==='sent'?!uuid(v.notice_id):v.notice_id!==null))throw Error('Publication receipt mismatch');
 return v;
}
export function samePreview(a,b){return a?.state===b?.state&&a?.section===b?.section&&a?.expected_revision===b?.expected_revision&&a?.expected_sha256===b?.expected_sha256;}
async function sessionToken(client,actor,lane,live){
 const origin=origins[lane];if(!origin||client?.supabaseUrl?.replace(/\/$/,'')!==origin||!uuid(actor)||!live())throw Error('Founder session unavailable');
 const r=await client.auth.getSession(),s=r.data?.session,k=s?.access_token;
 if(r.error||!live()||s?.user?.id!==actor||typeof k!=='string'||k.split('.').length!==3)throw Error('Session changed');
 const j=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(j.iss!==origin+'/auth/v1'||j.sub!==actor||j.role!=='authenticated'||j.is_anonymous!==false||!uuid(j.session_id)||!Number.isFinite(j.exp)||j.exp<=Date.now()/1000)throw Error('Founder session unavailable');
 return k;
}
export async function attachDynamicPolicyPublication({root,client,actor,lane,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true,requestId=()=>crypto.randomUUID()}){
 const live=()=>root.isConnected&&isCurrent(),sections=dynamicPublicationSections(lane);if(!sections.length||!live())return false;
 const call=async(name,args={})=>{if(!['owner_load_policy_change_notice_control_v1','owner_preview_dynamic_policy_publication_v1','owner_publish_dynamic_policy_projection_v1'].includes(name))throw Error('Unsupported action');const k=await sessionToken(client,actor,lane,live),q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required');const r=await q.setHeader('Authorization','Bearer '+k);if(r.error||await sessionToken(client,actor,lane,live)!==k)throw Error('Result unavailable');return r.data;};
 const d=root.ownerDocument,E=(t,v)=>{const x=d.createElement(t);if(v!==undefined)x.textContent=v;return x;};
 const title=E('h3','Verified public reward updates'),note=E('p','Explicit server-projected policy publication only. No website deployment, no draft save, no payout. Notification control above remains unchanged. First baseline never sends a notice.');const status=E('p');status.setAttribute('role','status');
 const select=E('select');select.setAttribute('aria-label','Public reward section');for(const s of sections){const o=E('option',labels[s]);o.value=s;select.append(o);}
 const preview=E('button','Preview verified public update');preview.type='button';const publish=E('button','Publish verified update');publish.type='button';publish.className='primary';const details=E('div');details.setAttribute('aria-live','polite');root.replaceChildren(title,note,select,preview,publish,status,details);
 let snap=null,control=null,busy=false;const attempts=new Map();
 const ctx=()=>({actor,lane,section:select.value});
 const lock=()=>{select.disabled=busy;preview.disabled=busy;publish.disabled=busy||!snap||!control||!['baseline_required','changed'].includes(snap.state);publish.textContent=snap?.state==='baseline_required'?'Record baseline (no notice)':'Publish verified update';};
 const show=(p,c)=>{snap=p;control=c;details.replaceChildren(E('h4',publicationChange(p)),E('p','Notification setting: '+(c.enabled?'ON':'OFF')+' · '+(c.qualified?'qualified':'not qualified')+'. Server projection only; no website release.'));if(p.snapshot){for(const [name,value] of [['Current public projection',p.snapshot],['Previous verified projection',p.previous]]){const box=E('details'),summary=E('summary',name),pre=E('pre',value===null?'No recorded baseline':JSON.stringify(value,null,2));box.append(summary,pre);details.append(box);}}status.textContent=p.state==='unavailable'?'Current projection unavailable. Nothing can be published.':'Verified '+lane+' · revision '+p.expected_revision;};
 async function load(){if(!live()||busy)return;busy=true;snap=null;control=null;details.replaceChildren();lock();try{const x=ctx(),p=validateDynamicPublicationPreview(await call('owner_preview_dynamic_policy_publication_v1',{p_section:x.section}),x),c=validatePolicyNoticeControl(await call('owner_load_policy_change_notice_control_v1'),lane);if(live()&&ctx().section===x.section)show(p,c);}catch{if(live())status.textContent='Verified projection unavailable; no change or notice.';}finally{if(live()){busy=false;lock();}}}
 select.onchange=()=>{snap=null;control=null;details.replaceChildren();status.textContent='Preview the selected section before publication.';lock();};
 preview.onclick=load;
 publish.onclick=async()=>{if(!live()||busy||!snap||!control)return;const x=ctx(),p=snap,c=control,key=JSON.stringify([actor,lane,p.section,p.expected_revision,p.expected_sha256]);let args;try{const a=attempts.get(key)||{key,id:requestId()};args=prepareDynamicPublication(p,x,a.id);if(!confirmAction(publicationChange(p)+'. Record this verified public server projection? '+(c.enabled&&c.qualified&&p.state==='changed'?'A new in-app notice may be sent.':'No notification is expected.')))return;if(!live()||ctx().section!==x.section)return;attempts.set(key,a);}catch{status.textContent='Publication preparation failed.';return;}
 busy=true;lock();try{const fresh=validateDynamicPublicationPreview(await call('owner_preview_dynamic_policy_publication_v1',{p_section:x.section}),x),freshControl=validatePolicyNoticeControl(await call('owner_load_policy_change_notice_control_v1'),lane);if(!samePreview(p,fresh)||freshControl.revision!==c.revision||freshControl.enabled!==c.enabled||freshControl.qualified!==c.qualified)throw Error('Preview changed');const result=validateDynamicPublicationResult(await call('owner_publish_dynamic_policy_projection_v1',args),p,x);if(!live())return;attempts.delete(key);status.textContent=({baseline_recorded_no_notice:'Baseline recorded. No notice sent.',unchanged:'No change recorded.',not_sent_off:'Verified change recorded. Notification OFF; no notice sent.',not_sent_pre_enable:'Verified change recorded. No retrospective notice.',sent:'Verified change recorded; one in-app notice created.'})[result.state];snap=null;control=null;details.replaceChildren();}catch{if(live()){snap=null;control=null;details.replaceChildren();status.textContent='Outcome unverified or preview changed. Refresh before any retry; do not create a new publication request.';}}finally{if(live()){busy=false;lock();}}};
 status.textContent='Select a section, then preview. Nothing is published automatically.';lock();return true;
}