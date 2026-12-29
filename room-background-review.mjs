// Held paired Founder review surface. No public pending artwork URL or charge from browser.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',PRODUCTION='https://zspcgyhchaqpiyujyxqp.supabase.co';
export const PRODUCTION_BACKGROUND_REVIEW_ADMITTED=true; // staged UI routing only; protected DB gate remains false
export function backgroundReviewRoute(origin,productionAdmitted=PRODUCTION_BACKGROUND_REVIEW_ADMITTED){
 if(origin===STAGE)return 'stage-room-background-review';
 if(origin===PRODUCTION&&productionAdmitted===true)return 'room-background-review';
 return null;
}
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
// The one approved Stage recovery uses a deterministic immutable object. Generic
// review behavior in both environments is unchanged. Hash-check special pending bytes
// before marking preview ready and again before the separate approval.
export const isStageOfficialRecovery=(route,row)=>route==='stage-room-background-review'&&row?.room_id==='93acb601-57bc-4e8d-a10a-433a1788edbc'&&row?.private_path==='93acb601-57bc-4e8d-a10a-433a1788edbc/review-background-20261229-1355825.png';
export async function verifyStageOfficialRecoveryBlob(route,row,blob){
 if(!isStageOfficialRecovery(route,row))return false;
 if(Number(row.fee_coins)!==0)throw Error('Official Stage recovery must have zero fee; approval held.');
 const {SCOPE,verifyOfficialPng}=await import('./stage-official-room-art.HELD.mjs?v=20261229-stage-bg-recovery-v1');
 if(row.room_id!==SCOPE.room||row.private_path!==SCOPE.privatePath)throw Error('Official Stage recovery scope differs.');
 await verifyOfficialPng(blob);return true;
}
const validRow=r=>r&&uuid.test(r.request_id||'')&&uuid.test(r.room_id||'')&&uuid.test(r.private_object_id||'')&&['pending','approving'].includes(r.state)&&Number.isSafeInteger(Number(r.revision))&&Number(r.revision)>0&&Number.isSafeInteger(Number(r.fee_coins))&&Number(r.fee_coins)>=0&&typeof r.private_path==='string'&&r.private_path.startsWith(r.room_id+'/')&&/^review-background-[0-9]+-[0-9]+\.(jpg|png|webp|gif)$/.test(r.private_path.slice(r.room_id.length+1))&&Number.isFinite(Date.parse(r.review_due_at||''));
export async function showRoomBackgroundReview({root,client,actor,isCurrent,toast=()=>{}}){
 const doc=root.ownerDocument,current=()=>root.isConnected&&isCurrent()===true;
 const make=(tag,text)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const button=(text,run)=>{const b=make('button',text);b.type='button';b.className='mini';b.onclick=run;return b;};
 const route=backgroundReviewRoute(String(client?.supabaseUrl||'').replace(/\/$/,''));
 if(!route||!uuid.test(actor||'')){root.textContent='Background review is held until this environment is verified.';return;}
 const heading=make('h3','Room background picture review'),notice=make('p','Private pending images. Current background and Coins remain unchanged until approval. Review due within 24 hours.'),list=make('div');root.replaceChildren(heading,notice,list);
 let serial=0,activeURL=null,activePreview=null,watcher=null;
 const cleanup=()=>{activePreview=null;if(activeURL){URL.revokeObjectURL(activeURL);activeURL=null;}watcher?.disconnect();watcher=null;};
 async function own(){if(!current())throw Error('Panel context changed');const a=await client.auth.getUser();if(!current()||a.error||a.data?.user?.id!==actor)throw Error('Founder session changed');}
 async function load(){
  const request=++serial;cleanup();list.textContent='Checking current reviews…';
  try{await own();const r=await client.rpc('owner_load_room_background_reviews_v1');await own();if(request!==serial)return;
   if(r.error||r.data?.contract!=='room-background-owner-review-v1'||!Array.isArray(r.data.items)||r.data.items.some(x=>!validRow(x)))throw Error('Review queue unavailable');
   list.replaceChildren();if(!r.data.items.length){list.append(make('p','No pending background reviews.'));return;}
   for(const row of r.data.items)render(row);
  }catch(e){if(current()&&request===serial)list.textContent=String(e.message||'').includes('PRODUCTION_ROOM_BACKGROUND_REVIEW_NOT_ADMITTED')?'Production review activation is held. Existing background and Coins unchanged.':(e.message||'Review queue unavailable');}
 }
 async function promote(row,revision){
  await own();const result=await client.functions.invoke(route,{body:{request_id:row.request_id,expected_revision:revision}});await own();
  if(result.error||result.data?.contract!=='room-background-promotion-v1'||result.data.request_id!==row.request_id||result.data.state!=='approved')throw Error('Approval recorded, image promotion or payment not confirmed. Refresh to retry; do not assume charged.');
  toast('Background approved and applied exactly once.');
 }
 function render(row){
  const card=make('section');card.className='card section';list.append(card);
  card.append(make('h4',String(row.room_name||'Room')),make('p',(row.overdue?'OVERDUE · ':'')+'Due '+new Date(row.review_due_at).toLocaleString()+' · '+Number(row.fee_coins).toLocaleString()+' Coins if applied'));
  const reason=make('textarea');reason.placeholder='Audit reason (required)';card.append(reason);
  const status=make('p',row.state==='approving'?'Approval recorded; promotion not yet confirmed.':'Under Review');card.append(status);
  const preview=make('div');card.append(preview);let reviewed=false,busy=false;
  const approve=button(row.state==='approving'?'Retry approved promotion':'Approve exact picture',()=>void decision('approve'));
  const reject=button('Reject · keep current picture',()=>void decision('reject'));
  approve.disabled=true;reject.disabled=row.state==='approving';
  const show=button('Preview private proposed picture',async()=>{
   if(busy||!current())return;reviewed=false;approve.disabled=true;preview.replaceChildren();cleanup();busy=true;
   try{await own();const r=await client.storage.from('room-background-review').download(row.private_path);await own();if(r.error||!r.data||r.data.size<1||r.data.size>10485760||!['image/png','image/jpeg','image/gif','image/webp'].includes(r.data.type))throw Error('Private picture unavailable');
    const exactStage=await verifyStageOfficialRecoveryBlob(route,row,r.data);await own();
    activeURL=URL.createObjectURL(r.data);const expectedURL=activeURL,img=make('img');img.alt='Proposed room background';img.style.cssText='max-width:100%;max-height:55vh;object-fit:contain';
    img.onload=()=>{if(current()&&activeURL===expectedURL&&img.naturalWidth>0){reviewed=true;activePreview=row.request_id;approve.disabled=false;status.textContent=exactStage?'Exact official Stage pending PNG hash verified; choose separate approval or rejection.':'Private preview verified; choose approval or rejection.';}};
    img.onerror=()=>{reviewed=false;approve.disabled=true;status.textContent='Image preview failed.';cleanup();};
    img.src=activeURL;preview.append(img);
    if(typeof MutationObserver==='function'){watcher=new MutationObserver(()=>{if(!current()||!preview.isConnected)cleanup();});watcher.observe(doc.documentElement,{childList:true,subtree:true});}
   }catch(e){if(current())status.textContent=e.message;cleanup();}finally{busy=false;}
  });
  card.append(show,approve,reject);
  async function decision(which){
   if(busy||!current()||(which==='reject'&&row.state==='approving')||(which==='approve'&&(!reviewed||activePreview!==row.request_id)))return;
   const why=reason.value.trim();if(why.length<3){status.textContent='Enter an audit reason.';return;}
   if(!doc.defaultView.confirm(which==='approve'?'Approve this exact picture? The agreed fee is charged only when applied.':'Reject this proposal? Existing picture and Coins stay unchanged.'))return;
   busy=true;approve.disabled=true;reject.disabled=true;
   try{await own();
    if(which==='approve'&&isStageOfficialRecovery(route,row)){
     const got=await client.storage.from('room-background-review').download(row.private_path);await own();
     if(got.error||!got.data)throw Error('Official pending bytes unavailable. Approval held.');
     await verifyStageOfficialRecoveryBlob(route,row,got.data);await own();
     if(!activePreview||activePreview!==row.request_id||!reviewed)throw Error('Preview changed. Approval held.');
    }
    if(which==='approve'&&row.state==='approving'){await promote(row,Number(row.revision));}
    else{
     const r=await client.rpc('owner_decide_room_background_review_v1',{p_request_id:row.request_id,p_expected_revision:Number(row.revision),p_decision:which,p_reason:why});await own();
     if(r.error||r.data?.contract!=='room-background-review-v1'||r.data.request_id!==row.request_id||r.data.state!==(which==='approve'?'approving':'rejected'))throw Error('Decision not verified; refresh');
     if(which==='approve')await promote(row,Number(row.revision)+1);else toast('Rejected. Existing background retained; no fee charged.');
    }
    await load();
   }catch(e){if(isStageOfficialRecovery(route,row)){reviewed=false;cleanup();}if(current())status.textContent=e.message||'Review not confirmed. Refresh before retrying.';}
   finally{busy=false;if(current()){approve.disabled=!reviewed;reject.disabled=row.state==='approving';}}
  }
 }
 root.insertBefore(button('Refresh reviews',load),list);await load();
}
