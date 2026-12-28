// Separate Founder-only Contact Official Inbox shortcuts. External contacts, public directory and roles are untouched.
const origins=Object.freeze({production:'https://zspcgyhchaqpiyujyxqp.supabase.co',staging:'https://supaxsiylqysvzutwjrw.supabase.co'});
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const publicId=v=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
const rev=v=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=9223372036854775807n;
const text=v=>typeof v==='string'&&v.length<=80&&!/[\x00-\x1f\x7f]/.test(v);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function normalizeInboxTargets(value){
 if(!Array.isArray(value))throw Error('Enter an ordered contact list.');
 const seen=new Set(),rows=value.map(x=>{
  const id=typeof x?.public_id==='string'?x.public_id.trim():'';
  if(!publicId(id)||seen.has(id)||!text(x.label))throw Error('Use one valid unique permanent ID per row and a short optional name.');
  seen.add(id);return {public_id:id,label:x.label.trim()};
 });
 if(new TextEncoder().encode(JSON.stringify(rows)).length>500000)throw Error('List too large for one safe save.');
 return rows;
}
export function parseInboxTargetReceipt(value){
 if(value?.schema!==1||typeof value.configured!=='boolean'||!rev(value.revision)||!Array.isArray(value.entries)||(!value.configured&&(value.revision!=='0'||value.entries.length))||(value.configured&&value.revision==='0'))throw Error('Could not verify official Inbox settings.');
 if(value.entries.some(x=>typeof x.active!=='boolean'))throw Error('Could not verify official Inbox settings.');
 const normalized=normalizeInboxTargets(value.entries);
 if(!same(normalized,value.entries.map(x=>({public_id:x.public_id,label:x.label}))))throw Error('Could not verify official Inbox settings.');
 return Object.freeze({configured:value.configured,revision:value.revision,entries:Object.freeze(normalized.map((x,i)=>Object.freeze({...x,active:value.entries[i].active})))});
}
export function createInboxTargetsApi({client,actorId,origin,environment,isCurrent}){
 if(origins[environment]!==origin||!uuid.test(actorId||'')||typeof isCurrent!=='function')throw Error('Invalid Owner environment.');
 let busy=false,uncertain=false,verified=null;
 const check=async()=>{if(!isCurrent()||String(client.supabaseUrl).replace(/\/$/,'')!==origin)throw Error('Owner scope changed.');const u=await client.auth.getUser();if(u.error||u.data?.user?.id!==actorId||!isCurrent())throw Error('Owner session changed.');};
 const read=async()=>{if(busy)throw Error('Request already in progress.');busy=true;try{await check();const r=await client.rpc('owner_load_official_inbox_targets_v1');await check();if(r.error)throw r.error;verified=parseInboxTargetReceipt(r.data);uncertain=false;return verified;}finally{busy=false;}};
 return Object.freeze({read,isLocked:()=>busy||uncertain,save:async({expected,entries,reason,confirmed})=>{
  if(busy||uncertain||!verified||expected!==verified||confirmed!==true)throw Error('Reload and review the exact contact list.');
  const next=normalizeInboxTargets(entries),old=verified.entries.map(x=>({public_id:x.public_id,label:x.label}));
  if(verified.configured&&same(next,old))return verified;
  if(typeof reason!=='string'||reason.trim().length<5||reason.trim().length>500||/[\x00-\x1f\x7f]/.test(reason))throw Error('Enter a reason (5–500 characters).');
  busy=true;try{await check();uncertain=true;const r=await client.rpc('owner_save_official_inbox_targets_v1',{p_expected_revision:expected.revision,p_entries:next,p_reason:reason.trim()});await check();if(r.error)throw r.error;
   const saved=parseInboxTargetReceipt(r.data);
   if(!saved.configured||BigInt(saved.revision)!==BigInt(expected.revision)+1n||!same(saved.entries.map(x=>({public_id:x.public_id,label:x.label})),next))throw Error('Unexpected contact save receipt.');
   const rr=await client.rpc('owner_load_official_inbox_targets_v1');await check();if(rr.error)throw rr.error;
   const fresh=parseInboxTargetReceipt(rr.data);if(!same(saved,fresh))throw Error('Contact readback changed. Reload before editing.');
   verified=fresh;uncertain=false;return fresh;
  }finally{busy=false;}
 }});
}
export function mountOfficialInboxTargets(root,{api,isCurrent}){
 const doc=root.ownerDocument,node=(tag,txt)=>{const e=doc.createElement(tag);if(txt)e.textContent=txt;return e;};
 root.className='section card';root.replaceChildren();
 const title=node('h3','Contact Official · Inbox'),info=node('p','Choose permanent Funny Room IDs in display order. Optional names are shown only here. Directory, roles and WhatsApp/Telegram remain unchanged.'),
 status=node('p','Loading verified settings…'),list=node('div'),paging=node('div'),backPage=node('button','Previous'),pageLabel=node('span'),nextPage=node('button','Next'),add=node('button','Add Inbox contact'),reason=node('input'),save=node('button','Save confirmed list'),reload=node('button','Refresh');
 reason.placeholder='Reason for change';reason.maxLength=500;reason.setAttribute('aria-label','Inbox contact change reason');save.className='primary';add.className='mini';reload.className='mini';
 backPage.type=nextPage.type='button';paging.append(backPage,pageLabel,nextPage);root.append(title,info,status,list,paging,add,reason,save,reload);
 let snapshot=null,rows=[],working=false,page=0;const pageSize=40,pages=()=>Math.max(1,Math.ceil(rows.length/pageSize));
 const current=()=>root.isConnected&&isCurrent();
 const controls=()=>{if(!current())return;const lock=working||!snapshot||api.isLocked();add.disabled=lock;save.disabled=lock;reason.disabled=lock;reload.disabled=working;backPage.disabled=working||page===0;nextPage.disabled=working||page>=pages()-1;for(const e of list.querySelectorAll('input,button')) e.disabled=lock||e.dataset.edge==='true';};
 function draw(){
  list.replaceChildren();page=Math.min(page,pages()-1);pageLabel.textContent='Page '+(page+1)+' of '+pages()+' · '+rows.length+' contacts';
  rows.slice(page*pageSize,(page+1)*pageSize).forEach((r,k)=>{const i=page*pageSize+k;
   const field=node('fieldset'),id=node('input'),label=node('input'),up=node('button','↑'),down=node('button','↓'),del=node('button','Remove');
   id.inputMode='numeric';id.type='text';id.placeholder='Permanent ID';id.value=r.public_id;id.setAttribute('aria-label','Inbox contact ID '+(i+1));id.oninput=()=>{r.public_id=id.value;};
   label.type='text';label.placeholder='Display name (optional)';label.maxLength=80;label.value=r.label;label.setAttribute('aria-label','Inbox contact name '+(i+1));label.oninput=()=>{r.label=label.value;};
   up.type=down.type=del.type='button';up.dataset.edge=String(i===0);down.dataset.edge=String(i===rows.length-1);up.setAttribute('aria-label','Move contact up');down.setAttribute('aria-label','Move contact down');
   const move=step=>{if(!current()||working||api.isLocked()||i+step<0||i+step>=rows.length)return;[rows[i],rows[i+step]]=[rows[i+step],rows[i]];draw();};
   up.onclick=()=>move(-1);down.onclick=()=>move(1);del.onclick=()=>{if(current()&&!working&&!api.isLocked()){rows.splice(i,1);draw();}};
   field.append(id,label,up,down,del);if(r.active===false)field.append(node('p','Inactive ID · remove or replace before saving.'));list.append(field);
  });controls();
 }
 const show=v=>{snapshot=v;page=0;rows=v.entries.map(x=>({...x}));status.textContent=v.configured?(v.entries.length?'Saved revision '+v.revision:'No Inbox shortcuts · saved revision '+v.revision):'Legacy directory currently used. Save a separate list to change only Inbox shortcuts.';draw();};
 const load=async()=>{if(working||!current())return;working=true;controls();try{const v=await api.read();if(current())show(v);}catch{if(current()){snapshot=null;rows=[];status.textContent='Founder Inbox settings unavailable. Refresh after signing in.';draw();}}finally{working=false;controls();}};
 add.onclick=()=>{if(!current()||working||!snapshot||api.isLocked())return;rows.push({public_id:'',label:''});page=pages()-1;draw();};
 backPage.onclick=()=>{if(current()&&!working&&page>0){page--;draw();}};nextPage.onclick=()=>{if(current()&&!working&&page<pages()-1){page++;draw();}};
 reload.onclick=()=>void load();
 save.onclick=async()=>{if(!current()||working||!snapshot||api.isLocked())return;try{
   const entries=normalizeInboxTargets(rows),before=snapshot.entries.map(x=>({public_id:x.public_id,label:x.label}));
   if(snapshot.configured&&same(entries,before)){status.textContent='No change needed.';return;}
   if(!globalThis.confirm('Save these exact Inbox contacts? External links, public directory and roles remain unchanged.'))return;
   working=true;controls();const v=await api.save({expected:snapshot,entries,reason:reason.value,confirmed:true});if(current()){show(v);reason.value='';status.textContent='Saved and verified · revision '+v.revision;}
  }catch(e){if(current())status.textContent=api.isLocked()?'Save not confirmed. Refresh before any further edit.':(e.message||'Save could not be verified.');}finally{working=false;controls();}};
 void load();
}
