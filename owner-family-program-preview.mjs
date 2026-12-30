// Held Founder Panel view model. No write RPC, no user or funds action.
export const FAMILY_PROGRAM_PREVIEW_RPC='owner_family_program_preview_v2';
const decimal=s=>typeof s==='string'&&/^(0|[1-9]\d{0,18})$/.test(s);
const nullableDecimal=s=>s===null||decimal(s);
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const clean=s=>typeof s==='string'&&s.length<=300&&!/https?:\/\//i.test(s);
const fixed=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export function decodeFamilyProgramPreview(raw,lane){
 const keys=['schema','lane','status','settings','levels','tasks','offers','funded_receipt_available','allocation_admitted','reward_bag_admitted','write_admitted','reason'];
 if(!['staging','production'].includes(lane)||!fixed(raw,keys)||raw.schema!==2||raw.lane!==lane||['funded_receipt_available','allocation_admitted','reward_bag_admitted','write_admitted'].some(k=>raw[k]!==false))throw Error('Family Program preview unavailable');
 if(lane==='production'){
  if(raw.status!=='not_configured'||raw.reason!=='PROGRAM_AND_FUNDING_RECEIPT_NOT_ADMITTED'||['settings','levels','tasks','offers'].some(k=>raw[k]!==null))throw Error('Family Program preview unavailable');
  return {lane,status:'Production not configured',settings:null,levels:null,tasks:null,offers:null,readOnly:true,actions:[]};
 }
 const s=raw.settings;
 if(raw.status!=='configured_legacy_preview'||raw.reason!=='ORIGINAL_FUNDING_RECEIPT_NOT_ADMITTED'||!fixed(s,['enabled','revision','starts_at','daily_points_cap','bag_enabled','bag_threshold','bag_total','bag_slots','bag_hours','recorded_bag_budget'])||typeof s.enabled!=='boolean'||typeof s.bag_enabled!=='boolean'||typeof s.revision!=='string'||!/^[-0-9a-f]{36}$/i.test(s.revision)||typeof s.starts_at!=='string'||![s.daily_points_cap,s.bag_threshold,s.bag_total,s.recorded_bag_budget].every(decimal)||!(s.bag_slots===null||integer(s.bag_slots))||!integer(s.bag_hours))throw Error('Family Program preview unavailable');
 const validRows=(rows,max,keys,check)=>Array.isArray(rows)&&rows.length<=max&&rows.every(r=>fixed(r,keys)&&check(r));
 if(!validRows(raw.levels,100,['level','minimum_points','family_coin_reward','badge_code','enabled'],r=>integer(r.level)&&nullableDecimal(r.minimum_points)&&decimal(r.family_coin_reward)&&(r.badge_code===null||clean(r.badge_code))&&typeof r.enabled==='boolean')||
 !validRows(raw.tasks,100,['key','title','target','points','daily_units','enabled'],r=>clean(r.key)&&clean(r.title)&&decimal(r.target)&&integer(r.points)&&integer(r.daily_units)&&typeof r.enabled==='boolean')||
 !validRows(raw.offers,500,['code','name','kind','minimum_level','family_coins_cost','duration_days','enabled'],r=>[r.code,r.name,r.kind].every(clean)&&integer(r.minimum_level)&&decimal(r.family_coins_cost)&&integer(r.duration_days)&&typeof r.enabled==='boolean'))throw Error('Family Program preview unavailable');
 return {lane,status:'Staging legacy configuration · funding not admitted',settings:s,levels:raw.levels,tasks:raw.tasks,offers:raw.offers,readOnly:true,actions:[]};
}
export async function loadFamilyProgramPreview(rpc,lane){
 if(!['staging','production'].includes(lane)||typeof rpc!=='function')throw Error('Family Program preview unavailable');
 const result=await rpc(FAMILY_PROGRAM_PREVIEW_RPC,{});
 if(result?.error)throw Error('Family Program preview unavailable');
 return decodeFamilyProgramPreview(result?.data,lane);
}

const FAMILY_PROGRAM_ORIGINS={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
const labelBool=v=>v?'ON':'OFF';
function element(doc,tag,text='',cls=''){const x=doc.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x}
function tableRows(doc,parent,title,headers,rows){
 const heading=element(doc,'h4',title);parent.append(heading);
 const box=element(doc,'div','','table-wrap'),table=element(doc,'table'),head=element(doc,'thead'),hr=element(doc,'tr');
 headers.forEach(x=>hr.append(element(doc,'th',x)));head.append(hr);table.append(head);const body=element(doc,'tbody');
 for(const row of rows){const tr=element(doc,'tr');row.forEach(x=>tr.append(element(doc,'td',x===null?'Not configured':String(x))));body.append(tr);}
 table.append(body);box.append(table);parent.append(box);
}
export function mountFamilyProgramPreview({root,client,actor,origin,lane,isCurrent}){
 if(!root||!actor||FAMILY_PROGRAM_ORIGINS[lane]!==origin||typeof isCurrent!=='function'||!isCurrent())return null;
 const doc=root.ownerDocument,heading=element(doc,'h3','Family Program · policy preview'),note=element(doc,'p','Separate from Family monthly rewards, Agency and Host salary. No grants, reserve allocation, claims or payout are available here.','muted'),refresh=element(doc,'button','Reload verified preview','btn'),content=element(doc,'div');
 refresh.type='button';content.setAttribute('aria-live','polite');root.replaceChildren(heading,note,refresh,content);
 const current=()=>root.isConnected&&isCurrent();let busy=false;
 async function rpc(name,args){
  if(name!==FAMILY_PROGRAM_PREVIEW_RPC||Object.keys(args).length||!current())throw Error('Owner view changed');
  const before=await client.auth.getSession();
  if(!current()||before.error||before.data?.session?.user?.id!==actor)throw Error('Owner session changed');
  const r=await client.rpc(name,args);const after=await client.auth.getSession();
  if(!current()||after.error||after.data?.session?.user?.id!==actor)throw Error('Owner session changed');
  return r;
 }
 function render(v){
  content.replaceChildren(element(doc,'p',v.status));
  if(!v.settings){content.append(element(doc,'p','No Production Family Program policy is configured. Staging values are not copied. Funding and reward admission remain unavailable.','muted'));return;}
  let s=v.settings;
  content.append(element(doc,'p','Current Staging legacy rules, read-only. Recorded reserve is not a verified funding receipt; new allocation and recharge-bag enablement are held.','muted'));
  tableRows(doc,content,'Program settings',['Setting','Current value'],[['Program configuration',labelBool(s.enabled)],['Daily points cap',s.daily_points_cap],['Recharge bags',labelBool(s.bag_enabled)],['Qualifying recharge (Coins)',s.bag_threshold],['Bag total (Coins)',s.bag_total],['Shares',s.bag_slots],['Expiry (hours)',s.bag_hours],['Recorded reserve (unverified funding)',s.recorded_bag_budget]]);
  tableRows(doc,content,'Level rules',['Level','Minimum points','Family Coin reward','Configured'],v.levels.map(r=>[r.level,r.minimum_points,r.family_coin_reward,labelBool(r.enabled)]));
  tableRows(doc,content,'Task rules',['Task','Target','Points','Daily completions','Configured'],v.tasks.map(r=>[r.title,r.target,r.points,r.daily_units,labelBool(r.enabled)]));
  tableRows(doc,content,'Family prop offers',['Offer','Kind','Minimum level','Family Coins cost','Days','Configured'],v.offers.map(r=>[r.name,r.kind,r.minimum_level,r.family_coins_cost,r.duration_days,labelBool(r.enabled)]));
 }
 const reload=async()=>{if(!current()||busy)return false;busy=true;refresh.disabled=true;content.replaceChildren(element(doc,'p','Checking verified Family Program policy…','muted'));try{const v=await loadFamilyProgramPreview(rpc,lane);if(!current())return false;render(v);return true;}catch{if(current())content.replaceChildren(element(doc,'p','Verified Family Program preview unavailable. No policy or financial action was sent.','muted'));return false;}finally{busy=false;if(current())refresh.disabled=false;}};
 refresh.onclick=()=>void reload();
 return {reload,ready:reload()};
}
