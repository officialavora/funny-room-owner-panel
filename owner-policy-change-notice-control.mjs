const origins={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
const rev=v=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<9223372036854775807n;
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
const fields=['enabled','revision','qualified','environment','mode'];
export function validatePolicyNoticeControl(r,lane){
 if(!Object.hasOwn(origins,lane)||!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==fields.length||!fields.every(k=>Object.hasOwn(r,k))||typeof r.enabled!=='boolean'||typeof r.qualified!=='boolean'||(r.enabled&&!r.qualified)||!rev(r.revision)||r.environment!==lane||r.mode!=='in_app_only')throw Error('Verified policy notification control unavailable');
 return r;
}
export function preparePolicyNoticeControlSave(before,lane,enabled,reason){
 validatePolicyNoticeControl(before,lane);
 if(typeof enabled!=='boolean'||enabled===before.enabled||(enabled&&!before.qualified)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>500)throw Error('Change and audit reason required; unqualified activation unavailable');
 return {p_enabled:enabled,p_expected_revision:before.revision,p_reason:reason.trim()};
}
export async function attachPolicyNoticeControl({root,client,actor,lane,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true}){
 const origin=origins[lane],live=()=>root.isConnected&&isCurrent();
 if(!origin||client?.supabaseUrl?.replace(/\/$/,'')!==origin||!uuid(actor)||!live())return false;
 const token=async()=>{if(!live())throw Error('View changed');const r=await client.auth.getSession(),s=r.data?.session,k=s?.access_token;if(r.error||!live()||s?.user?.id!==actor||typeof k!=='string'||k.split('.').length!==3)throw Error('Session changed');const j=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(j.iss!==origin+'/auth/v1'||j.sub!==actor||j.role!=='authenticated'||j.is_anonymous!==false||!uuid(j.session_id))throw Error('Founder session unavailable');return k;};
 const call=async(name,args={})=>{if(!['owner_load_policy_change_notice_control_v1','owner_save_policy_change_notice_control_v1'].includes(name))throw Error('Unsupported policy notification action');const k=await token(),q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required');const r=await q.setHeader('Authorization','Bearer '+k);if(r.error||await token()!==k)throw Error('Exact result unavailable');return validatePolicyNoticeControl(r.data,lane);};
 const d=root.ownerDocument,E=(t,v)=>{const x=d.createElement(t);if(v!==undefined)x.textContent=v;return x;};
 const title=E('h3','Public policy change notifications'),note=E('p','In-app only. Published changes may produce one notice per canonical revision, with added, updated or removed details. Draft saves and visibility previews never send. No email or push.');const status=E('p');status.setAttribute('role','status');const toggle=E('input');toggle.type='checkbox';const label=E('label','Enable after qualification');label.append(toggle);const reason=E('textarea');reason.placeholder='Audit reason (5–500 characters)';reason.maxLength=500;const save=E('button','Save notification setting');save.type='button';const reload=E('button','Refresh notification setting');reload.type='button';
 root.replaceChildren(title,note,status,label,reason,save,reload);let snap=null,busy=false;
 function lock(){toggle.disabled=busy||!snap||(!snap.qualified&&!snap.enabled);reason.disabled=busy||!snap;save.disabled=busy||!snap||toggle.checked===snap.enabled||(!snap.qualified&&toggle.checked);reload.disabled=busy;}
 function show(r){snap=r;toggle.checked=r.enabled;reason.value='';status.textContent='Verified '+lane+' · '+(r.enabled?'ON':'OFF')+' · revision '+r.revision+(r.qualified?' · qualified':' · activation not qualified');}
 async function read(){if(!live()||busy)return;busy=true;snap=null;lock();try{const r=await call('owner_load_policy_change_notice_control_v1');if(live())show(r);}catch{if(live())status.textContent='Notification setting unavailable; no write or notification sent.';}finally{if(live()){busy=false;lock();}}}
 toggle.onchange=lock;reload.onclick=()=>void read();
 save.onclick=async()=>{if(!live()||busy||!snap)return;let args;try{args=preparePolicyNoticeControlSave(snap,lane,toggle.checked,reason.value);}catch(e){status.textContent=e.message;return;}if(!confirmAction('Save future in-app policy notification setting? This does not publish a policy or send a notice now.'))return;if(!live())return;busy=true;lock();try{const before=await call('owner_load_policy_change_notice_control_v1');if(before.revision!==snap.revision||before.enabled!==snap.enabled||before.qualified!==snap.qualified)throw Error('Concurrent change');const r=await call('owner_save_policy_change_notice_control_v1',args),after=await call('owner_load_policy_change_notice_control_v1');if(r.revision!==(BigInt(before.revision)+1n).toString()||r.enabled!==args.p_enabled||r.qualified!==before.qualified||JSON.stringify(fields.map(k=>r[k]))!==JSON.stringify(fields.map(k=>after[k])))throw Error('Readback mismatch');if(live())show(after);}catch{if(live()){snap=null;status.textContent='Outcome unverified. Refresh before retrying.';}}finally{if(live()){busy=false;lock();}}};
 lock();await read();return live();
}
