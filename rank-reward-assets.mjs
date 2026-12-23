// Owner-only prospective rank configuration: no active rank, grant or payout writes.
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const programKey=v=>typeof v==='string'&&/^[a-z][a-z0-9_]{1,63}$/.test(v);
const code=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const int=(v,min,max)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const rev=v=>typeof v==='string'&&/^(0|[1-9]\d{0,18})$/.test(v)&&BigInt(v)<9223372036854775807n;
const kinds=['frame','entry'];
const laneOrigin={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
export function validRankAssetBands(limit,bands){
 if(!int(limit,1,100)||!Array.isArray(bands)||bands.length>100)return false;
 let prev=0;return bands.every(b=>{if(!exact(b,['rank_min','rank_max','items'])||!int(b.rank_min,prev+1,limit)||!int(b.rank_max,b.rank_min,limit)||!Array.isArray(b.items)||b.items.length>2)return false;prev=b.rank_max;const seen=new Set();return b.items.every(x=>{if(!exact(x,['kind','code','days'])||!kinds.includes(x.kind)||seen.has(x.kind)||!code(x.code)||!int(x.days,1,365))return false;seen.add(x.kind);return true;});});
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const norm=b=>b.map(x=>({rank_min:x.rank_min,rank_max:x.rank_max,items:x.items.map(i=>({kind:i.kind,code:i.code,days:i.days}))}));
export function verifyRankAssetsState(r,{actor,lane,program}){
 if(!uuid(actor)||!laneOrigin[lane]||!programKey(program)||r?.actor_id!==actor||r.environment!==lane||r.program!==program||!rev(r.revision)||r.status!=='asset_draft_only'||r.activation_available!==false||typeof r.current_program_exists!=='boolean'||typeof r.current_program_active!=='boolean'||(!r.current_program_exists&&(r.current_program_active||r.current_winner_limit!==null))||(r.current_program_exists&&!int(r.current_winner_limit,0,100))||!Array.isArray(r.current_assets)||r.current_assets.length>100||!Array.isArray(r.bands)||!(r.revision==='0'?r.proposed_winner_limit===null&&r.bands.length===0:validRankAssetBands(r.proposed_winner_limit,r.bands)))throw Error('Exact prospective rank assets unavailable');
 return {...r,bands:norm(r.bands)};
}
function propRow(r){return r&&code(r.code)&&kinds.includes(r.kind)&&typeof r.name==='string'&&typeof r.asset_url==='string'&&/^https:\/\//.test(r.asset_url)&&r.active===true;}
export async function loadRankAssetCatalogue(call,isCurrent){
 const result=new Map();for(const kind of kinds)for(let p=0;p<100;p++){if(!isCurrent())throw Error('Editor changed');const response=await call('owner_load_props_v169',{p_search:'',p_kind:kind,p_offset:p*100});
 if(!isCurrent()||!Array.isArray(response?.items)||response.items.length>100)throw Error('Catalogue unverified');
 for(const r of response.items){if(!propRow(r)||r.kind!==kind)continue;const old=result.get(r.code);if(old&&!same(old,r))throw Error('Catalogue code conflict');result.set(r.code,r);}
 if(response.items.length<100)break;if(p===99)throw Error('Catalogue exceeds bounded picker');}
 return [...result.values()];
}
export function prepareRankAssetSave(state,limit,bands,catalogue,reason,requestId){
 const n=norm(bands);
 if(!validRankAssetBands(limit,n)||!Array.isArray(catalogue)||!uuid(requestId)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250||(state.proposed_winner_limit===limit&&same(state.bands,n)))throw Error('Use a changed, nonoverlapping rank plan and an audit reason.');
 for(const b of n)for(const i of b.items)if(!catalogue.some(c=>propRow(c)&&c.code===i.code&&c.kind===i.kind))throw Error('Choose an active matching-kind catalogue prop.');
 return {p_program:state.program,p_expected_revision:state.revision,p_proposed_winner_limit:limit,p_bands:n,p_reason:reason.trim(),p_request_id:requestId};
}
const currentSig=r=>JSON.stringify([r.current_program_exists,r.current_program_active,r.current_winner_limit,r.current_assets]);
export function verifyRankAssetSave(before,args,receipt,after){
 const next=(BigInt(before.revision)+1n).toString();verifyRankAssetsState(after,{actor:before.actor_id,lane:before.environment,program:before.program});
 if(receipt?.actor_id!==before.actor_id||receipt.environment!==before.environment||receipt.program!==before.program||receipt.revision!==next||receipt.request_id!==args.p_request_id||receipt.activation_available!==false||receipt.status!=='asset_draft_only'||typeof receipt.idempotent!=='boolean'||after.revision!==next||receipt.proposed_winner_limit!==args.p_proposed_winner_limit||after.proposed_winner_limit!==args.p_proposed_winner_limit||!same(norm(receipt.bands),args.p_bands)||!same(norm(after.bands),args.p_bands)||currentSig(before)!==currentSig(after))throw Error('Exact draft receipt or unchanged canonical readback missing');
 return after;
}
export async function saveUploadedRankAsset({client,call,file,kind,actor,lane,isCurrent,confirmAction,requestId,reason,name,media,makeThumbnail}){
 const current=()=>isCurrent()===true;
 const id=requestId(),stable='rank_asset_'+id.replaceAll('-','');
 if(!current()||!uuid(actor)||!uuid(id)||!kinds.includes(kind)||!laneOrigin[lane]||client?.supabaseUrl?.replace(/\/$/,'')!==laneOrigin[lane]||typeof name!=='string'||name.trim().length<2||name.trim().length>80||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250)throw Error('Choose a named file and audit reason.');
 const prior=await call('owner_load_props_v169',{p_search:stable,p_kind:kind,p_offset:0});if(!current()||!Array.isArray(prior?.items)||prior.items.some(r=>r.code===stable))throw Error('Unique catalogue code not available.');
 const helpers=media||await import('./props-media-upload.js?v=20261027');
 const slot=kind==='frame'?'image':'artwork';const format=await helpers.validatePropMedia(file,slot);
 if(!current()||!confirmAction('Create a new grant-only catalogue asset from this file? No rank reward or existing asset changes.'))return null;
 const auth=await client.auth.getUser();if(!current()||auth.error||auth.data?.user?.id!==actor)throw Error('Founder session changed');
 let poster=null;if(kind==='entry'&&format.ext==='mp4'){const thumb=makeThumbnail||(await import('./gift-thumbnail.js')).createGiftThumbnail;poster=await thumb(file);await helpers.validatePropMedia(poster,'poster');}
 const checked=result=>{if(!current()||result?.bucket!=='owner-catalog'||typeof result.path!=='string'||!result.path.startsWith(actor+'/props/')||result.url!==laneOrigin[lane]+'/storage/v1/object/public/owner-catalog/'+result.path)throw Error('Immutable media receipt not verified');return result;};
 const result=checked(await helpers.uploadPropMedia({client,file,slot,isCurrent:current}));
 const cover=poster?checked(await helpers.uploadPropMedia({client,file:poster,slot:'poster',isCurrent:current})):null;
 const payload={code:stable,name:name.trim(),kind,tier:'standard',visual:cover?{poster_url:cover.url}:{},asset_url:result.url,sound_url:null,sound_key:null,price_coins:0,duration_days:30,sort_order:100,purchasable:false,active:true};
 await call('owner_save_prop_v169',{p_item:payload,p_revision:null,p_reason:reason.trim()});
 if(!current())throw Error('Editor changed; verify saved catalogue asset before retrying.');
 const after=await call('owner_load_props_v169',{p_search:stable,p_kind:kind,p_offset:0});const rows=after?.items?.filter(r=>r.code===stable)||[];
 if(!current()||rows.length!==1||!propRow(rows[0])||rows[0].kind!==kind||rows[0].asset_url!==result.url||rows[0].purchasable!==false||rows[0].name!==payload.name)throw Error('Catalogue save outcome unverified; reopen My Props before retrying.');
 return rows[0];
}
export async function renderRankRewardAssets({root,client,call,actor,lane,isCurrent,canAct,lock,confirmAction,requestId}){
 const alive=()=>root.isConnected&&isCurrent();if(!alive())return false;const D=root.ownerDocument,E=(tag,t)=>{let n=D.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
 const wrap=E('section');wrap.dataset.rankAssetDraft='';const msg=E('p');msg.setAttribute('role','status');
 const sel=E('select'),editor=E('div');const button=(label,fn)=>{const b=E('button',label);b.type='button';b.onclick=()=>void fn();return b;};
 const text=(label,value='',numeric=false)=>{const l=E('label',label),n=E('input');n.value=String(value);if(numeric)n.inputMode='numeric';l.append(n);return [l,n];};
 const addOpt=(s,key,label)=>{const o=E('option',label);o.value=key;s.append(o);};
 wrap.append(E('h5','Future rank assets & winner count'),E('p','Separate draft only: choose 1–100 future ranks and nonoverlapping rank ranges. Existing winners, coins, grants and schedules remain unchanged. No activation is available.'),sel,msg,editor);root.append(wrap);
 let catalogue=[],snapshot=null,working=false,token=0;
 const read=async(program)=>verifyRankAssetsState(await call('owner_load_ranking_reward_asset_draft_v1',{p_program:program}),{actor,lane,program});
 async function reload(){if(!alive()||!canAct()||working)return;const id=++token,program=sel.value;working=true;lock(true);msg.textContent='Reading exact rank configuration…';editor.replaceChildren();try{snapshot=await read(program);catalogue=await loadRankAssetCatalogue(call,()=>alive()&&token===id);if(alive()&&token===id)render(snapshot);}catch(e){if(alive()){snapshot=null;msg.textContent='Rank asset draft unavailable. Current rewards unchanged.';}}finally{working=false;if(alive())lock(false);}}
 function render(r){
  let bands=r.bands.length?norm(r.bands):[], limit=r.proposed_winner_limit??'', current=()=>alive()&&snapshot===r&&sel.value===r.program;
  editor.replaceChildren(E('p',r.current_program_exists?'Current winner limit: '+(r.current_winner_limit||'All ranks')+' (unchanged).':'Current program absent; no activation or program creation.'));
  if(r.current_assets.length)editor.append(E('p','Current CP asset assignments (read-only): '+r.current_assets.map(x=>x.rank_min+'–'+x.rank_max+' · '+(x.frame_code||'No frame')+' / '+(x.entry_code||'No entry')).join('; ')));
  const [limLabel,lim]=text('Proposed winner limit',limit,true),[whyLabel,why]=text('Audit reason'),table=E('div');editor.append(limLabel,table);
  function paint(){table.replaceChildren();bands.forEach((b,i)=>{const row=E('div'),[fromLabel,from]=text('Rank from',b.rank_min??'',true),[toLabel,to]=text('Rank to',b.rank_max??'',true);from.oninput=()=>b.rank_min=Number(from.value);to.oninput=()=>b.rank_max=Number(to.value);row.append(fromLabel,toLabel);
  for(const kind of kinds){const l=E('label',kind==='frame'?'Frame':'Entry'),choice=E('select'),found=b.items.find(x=>x.kind===kind);addOpt(choice,'','No asset');for(const c of catalogue.filter(c=>c.kind===kind))addOpt(choice,c.code,c.name+' · '+c.code);if(found&&!catalogue.some(c=>c.code===found.code&&c.kind===kind))addOpt(choice,found.code,'Unavailable stored asset — remove/replace');choice.value=found?.code||'';l.append(choice);
   const [dayLabel,days]=text('Duration (days)',found?.days??'',true);const change=()=>{b.items=b.items.filter(x=>x.kind!==kind);if(choice.value)b.items.push({kind,code:choice.value,days:Number(days.value)});};choice.onchange=days.oninput=change;row.append(l,dayLabel);
   const file=E('input');file.type='file';file.accept=kind==='frame'?'image/png,image/jpeg,image/webp,image/gif':'image/png,image/jpeg,image/webp,image/gif,video/mp4';const [nameLabel,name]=text('New catalogue asset name');row.append(file,nameLabel,button('Upload to My Props and select '+kind,async()=>{if(!current()||!canAct()||working)return;working=true;lock(true);try{const result=await saveUploadedRankAsset({client,call,file:file.files?.[0],kind,actor,lane,isCurrent:current,confirmAction,requestId,reason:why.value,name:name.value});if(!result||!current())return;catalogue=await loadRankAssetCatalogue(call,current);if(!current())return;b.items=b.items.filter(x=>x.kind!==kind);b.items.push({kind,code:result.code,days:found?.days??0});paint();msg.textContent='New catalogue asset selected in draft. Save the draft explicitly; no rank reward changed.';}catch(e){if(current())msg.textContent=e.message;}finally{working=false;if(alive())lock(false);}}));
  }
  row.append(button('Remove range',()=>{if(current()&&canAct()&&!working){bands.splice(i,1);paint();}}));table.append(row);});}
  paint();editor.append(button('Add rank range',()=>{if(current()&&canAct()&&!working&&bands.length<100){bands.push({rank_min:null,rank_max:null,items:[]});paint();}}),whyLabel,button('Save rank asset draft only',async()=>{if(!current()||!canAct()||working)return;let args;try{args=prepareRankAssetSave(r,Number(lim.value),bands,catalogue,why.value,requestId());}catch(e){msg.textContent=e.message;return;}if(!confirmAction('Save prospective rank assets/count only? Current rank rewards, grants and payout rules stay unchanged.'))return;working=true;lock(true);try{const fresh=await read(r.program);if(!current()||fresh.revision!==r.revision||currentSig(fresh)!==currentSig(r))throw Error('Rank draft or current policy changed; reload.');const receipt=await call('owner_save_ranking_reward_asset_draft_v1',args),after=await read(r.program);if(!current())return;snapshot=verifyRankAssetSave(r,args,receipt,after);render(snapshot);msg.textContent='Draft saved. No active grants or reward changes.';}catch(e){if(alive()){snapshot=null;msg.textContent='Outcome unverified. Reload before retrying.';editor.replaceChildren();}}finally{working=false;if(alive())lock(false);}}));
  msg.textContent='Editable future-only asset plan; active rewards retained.';
 }
 try{const r=await call('load_ranking_reward_config_v1');if(!alive()||!Array.isArray(r?.programs))throw Error('Programs unavailable');const programs=[...new Set(['cp_weekly',...r.programs.map(p=>p.program).filter(programKey)])];for(const p of programs)addOpt(sel,p,p.replaceAll('_',' '));sel.value='cp_weekly';sel.onchange=()=>void reload();wrap.append(button('Reload rank asset draft',reload));await reload();}catch{if(alive())msg.textContent='Existing program list unavailable; no changes.';}
 return alive();
}
