// Separate ordinary organization applications; never the global role or invitation queue.
// All decisions require the server's exact hardened canonical review capability; no fallback.
const kinds=['agency','family'];
const managers=new Set(['owner','admin','manager']);
const ordinaryRoles=new Set(['host','member']);
const isUUID=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const text=(v,n=250)=>typeof v==='string'?v.slice(0,n):'';
const publicId=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0?String(v):typeof v==='string'&&/^[1-9][0-9]{0,17}$/.test(v)?v:null;
const origins=new Set(['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co']);
const keys=(x)=>Object.keys(x).sort().join(',');
export const guardedReviewContract=Object.freeze({write:'review_organization_application',contract:'organization-application-review-guard-v1'});
function readClaims(token){try{const part=String(token).split('.')[1];return JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')))}catch{return null}}
export function createOrganizationApplicationRequest({client,actor,origin,isCurrent}){
 if(!isUUID(actor)||!origins.has(origin)||typeof isCurrent!=='function')throw Error('Invalid reviewer session');
 const assertSession=async()=>{if(!isCurrent())throw Error('Reviewer view changed');const r=await client.auth.getSession(),s=r.data?.session,c=readClaims(s?.access_token);if(r.error||!isCurrent()||s?.user?.id!==actor||c?.iss!==origin+'/auth/v1'||c?.sub!==actor||c?.role!=='authenticated'||c?.is_anonymous!==false||!isUUID(c?.session_id))throw Error('Reviewer session changed');return {token:s.access_token,id:c.session_id};};
 return async(name,args={})=>{
  const shape=keys(args);
  if(['load_my_agency','load_my_family'].includes(name)){if(shape!=='')throw Error('Invalid request');}
  else if(name==='load_organization_applications'){if(shape!=='p_organization,p_status'||!isUUID(args.p_organization)||args.p_status!=='pending')throw Error('Invalid pending application request');}
  else if(name===guardedReviewContract.write){if(shape!=='p_application,p_approve,p_review_note,p_role'||!isUUID(args.p_application)||typeof args.p_approve!=='boolean'||!ordinaryRoles.has(args.p_role)||typeof args.p_review_note!=='string'||args.p_review_note.length>500)throw Error('Invalid review request');}
  else throw Error('Unsupported organization application request');
  const before=await assertSession();if(!isCurrent())throw Error('Reviewer view changed');
  const response=await client.rpc(name,args).setHeader('Authorization','Bearer '+before.token);
  const after=await assertSession();if(after.id!==before.id||!isCurrent())throw Error('Reviewer session changed');
  if(response.error)throw response.error;return response.data;
 };
}
export function managedOrganization(value,kind){
 if(!kinds.includes(kind)||!value||!isUUID(value.id)||!managers.has(value.my_role)||!Array.isArray(value.members))return null;
 return Object.freeze({kind,id:value.id,name:text(value.name,150)||kind,myRole:value.my_role,existing:new Set(value.members.map(x=>publicId(x?.public_id)).filter(Boolean))});
}
export function pendingApplications(value,scope){
 if(!Array.isArray(value))throw Error('Invalid pending application list');
 const ids=new Set();
 return value.map(row=>{
  const id=row?.id,pid=publicId(row?.public_id);
  if(!isUUID(id)||ids.has(id)||!pid||row?.status!=='pending'||!ordinaryRoles.has(row?.desired_role)||typeof row?.created_at!=='string'||!Number.isFinite(Date.parse(row.created_at)))throw Error('Invalid pending application row');
  ids.add(id);
  return Object.freeze({id,publicId:pid,name:text(row.display_name,120),role:row.desired_role,createdAt:row.created_at,note:text(row.note,1000),alreadyMember:scope.existing.has(pid),review_guard_contract:row.review_guard_contract,review_guard_ready:row.review_guard_ready,review_guard_actor_id:row.review_guard_actor_id,review_guard_organization_id:row.review_guard_organization_id,review_guard_environment:row.review_guard_environment});
 });
}
export const samePending=(a,b)=>!!a&&!!b&&a.id===b.id&&a.publicId===b.publicId&&a.role===b.role&&a.createdAt===b.createdAt;
export const guardQualified=(value,organization,actor,origin,kind)=>kind==='agency'&&value?.review_guard_contract===guardedReviewContract.contract&&value?.review_guard_organization_id===organization&&value?.review_guard_actor_id===actor&&value?.review_guard_environment===(origin==='https://supaxsiylqysvzutwjrw.supabase.co'?'staging':'production')&&origins.has(origin)&&value?.review_guard_ready===true;
export async function fetchManagedReview(request,kind){
 const scope=managedOrganization(await request(kind==='agency'?'load_my_agency':'load_my_family'),kind);
 if(!scope)return null;
 return {scope,rows:pendingApplications(await request('load_organization_applications',{p_organization:scope.id,p_status:'pending'}),scope)};
}
export async function submitExactReview({request,kind,scopeId,row,approve,note,actor,origin}){
 if(kind!=='agency'||typeof approve!=='boolean'||!row||!ordinaryRoles.has(row.role)||!isUUID(scopeId))throw Error('Invalid requested review');
 const current=await fetchManagedReview(request,kind);
 if(!current||current.scope.id!==scopeId)throw Error('Managed organization changed');
 const latest=current.rows.find(x=>samePending(row,x));
 if(!latest||approve&&latest.alreadyMember)throw Error('Application changed; reload pending list');
 if(!guardQualified(latest,scopeId,actor,origin,kind))throw Error('Guarded review unavailable');
 const result=await request(guardedReviewContract.write,{p_application:latest.id,p_approve:approve,p_role:latest.role,p_review_note:text(note,500)});
 // Successful server result is the fresh pending array; never pretend a failed/ambiguous write succeeded.
 const remaining=pendingApplications(result,current.scope);
 if(remaining.some(x=>x.id===latest.id))throw Error('Review not confirmed; reload pending list');
 return {confirmed:true};
}
export function mountOrganizationApplications({root,client,actor,origin,isCurrent,toast=()=>{}}){
 const doc=root.ownerDocument;
 const current=()=>root.isConnected&&isCurrent();
 const request=createOrganizationApplicationRequest({client,actor,origin,isCurrent:current});
 const make=(tag,value='')=>{const e=doc.createElement(tag);e.textContent=value;return e;};
 const head=make('h3','Agency & Family · Join applications');
 const desc=make('p','Review only your currently managed Agency. Family pending applications remain read-only here. Member/Host applications are separate from Role applications and invitations. No salary, payout or global role approval is performed here.');
 desc.className='muted';
 const reload=make('button','Refresh pending applications');reload.type='button';reload.className='btn';
 const status=make('p','Checking reviewer scope…');status.setAttribute('role','status');
 const body=make('div');
 root.replaceChildren(head,desc,reload,status,body);
 let epoch=0,busy=false,blocked=false;
 function button(label,action){const b=make('button',label);b.type='button';b.className='mini';b.onclick=action;return b;}
 function renderGroup(kind,data,turn){
  const panel=make('section');panel.className='section card';panel.append(make('h4',kind==='agency'?'Agency':'Family'));
  if(!data){panel.append(make('p','No currently managed organization available in this account.'));body.append(panel);return;}
  panel.append(make('p',data.scope.name+' · '+data.scope.myRole));
  if(data.rows.some(row=>!guardQualified(row,data.scope.id,actor,origin,kind)))panel.append(make('p','Unguarded rows are read-only. Verified review is required.'));
  if(!data.rows.length)panel.append(make('p','No pending ordinary join applications.'));
  for(const row of data.rows){
   const qualified=guardQualified(row,data.scope.id,actor,origin,kind);
   const card=make('div');card.className='section card';
   card.append(make('strong',(row.name||'Applicant')+' · ID '+row.publicId),make('p','Requested: '+row.role+' · '+row.createdAt));
   if(row.note)card.append(make('p',row.note));
   if(row.alreadyMember)card.append(make('p','Already a member. Approval is blocked.'));
   const actions=make('div');actions.className='actions';card.append(actions);
   const choose=approve=>{
    if(!current()||turn!==epoch||busy||blocked||!qualified||(approve&&row.alreadyMember))return;
    const message=make('p',(approve?'Approve':'Reject')+' exact pending application of ID '+row.publicId+' for '+row.role+' in '+data.scope.name+'?');
    const note=make('textarea');note.maxLength=500;note.placeholder='Optional review note';note.setAttribute('aria-label','Review note');
    const cancel=button('Cancel',()=>{if(current()&&turn===epoch)void refresh();});
    const confirm=button(approve?'Confirm approve':'Confirm reject',async()=>{
     if(!current()||turn!==epoch||busy)return;
     busy=true;blocked=true;reload.disabled=true;body.replaceChildren(make('p','Submitting one confirmed review…'));
     try{await submitExactReview({request,kind,scopeId:data.scope.id,row,approve,note:note.value,actor,origin});if(current()){toast('Application review confirmed');status.textContent='Review confirmed. Select Refresh pending applications for the current list.';}}
     catch{if(current())status.textContent='Review not confirmed. Refresh and inspect pending status before another action.';}
     finally{busy=false;if(current()){reload.disabled=false;blocked=true;body.replaceChildren();}}
    });
    actions.replaceChildren(message,note,cancel,confirm);
   };
   const approve=button('Approve requested '+row.role,()=>choose(true));approve.disabled=!qualified||row.alreadyMember;
   const reject=button('Reject',()=>choose(false));reject.disabled=!qualified;
   actions.append(approve,reject);panel.append(card);
  }
  body.append(panel);
 }
 async function refresh(){
  if(!current()||busy)return;busy=true;blocked=false;const turn=++epoch;reload.disabled=true;body.replaceChildren();status.textContent='Checking current managed organizations…';
  try{
   const results=await Promise.allSettled(kinds.map(kind=>fetchManagedReview(request,kind)));
   if(!current()||turn!==epoch)return;
   status.textContent=results.some(r=>r.status==='fulfilled'&&r.value?.rows.some(row=>guardQualified(row,r.value.scope.id,actor,origin,r.value.scope.kind)))?'Current pending list. Each decision requires its own verified scope and explicit confirmation.':'Read-only pending list. Guarded review is unavailable; no decision can be sent.';
   results.forEach((result,i)=>{if(result.status==='fulfilled')renderGroup(kinds[i],result.value,turn);else{const p=make('p',kinds[i]+': scoped applications unavailable.');body.append(p);}});
  }finally{if(turn===epoch){busy=false;if(current())reload.disabled=false;}}
 }
 reload.onclick=()=>void refresh();void refresh();return {refresh};
}
