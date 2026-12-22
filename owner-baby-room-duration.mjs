import {createBabyProviderAdapter,mountBabyProviders} from './owner-baby-provider-routing.mjs?v=90d383416663';
const ORIGINS={'https://supaxsiylqysvzutwjrw.supabase.co':'staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'production'};
const READ='owner_read_baby_room_window_v1',SET='owner_set_baby_room_window_v1',ALLOWED=[1,2,5,10];
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);
const policy=(x,lane,actor)=>x?.schemaVersion===1&&x.lane===lane&&x.actorId===actor&&typeof x.revision==='string'&&/^\d{1,19}$/.test(x.revision)&&
 ALLOWED.includes(x.roomWindowMinutes)&&JSON.stringify(x.allowedMinutes)===JSON.stringify(ALLOWED)&&x.appliesTo==='new_explicit_room_conversation'&&
 x.activeWindowPreserved===true&&x.legacyUtcDailyWindowUnchanged===true&&x.ownerRoomWindowExempt===true&&
 x.globalDailyRequestCap===96&&x.nonOwnerDailyRequestCap===12&&x.minimumSecondsBetweenRequests===8&&
 Number.isSafeInteger(x.todayUtcAdmittedRequests)&&x.todayUtcAdmittedRequests>=0&&
 typeof x.roomConfigured==='boolean'&&typeof x.lobbyFlagEnabled==='boolean'&&x.providerPlanVerified===false&&x.providerSpendVerified===false&&x.billingChanged===false;
export async function attachBabyRoomWindowPolicy({root,client,origin,actor,isCurrent,
 confirmSave=message=>globalThis.confirm?.(message)===true}){
 const lane=ORIGINS[origin],live=()=>root?.isConnected&&isCurrent();
 if(!lane||!uuid(actor)||typeof isCurrent!=='function'||!live()||client?.supabaseUrl?.replace(/\/$/,'')!==origin)return false;
 const session=async()=>{
  if(!live())return null;const {data,error}=await client.auth.getSession(),s=data?.session,t=s?.access_token;
  if(error||!live()||s?.user?.id!==actor||typeof t!=='string'||t.split('.').length!==3)return null;
  try{const claims=JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
   return claims.iss===origin+'/auth/v1'&&claims.sub===actor&&claims.role==='authenticated'&&claims.is_anonymous!==true?t:null;
  }catch{return null;}
 };
 const call=async(name,args={})=>{
  const token=await session();if(!token)throw Error('Founder session changed.');
  const q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required.');
  const {data,error}=await q.setHeader('Authorization','Bearer '+token);
  if(error||await session()!==token||!policy(data,lane,actor))throw Error('BABY room setting could not be verified.');return data;
 };
 let x;try{x=await call(READ);}catch{return false;}
 if(!live()||root.querySelector('[data-baby-room-duration]'))return false;
 const d=root.ownerDocument,el=(tag,text)=>{const n=d.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const card=el('section');card.className='card';card.setAttribute('data-baby-room-duration','');
 const title=el('h3','BABY room conversation duration'),detail=el('p'),budget=el('p'),status=el('p');
 status.setAttribute('role','status');
 const label=el('label','Allowed time per new conversation'),select=el('select');
 for(const m of ALLOWED){const o=el('option',m+' minute'+(m===1?'':'s'));o.value=String(m);select.append(o);}
 label.append(select);
 const why=el('label','Audit reason'),reason=el('input');reason.type='text';reason.maxLength=250;why.append(reason);
 const save=el('button','Save duration for future conversations');save.type='button';
 const refresh=el('button','Refresh BABY status');refresh.type='button';
 const paint=val=>{x=val;select.value=String(x.roomWindowMinutes);
  detail.textContent=(x.roomConfigured?'Existing BABY room configured. ':'BABY room not verified. ')+(x.lobbyFlagEnabled?'Lobby feature flag is on. ':'Lobby feature flag is off. ')+
   'Current conversations keep their original time. The room owner is exempt from the timer, not the shared request cap. The old app path is unchanged.';
  budget.textContent='UTC-day app admissions: '+x.todayUtcAdmittedRequests+' / 96 shared; up to 12 per non-owner, 8 seconds between requests. These are not provider charges. Any verified provider meter is shown separately below; it is not a spending statement. Duration cannot activate paid service or renew a plan.';
 };
 let busy=false;
 const act=async task=>{
  if(busy||!live())return;busy=true;save.disabled=refresh.disabled=select.disabled=reason.disabled=true;
  try{await task();}catch{if(live())status.textContent='Result unverified. Refresh from the same Founder session before trying again.';}
  finally{busy=false;if(live())save.disabled=refresh.disabled=select.disabled=reason.disabled=false;}
 };
 refresh.onclick=()=>act(async()=>{const y=await call(READ);if(live()){paint(y);status.textContent='Current BABY settings verified.';}});
 save.onclick=()=>{
  const expected=x.revision,min=Number(select.value),note=reason.value.trim();
  if(!ALLOWED.includes(min)||note.length<8||note.length>250||/[\x00-\x1f\x7f]/.test(note)){status.textContent='Choose 1, 2, 5 or 10 minutes and enter an 8–250 character audit reason.';return;}
  if(min===x.roomWindowMinutes){status.textContent='The duration is unchanged.';return;}
  if(!confirmSave('Use '+min+' minutes for new BABY conversations only? No billing or provider settings change.'))return;
  return act(async()=>{
   const latest=await call(READ);if(latest.revision!==expected){paint(latest);status.textContent='Setting changed; please review again.';return;}
   const revised=await call(SET,{p_expected_revision:expected,p_minutes:min,p_reason:note});
   const current=await call(READ);
   if(current.revision!==revised.revision||current.roomWindowMinutes!==min||BigInt(current.revision)!==BigInt(expected)+1n)throw Error('Readback mismatch.');
   if(live()){paint(current);reason.value='';status.textContent='Verified: new BABY conversations use '+min+' minutes. No billing changed.';}
  });
 };
 card.append(title,detail,budget,label,why,save,refresh,status);paint(x);root.append(card);
 const providerRpc=async(name,args)=>{
  const token=await session();if(!token)throw Error('Founder session changed.');
  const q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required.');
  const abort=new AbortController();let timer,expired=false;
  try{return await Promise.race([(async()=>{
   let request=q.setHeader('Authorization','Bearer '+token);
   if(typeof request.abortSignal==='function')request=request.abortSignal(abort.signal);
   const {data,error}=await request;
   if(error||expired||await session()!==token)throw Error('Provider status unverified.');return data;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Provider outcome unverified; refresh before retry.'));},15000);})]);}
  finally{clearTimeout(timer);abort.abort();}
 };
 const providers=el('div');card.append(providers);
 mountBabyProviders({root:providers,adapter:createBabyProviderAdapter({rpc:providerRpc,lane,actor}),isCurrent:live,confirmSave});
 return true;
}
