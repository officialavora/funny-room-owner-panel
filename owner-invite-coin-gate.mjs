const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',PROD='https://zspcgyhchaqpiyujyxqp.supabase.co';
const laneFor=origin=>origin===STAGE?'staging':origin===PROD?'production':null;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const amount=x=>typeof x==='string'&&/^[1-9][0-9]{0,9}$/.test(x)&&BigInt(x)<=1000000000n;
const rev=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<9223372036854775807n;
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
export function validateInviteCoinOwnerRead(r,{actor,lane}){
 if(!uuid(actor)||r?.actor_id!==actor||r.environment!==lane||!amount(r.coins_per_verified_invite)||!rev(r.revision))throw Error('Invite Coin policy unverified');
 if(lane==='staging'){
  if(!keys(r,['actor_id','environment','revision','enabled','qualified','cutover_at','coins_per_verified_invite','campaign_match','attributions','receipts'])||typeof r.enabled!=='boolean'||typeof r.qualified!=='boolean'||(r.campaign_match!==null&&typeof r.campaign_match!=='boolean')||r.enabled&&(!r.qualified||!r.campaign_match||!Number.isFinite(Date.parse(r.cutover_at)))||r.cutover_at!==null&&!Number.isFinite(Date.parse(r.cutover_at))||!['attributions','receipts'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)||r.receipts>r.attributions)throw Error('Stage invite gate unverified');
 }else if(lane==='production'){
  if(!keys(r,['actor_id','environment','enabled','qualified','coins_per_verified_invite','source','revision','activation_available'])||r.enabled!==false||r.qualified!==false||r.activation_available!==false||!['approved_specification','held_campaign_draft'].includes(r.source))throw Error('Production Invite held state unverified');
 }else throw Error('Wrong lane');
 return {...r};
}
export function inviteCoinOwnerArgs(before,{enabled,cutover,reason,now=Date.now()}){
 if(before?.environment!=='staging'||!rev(before.revision)||typeof enabled!=='boolean'||before.enabled===enabled||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250)throw Error('Exact Stage gate and audit reason required');
 if(enabled&&(!before.qualified||typeof cutover!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(cutover)||!Number.isFinite(Date.parse(cutover))||Date.parse(cutover)<=now))throw Error('Qualified Stage and explicit future date required');
 return {p_expected_revision:before.revision,p_enabled:enabled,p_cutover_at:enabled?cutover:null,p_reason:reason.trim()};
}
const equal=(a,b)=>JSON.stringify(Object.keys(a).sort().map(k=>[k,a[k]]))===JSON.stringify(Object.keys(b).sort().map(k=>[k,b[k]]));
export async function saveInviteCoinGate({before,args,read,call,isCurrent}){
 if(!isCurrent()||!equal(await read(),before)||!isCurrent())throw Error('Invite gate changed. Reload.');
 const result=await call('owner_set_invite_coin_stage_v1',args);
 if(!isCurrent())throw Error('Gate result unconfirmed.');
 const after=await read();
 if(!isCurrent()||!equal(result,after)||after.revision!==(BigInt(before.revision)+1n).toString()||after.enabled!==args.p_enabled)throw Error('Gate readback unverified.');
 return after;
}
export async function mountInviteCoinOwnerGate({root,client,actor,origin,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true}){
 const lane=laneFor(origin),valid=()=>Boolean(root?.isConnected&&isCurrent());
 if(!lane||client?.supabaseUrl?.replace(/\/$/,'')!==origin||!uuid(actor)||!valid()||root.querySelector('[data-invite-coin-owner-gate]'))return false;
 const d=root.ownerDocument,E=(t,v)=>{const x=d.createElement(t);if(v!==undefined)x.textContent=v;return x;},card=E('section');card.dataset.inviteCoinOwnerGate='';card.className='card section';root.append(card);
 const live=()=>valid()&&card.isConnected;
 const status=E('p');status.setAttribute('role','status');const details=E('div');let before=null,busy=false,sid=null;
 const bounded=p=>{let t;return Promise.race([Promise.resolve(p),new Promise((_,rej)=>{t=setTimeout(()=>rej(Error('Outcome not confirmed')),12000);})]).finally(()=>clearTimeout(t));};
 async function token(){
  if(!live())throw Error('Page changed');const r=await bounded(client.auth.getSession()),s=r?.data?.session,k=s?.access_token;
  if(r.error||s?.user?.id!==actor||typeof k!=='string'||k.split('.').length!==3||!live())throw Error('Founder session required');
  const part=k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'),j=JSON.parse(atob(part.padEnd(Math.ceil(part.length/4)*4,'=')));
  if(j.sub!==actor||j.iss!==origin+'/auth/v1'||j.role!=='authenticated'||j.is_anonymous!==false||!uuid(j.session_id)||!Number.isSafeInteger(j.exp)||j.exp*1000<=Date.now()||sid!==null&&sid!==j.session_id)throw Error('Exact Founder session required');sid=j.session_id;return k;
 }
 async function call(name,args={}){
  const readName=lane==='staging'?'owner_read_invite_coin_stage_v1':'owner_read_invite_coin_held_prod_v1';
  if(name===readName&&!keys(args,[])||name!==readName&&!(lane==='staging'&&name==='owner_set_invite_coin_stage_v1'&&keys(args,['p_expected_revision','p_enabled','p_cutover_at','p_reason'])))throw Error('Unsupported invite gate action');
  const k=await token();if(!live())throw Error('Page changed');const q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required');const r=await bounded(q.setHeader('Authorization','Bearer '+k));if(r.error||await token()!==k||!live())throw Error('Exact result unverified');return validateInviteCoinOwnerRead(r.data,{actor,lane});
 }
 const read=()=>call(lane==='staging'?'owner_read_invite_coin_stage_v1':'owner_read_invite_coin_held_prod_v1',{});
 const reload=E('button','Reload Invite Coin reward');reload.type='button';reload.onclick=()=>void refresh();
 function paint(){details.replaceChildren();if(!before)return;details.append(E('p',Number(before.coins_per_verified_invite).toLocaleString('en-US')+' Coins per verified direct invite; one shared Banner / Task claim.'),E('p',lane==='production'?'Production held · no settlement or activation available.':(before.enabled?'Stage scheduled/ON':'Stage OFF')+' · '+(before.qualified?'Qualified':'Qualification pending')+' · '+before.attributions+' eligible attribution records / '+before.receipts+' verified receipts.'));
  if(lane!=='staging'||!before.qualified&&!before.enabled)return;
  const reason=E('input');reason.placeholder='Audit reason';const date=E('input');date.placeholder='Future ISO date/time with offset';const action=E('button',before.enabled?'Hold OFF':'Schedule qualified Stage only');action.type='button';if(!before.enabled)details.append(date);details.append(reason,action);
  action.onclick=async()=>{if(!live()||busy||!before)return;const b=before;let args;try{args=inviteCoinOwnerArgs(b,{enabled:!b.enabled,cutover:date.value.trim(),reason:reason.value});}catch(e){status.textContent=e.message;return;}if(!confirmAction(args.p_enabled?'Schedule the already-qualified Stage invite program only? This is not Production admission.':'Hold Stage Invite Coin rewards OFF? Existing receipts remain.'))return;busy=true;action.disabled=reload.disabled=true;try{before=await saveInviteCoinGate({before:b,args,read,call,isCurrent:live});if(live()){paint();status.textContent='Exact gate readback verified.';}}catch{if(live()){before=null;paint();status.textContent='Gate outcome unverified. Reload.';}}finally{if(live()){busy=false;reload.disabled=false;}}};
 }
 async function refresh(){if(!live()||busy)return;busy=true;before=null;details.replaceChildren();reload.disabled=true;status.textContent='Checking the actual Invite Coin control…';try{const r=await read();if(live()){before=r;paint();status.textContent='Verified server state.';}}catch{if(live())status.textContent='Invite Coin control unavailable. No activation or payout claim.';}finally{if(live()){busy=false;reload.disabled=false;}}}
 card.append(E('h3','Invite Coin Reward'),status,reload,details);await refresh();return live();
}
