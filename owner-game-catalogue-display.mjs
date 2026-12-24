import {validGameDisplay,ownerConfiguredRouteKey} from './game-catalogue-layout.mjs?v=20261224-placement-c933be4c5564';
export function verifiedGameCatalogueSession(s,origin){
 try{
  if(origin!=='https://supaxsiylqysvzutwjrw.supabase.co')return false;
  const part=s?.access_token?.split('.')[1];if(!part||typeof s?.user?.id!=='string')return false;
  const token=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')));
  return token.iss===origin+'/auth/v1'&&token.sub===s.user.id&&token.is_anonymous!==true&&token.is_anonymous!=='true';
 }catch{return false;}
}
const official=new Set(['https://supaxsiylqysvzutwjrw.supabase.co']);
export function catalogueRows(rows){
 if(!Array.isArray(rows)||rows.length>3000||new Set(rows.map(x=>x?.key)).size!==rows.length||!rows.every(x=>typeof x.key==='string'&&/^[a-z0-9_-]{1,100}$/.test(x.key)&&typeof x.name==='string'&&typeof x.active==='boolean'&&typeof x.status==='string'&&typeof x.category==='string'&&typeof x.engine==='string'&&Number.isSafeInteger(x.originalOrder)&&(x.mode===null||typeof x.mode==='string')&&typeof x.legacyOnly==='boolean'&&validGameDisplay(x.display)&&x.display.label===x.name))throw Error('Unverified catalogue rows');
 return rows.filter(row=>row.active&&row.status==='coming'&&!row.legacyOnly&&hasVerifiedRoom(row.key));
}
export function catalogueSaveArgs(row,raw,reason){
 const label=row?.display?.label,why=String(reason??'').trim(),rankText=String(raw.rank??'').trim(),rank=rankText===''?null:Number(rankText);
 if(!row||!row.active||row.status!=='coming'||!Number.isSafeInteger(row.originalOrder)||row.display?.label!==row.name||!hasVerifiedRoom(row.key)||!validGameDisplay(row.display)||typeof raw.home!=='boolean'||typeof raw.room!=='boolean'||(!hasVerifiedHome(row.key)&&raw.home!==row.display.home)||(rank!==null&&(!/^\d{1,6}$/.test(rankText)||!Number.isInteger(rank)||rank>100000))||why.length<8||why.length>500)throw Error('Valid mapped placement, original or explicit order (0–100000), and audit reason required.');
 if(row.display.home===raw.home&&row.display.room===raw.room&&row.display.rank===rank&&row.display.label===label)throw Error('Display policy unchanged.');
 return {p_game:row.key,p_revision:row.display.revision,p_home:raw.home,p_room:raw.room,p_rank:rank,p_label:label,p_reason:why};
}
export function catalogueReceipt(r,a,row){
 return r?.key===a.p_game&&r.active===row.active&&r.status===row.status&&r.originalOrder===row.originalOrder&&validGameDisplay(r.display)&&r.display.revision===a.p_revision+1&&r.display.home===a.p_home&&r.display.room===a.p_room&&r.display.rank===a.p_rank&&r.display.label===a.p_label;
}
const localIds=['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards'].map(x=>'remaining_'+x+'_practice').concat(['ludo_free_online','dragon_tiger_free_online','crash_rush_free_online','pool_free_online','mic_number_pk','vote_poll']);
const localCoverage=key=>localIds.filter(id=>ownerConfiguredRouteKey(id)===key);
export const hasVerifiedHome=key=>localCoverage(key).some(id=>id.startsWith('remaining_'));
export const hasVerifiedRoom=key=>localCoverage(key).length>0;
export async function showGameCatalogueDisplay({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!official.has(client?.supabaseUrl)||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Official scoped backend required');
 document.querySelectorAll('[data-scoped-inspection]').forEach(d=>d.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),search=E('input'),list=E('div'),status=E('p'),reload=E('button','Reload catalogue'),editToggle=E('button','Enable Stage placement editing'),close=E('button','Close');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Game catalogue display');shell.className='dialog-card';status.setAttribute('role','status');reload.type=editToggle.type=close.type='button';search.type='search';search.placeholder='Search game name or key';search.setAttribute('aria-label','Search game catalogue');
 const info=E('p','STAGING ONLY. Defaults are read-only until you explicitly enable editing. Display placement and order only: hide or restore an existing qualified tile. This does not activate any inactive game, create a playable engine, change Main/Demo, odds, wallets or history. Original game/mode names are read-only. Original catalogue sort order is listed; a blank override preserves the original tile order on each surface. Only verified mapped surfaces appear; room-only games cannot change Home placement. Catalogue status does not imply gameplay admission.');
 shell.append(E('h3','Game catalogue · display and placement'),info,search,list,status,reload,editToggle,close);dialog.append(shell);document.body.append(dialog);
 let alive=true,busy=false,actor=null,sub=null,controller=null,rows=[],needsRead=true,editEnabled=false;
 const current=()=>alive&&isCurrent(),retire=()=>{if(!alive)return;alive=false;controller?.abort();sub?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();
 async function session(){const r=await client.auth.getSession(),s=r.data?.session;if(!current()||r.error||!verifiedGameCatalogueSession(s,client.supabaseUrl)||actor&&actor!==s.user.id)throw Error('Account changed');actor=s.user.id;if(!sub)sub=client.auth.onAuthStateChange((_e,n)=>{if(n?.user?.id!==actor)dialog.close();})?.data?.subscription;return s;}
 async function task(fn){
  if(!current()||busy)return;busy=true;render();reload.disabled=true;const token=controller=new AbortController();let timer;
  const check=()=>{if(!current()||token.signal.aborted)throw Error('Request retired');};
  const rpc=async(name,args={})=>{const s=await session();check();let req=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof req.abortSignal==='function')req=req.abortSignal(token.signal);const out=await req;check();await session();check();if(out.error)throw Error(out.error.message||'Server rejected request');return out.data;};
  try{await Promise.race([fn(rpc,check),new Promise((_,reject)=>timer=setTimeout(()=>{token.abort();reject(Error('Request timed out'));},deadlineMs))]);}
  catch{needsRead=true;rows=[];if(current())status.textContent='Catalogue or save outcome not verified. Reload before changing anything.';editEnabled=false;}
  finally{clearTimeout(timer);if(controller===token)controller=null;busy=false;if(current()){reload.disabled=false;render();}else retire();}
 }
 function render(){
  list.replaceChildren();editToggle.disabled=busy||needsRead;editToggle.textContent=editEnabled?'Disable Stage placement editing':'Enable Stage placement editing';const q=search.value.trim().toLowerCase();
  const visible=rows.filter(r=>!q||[r.key,r.name,r.category,r.display.label].some(x=>x.toLowerCase().includes(q)));
  list.append(E('p',visible.length+' / '+rows.length+' mapped catalogue records'));
  for(const row of visible){
   const form=E('form'),title=E('h4',row.name+' · '+row.key),desc=E('p',(row.active?'Catalogue active':'Catalogue inactive')+' · '+row.status+' · '+row.engine+' · '+(row.mode??'No declared mode')+' · Original catalogue sort order '+row.originalOrder+' · Display revision '+row.display.revision);
   const coverage=localCoverage(row.key);const routes=E('p',row.legacyOnly?'Legacy history key: never launches another game.':coverage.length?'Verified original catalogue routes: '+coverage.join(', '):'No verified original route mapping in this change; legacy exact-ID picker only if eligible.');
   const home=E('input'),room=E('input'),rank=E('input'),label=E('input'),reason=E('textarea'),save=E('button','Save presentation');
   home.type=room.type='checkbox';home.checked=row.display.home;room.checked=row.display.room;rank.type='number';rank.min='0';rank.max='100000';rank.step='1';rank.value=row.display.rank===null?'':String(row.display.rank);rank.placeholder='Original order';label.readOnly=true;label.value=row.display.label;reason.maxLength=500;reason.placeholder='Audit reason (8–500 characters)';save.type='submit';
   const field=(text,node)=>{const l=E('label',text+' ');l.append(node);return l;};
   const locked=busy||needsRead||!editEnabled;for(const el of [home,room,rank,reason,save])el.disabled=locked;home.disabled=locked||!hasVerifiedHome(row.key);
   form.append(title,desc,routes,field('Show eligible outside-room tile',home),field('Show eligible in-room tile',room),field('Display order',rank),field('Original name (read only)',label),reason,save);
   form.setAttribute('data-game-catalogue-key',row.key);
   form.onsubmit=e=>{e.preventDefault();if(locked||busy||needsRead||!editEnabled||!current())return;let a;try{a=catalogueSaveArgs(row,{home:home.checked,room:room.checked,rank:rank.value},reason.value);}catch(err){status.textContent=err.message;return;}
    if(globalThis.confirm?.('Save this Staging display change only? No game admission, wagers, rewards, odds or wallet change.')!==true)return;
    needsRead=true;status.textContent='Saving display policy and verifying…';void task(async(rpc,check)=>{const receipt=await rpc('owner_game_catalogue_save_v1',a);check();if(!catalogueReceipt(receipt,a,row))throw Error('Display receipt mismatch');const next=catalogueRows(await rpc('owner_game_catalogue_load_v1'));check();if(!catalogueReceipt(next.find(x=>x.key===row.key),a,row))throw Error('Display readback mismatch');rows=next;needsRead=false;editEnabled=false;status.textContent='Staging display policy saved and verified. Gameplay admission unchanged.';});
   };list.append(form);
  }
 }
 const load=()=>{needsRead=true;editEnabled=false;status.textContent='Loading catalogue…';void task(async(rpc,check)=>{rows=catalogueRows(await rpc('owner_game_catalogue_load_v1'));check();needsRead=false;status.textContent='Catalogue readback verified. No changes made.';});};
 search.oninput=render;reload.onclick=load;editToggle.onclick=()=>{if(!current()||busy||needsRead)return;if(!editEnabled&&globalThis.confirm?.('Enable Staging-only placement editing? Existing game admission and wallet remain unchanged.')!==true)return;editEnabled=!editEnabled;render();};dialog.showModal();load();
}
