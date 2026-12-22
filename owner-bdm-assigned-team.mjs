// Optional mount for the existing Founder Role Editor / hierarchy panel; no pay controls.
export function mountBdmAssignedTeamPanel(node,{rpc,environment,isFounder}){
 if(!node||typeof rpc!=='function'||!['staging','production'].includes(environment)||isFounder!==true)throw Error('Founder role editor required');
 const doc=node.ownerDocument;
 let generation=0,closed=false,busy=false,team=null,preview=null;
 const el=(name,text='')=>{const e=doc.createElement(name);e.textContent=text;return e;};
 const id=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
 const revision=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x)&&BigInt(x)<=9223372036854775807n;
 const token=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
 const when=x=>{if(typeof x!=='string'||!/^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$/.test(x))return null;const t=Date.parse(x+'+03:00');if(!Number.isFinite(t)||t<=Date.now()||new Date(t+10800000).toISOString().slice(0,16)!==x)return null;return new Date(t).toISOString();};
 const saudi=x=>Number.isFinite(Date.parse(x))?new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Riyadh'}).format(Date.parse(x))+' Saudi time':'—';
 const heading=el('h3','BDM Assigned Teams'), info=el('p','Whole Agency Owner team only. Scheduling a change never pays anyone or edits existing earnings.');
 const status=el('p');status.setAttribute('role','status');const planned=el('ol');planned.setAttribute('aria-label','Scheduled whole-team changes');
 const control=(label,type='text')=>{const l=el('label',label),i=el('input');i.type=type;l.append(i);node.append(l);return i;};
 const button=label=>{const b=el('button',label);b.type='button';return b;};
 node.append(heading,info);
 const agency=control('Agency Owner public ID'), bd=control('BD public ID'), bdm=control('BDM public ID');
 for(const i of [agency,bd,bdm]){i.inputMode='numeric';i.maxLength=19;}
 const label=el('label','Whole-team action'), action=el('select');
 for(const [v,k] of [['assign','Assign or transfer'],['unassign','End assignment']]){const opt=el('option',k);opt.value=v;action.append(opt);}
 label.append(action);node.append(label);
 const date=control('Future time (Saudi time)','datetime-local'),reason=control('Approval reason');reason.maxLength=500;
 const review=el('p'),read=button('Load team status'),previewButton=button('Preview whole-team change'),confirm=button('Confirm future assignment');
 node.append(read,status,planned,previewButton,review,confirm);
 const clear=()=>{preview=null;review.textContent='';};
 const form=()=>[agency.value.trim(),bd.value.trim(),bdm.value.trim(),action.value,date.value,reason.value.trim()].join('\u0000');
 function sync(){
  read.disabled=busy;previewButton.disabled=busy||!team||agency.value.trim()!==team.agency_owner_public_id;
  confirm.disabled=busy||!preview||preview.form!==form();bd.disabled=action.value==='unassign';bdm.disabled=bd.disabled;
 }
 function begin(){busy=true;sync();return ++generation;}
 function isCurrent(i){return !closed&&i===generation;}
 function finish(i){if(isCurrent(i)){busy=false;sync();}}
 async function ask(name,args){
  const r=await rpc(name,args);if(r?.error)throw Error(r.error.message||'Team editor could not verify that request.');
  return r&&Object.hasOwn(r,'data')?r.data:r;
 }
 function edit({target}){
  if(target===agency){team=null;planned.replaceChildren();status.textContent='';}
  clear();sync();
 }
 for(const i of [agency,bd,bdm,action,date,reason])i.oninput=edit;
 read.onclick=async()=>{
  const idNow=agency.value.trim();if(!id(idNow)){status.textContent='Enter the Agency Owner public ID.';return;}
  const run=begin();team=null;clear();planned.replaceChildren();status.textContent='Checking this whole team…';
  try{
   const x=await ask('owner_bdm_public_team_status_v1',{p_environment:environment,p_agency_owner_public_id:idNow});
   if(!isCurrent(run)||agency.value.trim()!==idNow)return;
   if(x?.environment!==environment||x.team_grain!=='entire_agency_owner_team'||x.agency_owner_public_id!==idNow||x.paid!==false||!revision(x.current_revision)||!Array.isArray(x.scheduled))throw Error('Team status could not be verified.');
   const a=x.current_bd_public_id,b=x.current_bdm_public_id;
   if((a!==null&&!id(a))||(b!==null&&!id(b)))throw Error('Team status could not be verified.');
   team=x;status.textContent=x.status==='verified_team_scope_only'?'Current BD '+a+' • BDM '+b:
     x.status==='source_drift_hold_requires_review'?'Existing approval held: role or Agency link changed.':'No verified current BDM assignment.';
   for(const y of x.scheduled){
    if(!revision(y.revision)||!['assign','unassign'].includes(y.action)||!Number.isFinite(Date.parse(y.effective_at))
      ||(y.action==='assign'&&(!id(y.bd_public_id)||!id(y.bdm_public_id)))){team=null;planned.replaceChildren();throw Error('Scheduled team status could not be verified.');}
    planned.append(el('li',(y.action==='unassign'?'End assignment':'BD '+y.bd_public_id+' → BDM '+y.bdm_public_id)+' • '+saudi(y.effective_at)));
   }
  }catch(e){if(isCurrent(run))status.textContent=e.message;}finally{finish(run);}
 };
 previewButton.onclick=async()=>{
  if(!team||busy)return;
  clear();
  const stamp=form(),ag=agency.value.trim(),act=action.value,b=bd.value.trim(),m=bdm.value.trim(),t=when(date.value),why=reason.value.trim();
  if(ag!==team.agency_owner_public_id||!t||why.length<8||!['assign','unassign'].includes(act)||(act==='assign'&&(!id(b)||!id(m)||b===m))){
   review.textContent='Check the three public IDs, future Saudi time and approval reason.';return;
  }
  const run=begin();review.textContent='Checking the whole-team scope…';
  try{
   const expected=team.current_revision;
   const x=await ask('owner_bdm_public_team_preview_v1',{p_environment:environment,p_agency_owner_public_id:ag,p_bd_public_id:act==='assign'?b:null,p_bdm_public_id:act==='assign'?m:null,
    p_action:act,p_effective_at:t,p_expected_revision:expected,p_reason:why});
   if(!isCurrent(run)||stamp!==form())return;
   if(x?.environment!==environment||x.status!=='preview_only'||x.paid!==false||x.team_grain!=='entire_agency_owner_team'
   ||x.agency_owner_public_id!==ag||x.action!==act||x.expected_revision!==expected||Date.parse(x.effective_at)!==Date.parse(t)
   ||x.bd_public_id!==(act==='assign'?b:null)||x.bdm_public_id!==(act==='assign'?m:null)||!token(x.preview_token)||!(Date.parse(x.expires_at)>Date.now()))throw Error('The assignment preview could not be verified.');
   preview={token:x.preview_token,expires:Date.parse(x.expires_at),form:stamp,effective:t};
   review.textContent=(act==='assign'?'Assign BD '+b+' → BDM '+m:'End BDM assignment')+' for whole Agency Owner team '+ag+' from '+saudi(t)+'. Earlier earnings stay unchanged.';
  }catch(e){if(isCurrent(run))review.textContent=e.message;}finally{finish(run);}
 };
 confirm.onclick=async()=>{
  if(!preview||busy||preview.form!==form())return;
  const saved=preview;if(saved.expires<=Date.now()){clear();review.textContent='Preview expired. Check the current team again.';sync();return;}
  const run=begin();
  try{
   const x=await ask('owner_bdm_public_team_confirm_v1',{p_environment:environment,p_preview_token:saved.token});
   if(!isCurrent(run))return;
   if(x?.paid!==false||!revision(x.revision)||!['future_team_confirmed','already_confirmed'].includes(x.status)||Date.parse(x.effective_at)!==Date.parse(saved.effective))throw Error('Confirmation could not be verified. Check team status before retrying.');
   clear();team=null;review.textContent='Future change saved for '+saudi(x.effective_at)+'. No payment issued.';status.textContent='Reload team status to see the saved schedule.';
  }catch(e){if(isCurrent(run))review.textContent=e.message;}finally{finish(run);}
 };
 sync();
 return ()=>{closed=true;++generation;node.replaceChildren();};
}
