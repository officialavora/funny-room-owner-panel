const origins=Object.freeze({'https://supaxsiylqysvzutwjrw.supabase.co':['staging','supaxsiylqysvzutwjrw'],'https://zspcgyhchaqpiyujyxqp.supabase.co':['production','zspcgyhchaqpiyujyxqp']});
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===k.split('|').sort().join('|');
const status=v=>v==='held_verified'||v==='unknown_do_not_release';
export function decodeReviewHolds(v,actor,origin){
 const target=Object.hasOwn(origins,origin)?origins[origin]:null;if(!target||!actor||!keys(v,'schema|actor_id|environment|project_ref|read_only|release_allowed|scopes')||v.schema!=='fr.reward_review_holds.v1'||v.actor_id!==actor||v.environment!==target[0]||v.project_ref!==target[1]||v.read_only!==true||v.release_allowed!==false||!Array.isArray(v.scopes)||v.scopes.length!==2)return null;
 const [f,s]=v.scopes;if(!keys(f,'scope|start|end|status')||f.scope!=='family_dec2026'||f.start!=='2026-11-30T21:00:00Z'||f.end!=='2026-12-31T21:00:00Z'||!status(f.status)||!keys(s,'scope|cutoff|status')||s.scope!=='svip_coin_order_pre2027'||s.cutoff!=='2026-12-31T21:00:00Z'||!status(s.status))return null;
 return Object.freeze({family:f.status,svip:s.status});
}
export async function mountRewardReviewHolds({root,client,actor,origin,isCurrent}){
 const current=()=>root?.isConnected&&isCurrent()===true;
 if(!current())return;
 const doc=root.ownerDocument,h=doc.createElement('h3'),p=doc.createElement('p'),b=doc.createElement('button');h.textContent='Old reward review holds';b.type='button';b.textContent='Refresh live hold status';p.setAttribute('role','status');root.replaceChildren(h,p,b);let busy=false;
 const refresh=async()=>{if(busy||!current())return;busy=true;b.disabled=true;p.textContent='Verifying server hold status…';try{const r=await client.rpc('owner_read_reward_review_holds_v1',{});if(!current())return;const v=!r.error&&decodeReviewHolds(r.data,actor,origin);p.textContent=v?'December Family: '+(v.family==='held_verified'?'Held and verified':'Unverified; do not release')+' · Old SVIP reward: '+(v.svip==='held_verified'?'Held and verified':'Unverified; do not release')+'. Membership and future rules unchanged. Release requires separate review.':'Live hold status unavailable; no change made.';}catch{if(current())p.textContent='Live hold status unavailable; no change made.';}finally{busy=false;if(current())b.disabled=false;}};
 b.addEventListener('click',()=>void refresh());await refresh();
}

// Phase 2 HELD: requests are review workflow only, not an unlock or payout.
export function decodeReviewRequests(v,actor,origin){
 const t=Object.hasOwn(origins,origin)?origins[origin]:null;
 if(!t||!keys(v,'schema|actor_id|environment|project_ref|release_allowed|rows|holds')||v.schema!=='fr.reward_review_requests.v1'||v.actor_id!==actor||v.environment!==t[0]||v.project_ref!==t[1]||v.release_allowed!==false||!Array.isArray(v.rows)||v.rows.length!==2)return null;
 const h=decodeReviewHolds({schema:'fr.reward_review_holds.v1',actor_id:actor,environment:t[0],project_ref:t[1],read_only:true,release_allowed:false,scopes:v.holds},actor,origin);if(!h)return null;
 const scopes=['family_dec2026','svip_coin_order_pre2027'];
 if(!v.rows.every((r,i)=>keys(r,'scope|review_requested|revision')&&r.scope===scopes[i]&&typeof r.review_requested==='boolean'&&typeof r.revision==='string'&&/^[1-9][0-9]{0,18}$/.test(r.revision)&&BigInt(r.revision)<=9223372036854775807n))return null;
 return {holds:h,rows:v.rows.map(r=>Object.freeze({...r}))};
}
export function validReviewSave(v,actor,origin,old,desired){
 const t=Object.hasOwn(origins,origin)?origins[origin]:null;if(!t||!old)return false;
 return keys(v,'schema|actor_id|environment|project_ref|scope|review_requested|revision|release_allowed')&&v.schema==='fr.reward_review_request.v1'&&v.actor_id===actor&&v.environment===t[0]&&v.project_ref===t[1]&&v.scope===old.scope&&v.review_requested===desired&&v.revision===(BigInt(old.revision)+(old.review_requested===desired?0n:1n)).toString()&&v.release_allowed===false;
}
export async function mountRewardReviewRequests({root,client,actor,origin,isCurrent}){
 const current=()=>root?.isConnected&&isCurrent()===true;if(!current())return;
 const doc=root.ownerDocument;const area=doc.createElement('section');const msg=doc.createElement('p');msg.setAttribute('role','status');root.append(area,msg);
 let busy=false,state=null;
 const render=()=>{if(!current())return;area.replaceChildren();if(!state)return;for(const row of state.rows){
 const block=doc.createElement('div'),label=doc.createElement('p'),reason=doc.createElement('input'),button=doc.createElement('button');const verified=state.holds[row.scope==='family_dec2026'?'family':'svip']==='held_verified';label.textContent=(row.scope==='family_dec2026'?'December Family':'Old SVIP reward')+': '+(row.review_requested?'Review requested':'Review not requested')+'. Hold remains active.';reason.type='text';reason.maxLength=500;reason.placeholder='Audit reason';button.type='button';button.textContent=row.review_requested?'Withdraw review request':'Request independent review';button.disabled=busy||!verified;button.addEventListener('click',async()=>{if(busy||!current()||!verified)return;const why=reason.value.trim();if(why.length<5||why.length>500){msg.textContent='Enter an audit reason (5–500 characters).';return;}busy=true;render();try{const r=await client.rpc('owner_set_reward_review_request_v1',{p_scope:row.scope,p_review_requested:!row.review_requested,p_expected_revision:row.revision,p_reason:why});if(!current())return;if(r.error||!validReviewSave(r.data,actor,origin,row,!row.review_requested)){state=null;msg.textContent='Review request unverified. Reload; hold not changed.';}else{msg.textContent='Review request saved. Hold remains active; no reward released.';await read();}}catch{if(current()){state=null;msg.textContent='Result uncertain. Reload; no automatic retry.';}}finally{busy=false;render();}});block.append(label,reason,button);area.append(block);}};
 const read=async()=>{if(!current())return;const r=await client.rpc('owner_read_reward_review_requests_v1',{});if(!current())return;state=!r.error&&decodeReviewRequests(r.data,actor,origin);if(!state)msg.textContent='Review requests unavailable. No hold changed.';render();};
 try{await read();}catch{if(current())msg.textContent='Review requests unavailable. No hold changed.';}
}
