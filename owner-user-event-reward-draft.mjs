// Stage Founder-only proposal for an existing submitted user Festival.
// No new event, review decision, publication, payout, wallet or activation.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',MAX=9223372036854775807n;
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const whole=(x,positive=false)=>typeof x==='string'&&(positive?/^[1-9][0-9]{0,18}$/:/^(0|[1-9][0-9]{0,18})$/).test(x)&&BigInt(x)<=MAX;
const funding=['unconfigured','company_budget_proposal','creator_budget_proposal'],delivery=['unconfigured','automatic_after_end_proposal'];
export function validateEventRewardProposal(p){
 if(!keys(p,['funding_candidate','delivery_candidate','rank_tiers'])||!funding.includes(p.funding_candidate)||!delivery.includes(p.delivery_candidate)||!Array.isArray(p.rank_tiers)||p.rank_tiers.length>10)return null;
 let last=0;for(const r of p.rank_tiers){if(!keys(r,['rank','minimum_score_coins','reward_coins','props'])||!Number.isInteger(r.rank)||r.rank<=last||r.rank>10||!whole(r.minimum_score_coins,true)||!whole(r.reward_coins)||!Array.isArray(r.props)||r.props.length>8)return null;last=r.rank;const seen=new Set();
  for(const prop of r.props){if(!keys(prop,['code','duration_days'])||typeof prop.code!=='string'||prop.code.length<1||prop.code.length>128||prop.code.trim()!==prop.code||seen.has(prop.code)||!(prop.duration_days===null||Number.isInteger(prop.duration_days)&&prop.duration_days>=1&&prop.duration_days<=3650))return null;seen.add(prop.code);}
 }return p;
}
export function verifyEventRewardDraft(v,{event,requestId=null}){
 const k=['schema','environment','event_id','event_status','revision','proposal','editable','payout_authorized','reward_state'];if(requestId)k.push('request_id');
 if(!uuid(event)||!keys(v,k)||v.schema!==1||v.environment!=='staging'||v.event_id!==event||!['submitted','published','cancelled','rejected'].includes(v.event_status)||!whole(v.revision)||typeof v.editable!=='boolean'||v.editable&&v.event_status!=='submitted'||v.payout_authorized!==false||v.reward_state!=='draft_only'||!validateEventRewardProposal(v.proposal)||requestId&&v.request_id!==requestId)return null;
 return v;
}
const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const eq=(a,b)=>a?.event_id===b?.event_id&&a?.event_status===b?.event_status&&a?.revision===b?.revision&&a?.editable===b?.editable&&canonical(a?.proposal)===canonical(b?.proposal);
function sid(s,actor){try{const c=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return s.user?.id===actor&&c.sub===actor&&c.iss===STAGE+'/auth/v1'&&c.role==='authenticated'&&c.is_anonymous===false&&uuid(c.session_id)&&Number.isSafeInteger(c.exp)&&c.exp*1000>Date.now()?c.session_id:null;}catch{return null;}}
export function createEventRewardDraftRpc({client,actor,origin,event,isCurrent}){
 if(origin!==STAGE||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||!uuid(actor)||!uuid(event)||typeof isCurrent!=='function')throw Error('Exact Stage Founder context required');
 return async(name,args)=>{
  const isRead=name==='owner_load_user_event_reward_draft_v1'&&keys(args,['p_event'])&&args.p_event===event;
  const isSave=name==='owner_save_user_event_reward_draft_v1'&&keys(args,['p_event','p_expected_revision','p_request_id','p_proposal','p_reason'])&&args.p_event===event&&whole(args.p_expected_revision)&&BigInt(args.p_expected_revision)<MAX&&uuid(args.p_request_id)&&validateEventRewardProposal(args.p_proposal)&&typeof args.p_reason==='string'&&args.p_reason.trim()===args.p_reason&&args.p_reason.length>=4&&args.p_reason.length<=300;
  if(!isCurrent()||(!isRead&&!isSave))throw Error('Stage event draft scope only');
  let expired=false,t;const abort=new AbortController();try{return await Promise.race([(async()=>{
   const b=await client.auth.getSession(),s=b.data?.session,k=sid(s,actor);if(b.error||!k||expired||!isCurrent())throw Error('Stage session changed');
   let q=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof q.abortSignal==='function')q=q.abortSignal(abort.signal);
   const r=await q,a=await client.auth.getSession();if(r.error||a.error||sid(a.data?.session,actor)!==k||expired||!isCurrent())throw Error('Draft result unverified; reload before retrying');const v=verifyEventRewardDraft(r.data,{event,requestId:isSave?args.p_request_id:null});if(!v)throw Error('Draft result unverified; reload before retrying');return v;
  })(),new Promise((_,reject)=>{t=setTimeout(()=>{expired=true;abort.abort();reject(Error('Draft request timed out; reload before retrying'));},15000);})]);}finally{clearTimeout(t);}
 };
}
export async function saveVerifiedEventRewardDraft({before,proposal,reason,id,call,isCurrent,confirmAction}){
 if(!isCurrent()||before?.editable!==true||before.event_status!=='submitted'||!validateEventRewardProposal(proposal)||!uuid(id)||typeof reason!=='string'||reason.trim().length<4||reason.trim().length>300||canonical(before.proposal)===canonical(proposal))throw Error('Enter a changed submitted draft and audit reason');
 const args={p_event:before.event_id,p_expected_revision:before.revision,p_request_id:id,p_proposal:proposal,p_reason:reason.trim()};
 const fresh=await call('owner_load_user_event_reward_draft_v1',{p_event:before.event_id});if(!isCurrent()||!eq(fresh,before))throw Error('Submitted event changed; reload');
 if(confirmAction('Save only this submitted Event reward draft? No approval, publication, payout or activation.')!==true)return null;
 if(!isCurrent())throw Error('Page changed');const result=await call('owner_save_user_event_reward_draft_v1',args);
 if(!isCurrent()||result.request_id!==id||result.revision!==(BigInt(before.revision)+1n).toString()||result.editable!==true||canonical(result.proposal)!==canonical(proposal))throw Error('Draft outcome unverified; reload');
 const after=await call('owner_load_user_event_reward_draft_v1',{p_event:before.event_id});if(!isCurrent()||!eq(result,after))throw Error('Draft outcome unverified; reload');return after;
}
export function mountSubmittedEventRewardDraft({root,client,actor,origin,event,isCurrent,canAct=()=>true,lock=()=>{},confirmAction=q=>globalThis.confirm?.(q)===true,requestId=()=>globalThis.crypto.randomUUID()}){
 if(origin!==STAGE||!root?.isConnected||!isCurrent()||!uuid(event)||root.querySelector('[data-user-event-reward-draft]'))return false;
 const d=root.ownerDocument,E=(t,s='')=>{const n=d.createElement(t);n.textContent=s;return n;},card=E('section'),status=E('p'),form=E('fieldset'),tiers=E('div'),reload=E('button','Reload reward draft'),save=E('button','Save reward draft only');
 card.dataset.userEventRewardDraft='';card.className='section card';status.setAttribute('role','status');reload.type=save.type='button';form.disabled=true;
 const select=(label,items)=>{const l=E('label',label),s=E('select');for(const [v,t] of items){const o=E('option',t);o.value=v;s.append(o);}l.append(s);form.append(l);return s;};
 const fund=select('Funding proposal',[['unconfigured','Not configured'],['company_budget_proposal','Company budget (proposal)'],['creator_budget_proposal','Creator budget (proposal)']]);
 const deliver=select('Delivery proposal',[['unconfigured','Not configured'],['automatic_after_end_proposal','Automatic after end (proposal)']]);
 const add=E('button','Add rank tier'),reason=E('textarea');add.type='button';reason.placeholder='Required audit reason (4–300 characters)';reason.maxLength=300;
 form.append(tiers,add,reason,save);card.append(E('h3','Submitted Event reward draft · Stage'),E('p','No default reward. Enter exact rank, Coins and optional active catalogue prop codes. This draft never approves the event, activates rewards or pays anyone.'),reload,status,form);root.append(card);
 const live=()=>card.isConnected&&isCurrent(),call=createEventRewardDraftRpc({client,actor,origin,event,isCurrent:live});let before=null,busy=false,rows=[];
 const input=(parent,label,value='',mode='numeric')=>{const l=E('label',label),i=E('input');i.inputMode=mode;i.value=String(value??'');l.append(i);parent.append(l);return i;};
 function addRow(row=null){
  if(rows.length>=10)return;const box=E('div'),rank=input(box,'Rank (1–10)',row?.rank??''),minimum=input(box,'Minimum score Coins',row?.minimum_score_coins??''),reward=input(box,'Reward Coins',row?.reward_coins??''),props=E('div'),propRows=[];
  const addProp=p=>{if(propRows.length>=8)return;const b=E('div'),code=input(b,'Active prop code',p?.code??'','text'),duration=input(b,'Duration days (blank = no duration)',p?.duration_days??''),remove=E('button','Remove prop');remove.type='button';const record={code,duration};remove.onclick=()=>{if(busy)return;propRows.splice(propRows.indexOf(record),1);b.remove();};b.append(remove);props.append(b);propRows.push(record);};
  for(const prop of row?.props??[])addProp(prop);const ap=E('button','Add prop'),remove=E('button','Remove rank');ap.type=remove.type='button';ap.onclick=()=>{if(!busy)addProp(null);};const ref={rank,minimum,reward,propRows};remove.onclick=()=>{if(busy)return;rows.splice(rows.indexOf(ref),1);box.remove();};box.append(props,ap,remove);tiers.append(box);rows.push(ref);
 }
 add.onclick=()=>{if(!busy)addRow();};
 const show=v=>{before=v;fund.value=v.proposal.funding_candidate;deliver.value=v.proposal.delivery_candidate;rows=[];tiers.replaceChildren();for(const row of v.proposal.rank_tiers)addRow(row);reason.value='';status.textContent='Draft revision '+v.revision+' · '+(v.editable?'Submitted and editable':'Reviewed or unavailable — read only')+' · no payout or activation.';form.disabled=!v.editable;};
 const setBusy=v=>{busy=v;reload.disabled=v;form.disabled=v||before?.editable!==true;};
 const load=async()=>{if(!live()||busy||!canAct())return;before=null;setBusy(true);try{let x=await call('owner_load_user_event_reward_draft_v1',{p_event:event});if(live())show(x);}catch{if(live())status.textContent='Draft unavailable. No change sent.';}finally{if(live())setBusy(false);}};
 const collect=()=>({funding_candidate:fund.value,delivery_candidate:deliver.value,rank_tiers:rows.map(r=>({rank:/^([1-9]|10)$/.test(r.rank.value)?Number(r.rank.value):0,minimum_score_coins:r.minimum.value.trim(),reward_coins:r.reward.value.trim(),props:r.propRows.map(p=>({code:p.code.value.trim(),duration_days:p.duration.value.trim()===''?null:/^[1-9][0-9]{0,3}$/.test(p.duration.value.trim())?Number(p.duration.value):0}))})).sort((a,b)=>a.rank-b.rank)});
 save.onclick=async()=>{if(!live()||busy||!canAct()||before?.editable!==true)return;const prior=before,proposal=collect(),why=reason.value.trim();if(!validateEventRewardProposal(proposal)||why.length<4||why.length>300){status.textContent='Enter exact valid rank, targets, reward, prop codes and audit reason.';return;}setBusy(true);lock(true);try{let result=await saveVerifiedEventRewardDraft({before:prior,proposal,reason:why,id:requestId(),call,isCurrent:live,confirmAction});if(live()&&result)show(result);}catch{if(live()){before=null;status.textContent='Draft outcome unverified. Reload before retrying.';}}finally{lock(false);if(live())setBusy(false);}};
 reload.onclick=load;void load();return true;
}
