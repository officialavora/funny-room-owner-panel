// Held Stage Founder preview. No save/activation, no payout, no date default.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
const revision=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x);
function date(x){if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))return null;const d=new Date(x+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===x?x:null}
const time=x=>typeof x==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x);
export function previewTwoCompanyWindows(month,windows){
 if(typeof month!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!Array.isArray(windows)||windows.length!==2)return null;
 const result=[];for(const w of windows){
  if(!w||!date(w.from)||!date(w.through)||!w.from.startsWith(month+'-')||!w.through.startsWith(month+'-')||w.from>w.through||typeof w.allDay!=='boolean')return null;
  if(w.allDay){if(w.opensAt!==''||w.closesAt!=='')return null;}
  else if(!time(w.opensAt)||!time(w.closesAt)||w.opensAt>=w.closesAt)return null;
  result.push({from:w.from,through:w.through,opensAt:w.allDay?null:w.opensAt,closesAt:w.allDay?null:w.closesAt});
 }
 if(result[0].through>=result[1].from)return null;
 return {zone:'Asia/Riyadh',month,windows:result,requestLimit:null,mode:'two_windows_preview',active:false,saved:false,changesPayoutGate:false};
}
export function normalizeCompanyWindowRead(x){
 if(x?.route!=='company_usd'||x.zone!=='Asia/Riyadh'||x.changes_payout_gate!==false||!revision(x.revision)||typeof x.open_for_requests!=='boolean')return null;
 if(!(x.monthly_max===null||Number.isSafeInteger(x.monthly_max)&&x.monthly_max>0))return null;
 const nullable=(v,fn)=>v===null||fn(v);
 const day=v=>Number.isSafeInteger(v)&&v>=1&&v<=31;
 const clock=v=>typeof v==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(v);
 if(!nullable(x.starts_on,date)||!nullable(x.ends_on,date)||!nullable(x.day_from,day)||!nullable(x.day_through,day)||!nullable(x.opens_at,clock)||!nullable(x.closes_at,clock))return null;
 for(const [a,b] of [[x.starts_on,x.ends_on],[x.day_from,x.day_through],[x.opens_at,x.closes_at]])if((a===null)!==(b===null)||a!==null&&a>b)return null;
 return {revision:x.revision,open:x.open_for_requests,startsOn:x.starts_on,endsOn:x.ends_on,dayFrom:x.day_from,dayThrough:x.day_through,opensAt:x.opens_at,closesAt:x.closes_at,monthlyMax:x.monthly_max};
}
function claims(s,actor,now){try{
 if(s?.user?.id!==actor||typeof s.access_token!=='string')return null;const raw=s.access_token.split('.');if(raw.length!==3)return null;
 const b=raw[1].replace(/-/g,'+').replace(/_/g,'/');const c=JSON.parse(atob(b+'='.repeat((4-b.length%4)%4)));
 if(c.sub!==actor||c.iss!==STAGE+'/auth/v1'||c.role!=='authenticated'||c.is_anonymous!==false||!uuid(c.session_id)||!Number.isSafeInteger(c.exp)||c.exp*1000<=now)return null;
 return c;
}catch{return null}}
export function createCompanyWindowRead({client,actorId,origin,environment,isCurrent,now=Date.now}){
 if(origin!==STAGE||environment!=='staging'||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||!uuid(actorId)||!client.auth?.getSession||typeof isCurrent!=='function')throw Error('Exact Stage Founder context required');
 return async()=>{
  let timer,expired=false;const abort=new AbortController();
  try{return await Promise.race([(async()=>{
   if(!isCurrent())throw Error('Panel changed');
   const before=await client.auth.getSession(),s=before.data?.session,c=claims(s,actorId,now());
   if(before.error||!c||!isCurrent()||expired)throw Error('Account changed');
   let q=client.rpc('owner_load_usd_request_window_v1',{p_route:'company_usd'}).setHeader('Authorization','Bearer '+s.access_token);
   if(typeof q.abortSignal!=='function')throw Error('Read cancellation unavailable');q=q.abortSignal(abort.signal);
   const r=await q,after=await client.auth.getSession(),a=claims(after.data?.session,actorId,now());
   if(r.error||after.error||!a||a.session_id!==c.session_id||!isCurrent()||expired)throw Error('Read not verified');
   const result=normalizeCompanyWindowRead(r.data);if(!result)throw Error('Unexpected current rule');return result;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Read timed out'));},15000)})])}
  finally{clearTimeout(timer);}
 };
}
export function mountCompanyWindowPreview(root,{read,isCurrent,environment}){
 if(!root||environment!=='staging'||typeof read!=='function'||typeof isCurrent!=='function')throw Error('Stage preview only');
 const d=root.ownerDocument,el=(tag,text='')=>{const e=d.createElement(tag);e.textContent=text;return e;};
 const box=el('section');box.className='section card';const result=el('p'),current=el('p','Current server rule not read.'),status=el('p');status.setAttribute('role','status');
 const check=el('button','Read current Company request rule');check.type='button';
 const fieldset=el('fieldset');fieldset.disabled=true;
 const add=(parent,label,type)=>{const l=el('label',label),i=el('input');i.type=type;l.append(i);parent.append(l);return i;};
 const month=add(fieldset,'Month for preview','month'),rows=[];month.oninput=()=>{result.textContent='';};
 for(const index of [1,2]){const row=el('div');row.append(el('h4','Window '+index));
  const from=add(row,'First date','date'),through=add(row,'Last date','date'),allDay=add(row,'All day (explicit)','checkbox'),opensAt=add(row,'Open (Riyadh)','time'),closesAt=add(row,'Close (Riyadh)','time');
  allDay.onchange=()=>{opensAt.disabled=allDay.checked;closesAt.disabled=allDay.checked;if(allDay.checked){opensAt.value='';closesAt.value='';}result.textContent='';};
  for(const i of [from,through,opensAt,closesAt])i.oninput=()=>{result.textContent='';};rows.push({from,through,allDay,opensAt,closesAt});fieldset.append(row);
 }
 const preview=el('button','Preview two windows');preview.type='button';
 const clear=el('button','Clear local preview');clear.type='button';fieldset.append(preview,clear,result);
 box.append(el('h3','Official withdrawal: two monthly windows (preview)'),el('p','Owner requested twice-monthly availability. Choose dates for a local preview only. This is not a limit of two requests; no schedule is saved or activated.'),check,current,status,fieldset);root.replaceChildren(box);
 let serial=0,verified=false,closed=false;const valid=i=>!closed&&serial===i&&box.isConnected&&isCurrent();
 const clearFields=()=>{month.value='';for(const r of rows){r.from.value='';r.through.value='';r.allDay.checked=false;r.opensAt.disabled=false;r.closesAt.disabled=false;r.opensAt.value='';r.closesAt.value='';}result.textContent='';};
 check.onclick=async()=>{if(closed||!isCurrent()||check.disabled)return;const i=++serial;check.disabled=true;fieldset.disabled=true;verified=false;clearFields();status.textContent='Reading current server rule…';
  try{const x=await read();if(!valid(i))return;current.textContent='Current rule revision '+x.revision+' · '+(x.open?'Request window open on its own setting':'Request window closed')+' · '+(x.monthlyMax===null?'No monthly request-count limit':x.monthlyMax+' requests/month')+' · '+(x.startsOn===null&&x.dayFrom===null&&x.opensAt===null?'No date/time restriction configured':'Existing single window restrictions present')+'. Payout admission is separate.';verified=true;fieldset.disabled=false;status.textContent='Read verified. Nothing changed.'}
  catch{if(valid(i)){current.textContent='Current rule unavailable.';status.textContent='No changes sent.';}}
  finally{if(valid(i))check.disabled=false;}
 };
 preview.onclick=()=>{if(!verified||closed||!isCurrent())return;const x=previewTwoCompanyWindows(month.value,rows.map(r=>({from:r.from.value,through:r.through.value,allDay:r.allDay.checked,opensAt:r.opensAt.value,closesAt:r.closesAt.value})));if(!x){result.textContent='Choose two ordered non-overlapping date ranges in the same month, with valid times or All day.';return;}
 result.textContent=x.windows.map((w,i)=>'Window '+(i+1)+': '+w.from+' to '+w.through+' · '+(w.opensAt===null?'All day':w.opensAt+'–'+w.closesAt)).join(' | ')+' · Riyadh time. Local preview only; no request limit, save or activation.';
 };
 clear.onclick=()=>{if(verified&&isCurrent())clearFields();};
 return ()=>{closed=true;++serial;clearFields();box.remove();};
}
