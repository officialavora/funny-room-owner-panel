import{checkMicSeatPng,micSeatKey,MIC_SEAT_MAX_BYTES}from'./mic-seat-media.js?v=20261213';
const valid=r=>r&&Number.isSafeInteger(r.revision)&&r.revision>=0&&(r.object_key===null||micSeatKey(r.object_key))&&(r.previous_key===null||micSeatKey(r.previous_key))&&typeof r.has_previous==='boolean';
export async function showMicSeatControls({client,document,isCurrent=()=>true,upload,assetUrl,deadlineMs=15000,makeKey=()=> 'seat-'+crypto.randomUUID()+'.png'}){
 if(typeof upload!=='function'||typeof assetUrl!=='function'||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid controls');
 document.querySelectorAll('[data-scoped-inspection]').forEach(old=>old.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),file=E('input'),preview=E('img'),currentImage=E('img'),apply=E('button','Apply selected PNG'),previous=E('button','Restore previous design'),defaults=E('button','Use default chair'),reload=E('button','Reload design'),close=E('button','Close'),status=E('p');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Mic seat design');shell.className='dialog-card';file.type='file';file.accept='.png,image/png';file.setAttribute('aria-label','Choose seat PNG');preview.alt='Selected seat preview';currentImage.alt='Current seat design';preview.width=currentImage.width=128;status.setAttribute('role','status');
 for(const button of[apply,previous,defaults,reload,close])button.type='button';
 shell.append(E('h3','Mic seat design'),E('p','Change the empty open chair in rooms. Existing artwork stays selected until you apply. Use a still PNG, 24–512 pixels, up to 512 KB. Previous designs are retained.'),currentImage,file,preview,apply,previous,defaults,reload,status,close);dialog.append(shell);document.body.append(dialog);
 let live=true,busy=false,actor=null,subscription,snapshot=null,draft=null,previewUrl=null,pick=0,expired=false;
 const pending=new Set(),current=()=>live&&isCurrent(),cancel=()=>{for(const stop of[...pending])stop()},clearPreview=()=>{++pick;draft=null;preview.removeAttribute('src');if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;};
 const retire=()=>{if(!live)return;live=false;cancel();clearPreview();subscription?.unsubscribe?.();dialog.remove()};
 const controls=()=>{file.disabled=busy||!snapshot;apply.disabled=busy||!snapshot||!draft?.decoded;previous.disabled=busy||!snapshot?.has_previous||snapshot.previous_key===snapshot.object_key;defaults.disabled=busy||!snapshot||snapshot.object_key===null;reload.disabled=busy;};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();dialog.showModal();controls();
 async function bounded(action){let stop;const controller=new AbortController();try{return await Promise.race([Promise.resolve().then(()=>{if(expired||!current())throw Error();return action(controller.signal)}),new Promise((_,reject)=>{stop=()=>{controller.abort();reject(Error('Retired'))};pending.add(stop)})]);}finally{pending.delete(stop)}}
 async function session(){const r=await bounded(()=>client.auth.getSession()),s=r.data?.session;if(r.error||!s?.user?.id||!s.access_token||actor&&actor!==s.user.id)throw Error();actor=s.user.id;if(!subscription)subscription=client.auth.onAuthStateChange((_event,next)=>{if(next?.user?.id!==actor)dialog.close()})?.data?.subscription;return s;}
 async function rpc(name,args,token){return bounded(signal=>client.rpc(name,args).setHeader('Authorization','Bearer '+token).abortSignal(signal));}
 async function run(action,write=false){if(busy||!current())return;busy=true;expired=false;controls();status.textContent=write?'Verifying design change…':'Loading current design…';const timer=setTimeout(()=>{expired=true;cancel()},deadlineMs);
  try{const s=await session();if(!current()||expired)return;const r=await action(s);if(!current()||expired)return;await session();if(!current()||expired||r.error)throw Error();return r.data;}
  catch{if(current())status.textContent=write?'Outcome unverified. Reload design before another change.':'Design unavailable for this account.';}
  finally{clearTimeout(timer);busy=false;if(live&&!isCurrent()){dialog.close();retire()}else if(current())controls();}
 }
 async function read(){if(busy||!current())return;snapshot=null;clearPreview();const r=await run(s=>rpc('owner_load_mic_seat_design_v1',{},s.access_token));if(!current()||r===undefined)return;
  if(!valid(r)){status.textContent='Design response unverified.';return;}snapshot=r;
  if(r.object_key)currentImage.src=assetUrl(r.object_key);else currentImage.removeAttribute('src');status.textContent=r.object_key?'Current custom design retained.':'Default chair retained. No artwork selected.';controls();
 }
 file.onchange=async()=>{if(busy||!snapshot||!current())return;clearPreview();controls();const token=pick,selected=file.files?.[0];
  try{if(!selected||selected.size>MIC_SEAT_MAX_BYTES||selected.type&&selected.type!=='image/png')throw Error();const bytes=checkMicSeatPng(await selected.arrayBuffer());if(!current()||token!==pick)return;
   draft={bytes,decoded:false};previewUrl=URL.createObjectURL(selected);preview.onload=()=>{if(current()&&token===pick&&draft){draft.decoded=true;status.textContent='Preview ready. Apply to save this design.';controls();}};preview.onerror=()=>{if(current()&&token===pick){clearPreview();status.textContent='PNG preview failed. Choose another image.';controls();}};preview.src=previewUrl;
  }catch{if(current()&&token===pick){clearPreview();status.textContent='Choose a valid still PNG, 24–512 pixels, up to 512 KB.';controls();}}
 };
 async function save(key,selected){if(busy||!snapshot||!current()||key!==null&&!micSeatKey(key))return;const expected=snapshot;if(!selected&&key===expected.object_key)return;snapshot=null;
  const r=await run(async s=>{if(selected){await bounded(signal=>upload({key,bytes:selected.bytes,token:s.access_token,signal}));await session();if(!current()||expired)throw Error();}return rpc('owner_save_mic_seat_design_v1',{p_expected_revision:expected.revision,p_object_key:key},s.access_token);},true);
  if(!current()||r===undefined)return;if(!valid(r)||r.object_key!==key||r.revision<=expected.revision){status.textContent='Save response unverified. Reload before another change.';return;}clearPreview();status.textContent='Design saved and verified. Reload before another change.';controls();
 }
 apply.onclick=()=>{if(!draft?.decoded)return;const key=makeKey();return save(key,draft)};
 previous.onclick=()=>snapshot?.has_previous?save(snapshot.previous_key):undefined;defaults.onclick=()=>save(null);reload.onclick=read;await read();
}
