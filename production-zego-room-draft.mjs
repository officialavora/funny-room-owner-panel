const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const REV=/^(0|[1-9][0-9]{0,18})$/;
export function mountProductionZegoMapping({root,room,rpc,current,environment,confirm=globalThis.confirm?.bind(globalThis),id=()=>crypto.randomUUID()}){
 if(environment!=='production'||!UUID.test(room)||!current())return false;
 const el=(tag,label)=>{const n=root.ownerDocument.createElement(tag);n.textContent=label;return n;};
 const page=el('section',''),label=el('p',''),choices=el('select',''),reason=el('input',''),save=el('button','Save verified mapping'),archive=el('button','Archive mapping'),refresh=el('button','Refresh');
 for(const b of [save,archive,refresh])b.type='button';
 page.append(el('h3','ZEGOCLOUD room mapping'),el('p','Verified Production room mapping only. Does not enable voice or issue credentials.'),label,choices,reason,save,archive,refresh);
 root.replaceChildren(page);
 const live=()=>current()&&page.parentNode===root;
 let state,proofs=[],busy=false,attempt;
 function show(msg){
  if(!live())return;
  const ok=!busy&&!!state&&reason.value.trim().length>=3&&reason.value.trim().length<=300;
  save.disabled=!(ok&&!state.mapped&&proofs.some(p=>p.proofId===choices.value));
  archive.disabled=!(ok&&state.mapped);refresh.disabled=busy;label.textContent=msg;
 }
 async function load(){
  if(!live()||busy)return;
  busy=true;state=null;show('Checking verified mapping…');
  try{
   const q=await rpc('owner_read_production_zego_mapping_v1',{p_room:room});
   const opts=await rpc('owner_list_production_zego_mapping_proofs_v1',{p_room:room});
   if(!live())return;
   if(q?.environment!=='production'||q.room!==room||!REV.test(q.revision)||typeof q.mapped!=='boolean'||q.draftOnly!==true||q.canIssueCredentials!==false||q.providerSwitchChanged!==false||!Array.isArray(opts))throw Error();
   state=q;proofs=opts.filter(p=>UUID.test(p?.proofId)&&/^[0-9]{1,10}$/.test(p.vendorAppId)&&/^[A-Za-z0-9_-]{1,64}$/.test(p.vendorRoom)&&Date.parse(p.expiresAt)>Date.now());
   if(attempt&&attempt.p_expected_revision!==q.revision)attempt=null;
   choices.replaceChildren(el('option','Choose verified vendor proof'));
   for(const p of proofs){const o=el('option',p.vendorAppId+' / '+p.vendorRoom);o.value=p.proofId;choices.append(o);}
  }catch{state=null;proofs=[];}
  finally{busy=false;show(!state?'Mapping unavailable. No action enabled.':state.mapped?'A mapping is saved.':'No mapping saved. Only verified vendor proofs can be used.');}
 }
 async function act(action){
  if(!live()||busy||!state)return;
  const why=reason.value.trim(),proof=action==='set'?choices.value:null;
  if(why.length<3||why.length>300||(action==='set'?(state.mapped||!proofs.some(p=>p.proofId===proof&&Date.parse(p.expiresAt)>Date.now())):!state.mapped))return;
  if(!confirm?.('Confirm '+action+' for the Production draft only?')||!live())return;
  if(attempt&&(attempt.p_action!==action||attempt.p_proof!==proof||attempt.p_reason!==why)){show('An earlier request is unverified. Retry its exact action and reason after refreshing.');return;}
  attempt??={p_room:room,p_action:action,p_expected_revision:state.revision,p_request:id(),p_reason:why,p_proof:proof};
  busy=true;show('Submitting mapping only…');
  try{await rpc('owner_write_production_zego_mapping_v1',attempt);}
  catch{state=null;busy=false;show('Outcome unverified. Refresh before retrying.');return;}
  busy=false;await load();
 }
 reason.oninput=choices.onchange=()=>show(label.textContent);
 save.onclick=()=>act('set');archive.onclick=()=>act('archive');refresh.onclick=load;
 show('Checking…');return load();
}

const ROOM_QUERY=Object.freeze({p_live_only:false,p_search:'',p_limit:50});

// Extends the existing Production Founder Voice page; room records are read on explicit open.
export function mountProductionZegoRoomSelector({root,rpc,current,environment,confirm}){
 if(environment!=='production'||!root||!current())return false;
 const el=(tag,label)=>{const n=root.ownerDocument.createElement(tag);n.textContent=label;return n;};
 const button=el('button','Load rooms for ZEGOCLOUD mapping'), select=el('select',''),status=el('p',''),body=el('div','');
 button.type='button';select.disabled=true;select.setAttribute('aria-label','Production room for ZEGOCLOUD mapping');
 root.replaceChildren(button,select,status,body);
 let revision=0,roomSet=new Set();
 button.onclick=async()=>{
  if(!current()||button.disabled)return;
  ++revision;roomSet=new Set();select.disabled=true;body.replaceChildren();button.disabled=true;
  const seq=revision;
  try{
   const rows=await rpc('staff_list_rooms',ROOM_QUERY);
   if(!current()||seq!==revision)return;
   const placeholder=el('option','Choose a Production room');placeholder.value='';
   select.replaceChildren(placeholder);
   for(const row of rows){
    if(!UUID.test(row?.id)||typeof row.name!=='string'||roomSet.has(row.id))continue;
    roomSet.add(row.id);const o=el('option',row.name.slice(0,80));o.value=row.id;select.append(o);
   }
   select.disabled=!roomSet.size;status.textContent=roomSet.size?'':'No matching rooms returned.';
  }catch{if(current()&&seq===revision)status.textContent='Rooms could not be verified.';}
  finally{if(current()&&seq===revision)button.disabled=false;}
 };
 select.onchange=()=>{
  if(!current())return;
  const room=select.value,seq=++revision;body.replaceChildren();
  if(roomSet.has(room))mountProductionZegoMapping({root:body,room,rpc,environment,confirm,current:()=>current()&&seq===revision});
 };
 return true;
}
