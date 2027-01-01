const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function validSharedMusicSettings(value){return Boolean(value&&typeof value.enabled==='boolean'&&Number.isSafeInteger(value.revision)&&value.revision>0&&Number.isInteger(value.max_file_bytes)&&value.max_file_bytes>=1024&&value.max_file_bytes<=8388608&&Number.isInteger(value.max_room_tracks)&&value.max_room_tracks>=1&&value.max_room_tracks<=50&&Number.isSafeInteger(value.max_total_bytes)&&value.max_total_bytes>=1048576&&value.max_total_bytes<=536870912);}
const ORIGINS=Object.freeze({Staging:'https://supaxsiylqysvzutwjrw.supabase.co',Production:'https://zspcgyhchaqpiyujyxqp.supabase.co'});
const READS=new Set(['owner_room_shared_music_v1','owner_room_shared_music_assets_v1']);
export function sameSharedMusicSettings(value,expected,revision){
 return validSharedMusicSettings(value)&&value.revision===revision+1&&value.enabled===expected.p_enabled&&value.max_file_bytes===expected.p_max_file_bytes&&value.max_room_tracks===expected.p_max_room_tracks&&value.max_total_bytes===expected.p_max_total_bytes;
}
// Navigation, actor and backend identity are fixed at mount; token rotation during a request
// retires its result. A timeout is an uncertain outcome, never permission to auto-retry.
export function createSharedMusicRequestScope({client,actorId,environment,isCurrent,timeoutMs=15000,setTimer=setTimeout,clearTimer=clearTimeout}){
 const expectedOrigin=ORIGINS[environment];
 const live=()=>!!expectedOrigin&&client?.supabaseUrl===expectedOrigin&&!!actorId&&isCurrent()===true;
 const check=signal=>{if(!live()||signal.aborted)throw Error('Shared music request retired or outcome unverified. Reload.');};
 const session=async signal=>{
  check(signal);const r=await client.auth.getSession();check(signal);const s=r.data?.session;
  if(r.error||s?.user?.id!==actorId||typeof s?.access_token!=='string'||!s.access_token)throw Error('Owner session could not be verified.');
  return s;
 };
 const run=async invoke=>{
  if(!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>15000)throw Error('Invalid shared music deadline.');
  const controller=new AbortController();let timer;
  try{
   return await Promise.race([(async()=>{
    const before=await session(controller.signal);check(controller.signal);
    const result=await invoke(before,controller.signal);check(controller.signal);
    const after=await session(controller.signal);
    if(before.access_token!==after.access_token)throw Error('Owner session changed; outcome unverified. Reload.');
    check(controller.signal);if(result?.error)throw result.error;
    if(!result||!Object.hasOwn(result,'data'))throw Error('Shared music response unverified. Reload.');
    return result.data;
   })(),new Promise((_,reject)=>{timer=setTimer(()=>{controller.abort();reject(Error('Shared music request timed out; outcome unverified. Reload.'));},timeoutMs);})]);
  }finally{clearTimer(timer);controller.abort();}
 };
 return {
  request:(name,args={})=>{
   if(!READS.has(name)&&name!=='owner_archive_room_shared_music_v1')throw Error('Unsupported shared music action.');
   return run((before,signal)=>client.rpc(name,args).setHeader('Authorization','Bearer '+before.access_token).abortSignal(signal));
  },
  // Existing explicit irreversible delete remains server-authorized; the storage SDK
  // may not expose cancellation. Never claim completion if its outcome is uncertain.
  removeArchived:path=>run(()=>client.storage.from('room-shared-music').remove([path])),
 };
}
export async function showSharedRoomMusic({root,client,isCurrent,environment,actorId}){
 let settings=null,assets=[],busy=false,blocked=false;
 root.innerHTML=`<section class="card"><h2>Shared room music · ${escape(environment)}</h2><p>Members listen without joining a mic seat. Room owners and staff with scoped room-management permission control shared playback.</p><p id="music-status" role="status">Loading…</p><label><input id="music-enabled" type="checkbox"> Enable shared room music</label><label>Maximum MP3 size (MB)<input id="music-file-limit" type="number" min="1" max="8"></label><label>Songs per room<input id="music-track-limit" type="number" min="1" max="50"></label><label>Total storage budget (MB)<input id="music-total-limit" type="number" min="1" max="512"></label><p>Uploads stop at the configured budget. These controls do not change your subscription or billing.</p><button id="music-save" disabled>Save settings</button><button id="music-refresh">Reload</button><div id="music-assets"></div></section>`;
 const $=id=>root.querySelector('#'+id),status=$('music-status');
 const current=()=>isCurrent()===true&&root.isConnected;
 const {request,removeArchived}=createSharedMusicRequestScope({client,actorId,environment,isCurrent:current});
 const freeze=()=>{for(const el of root.querySelectorAll('input,button'))if(el.id!=='music-refresh')el.disabled=true;};
 const renderAssets=()=>{
  $('music-assets').innerHTML='<h3>Room songs</h3>'+(assets.length?assets.map(asset=>`<article class="card"><strong>${escape(asset.name)}</strong><p>Room ${escape(asset.room_public_id)} · ${(asset.bytes/1048576).toFixed(2)} MB · ${escape(asset.status==='deleted'?'Archived':asset.status)}</p><button data-music-asset="${escape(asset.id)}" data-action="${asset.status==='deleted'?'restore':'archive'}" ${asset.status==='deleted'&&!asset.stored?'disabled':''}>${asset.status==='deleted'?'Restore':'Archive / stop'}</button>${asset.status==='deleted'&&asset.stored?`<button data-music-asset="${escape(asset.id)}" data-action="delete">Permanently delete file</button>`:''}</article>`).join(''):'<p>No shared songs.</p>');
  for(const button of root.querySelectorAll('[data-music-asset]'))button.onclick=async()=>{
   if(busy||blocked||!current())return;const asset=assets.find(x=>x.id===button.dataset.musicAsset),action=button.dataset.action;if(!asset||!['delete','restore','archive'].includes(action))return;
   if(!globalThis.confirm(action==='delete'?'Permanently delete this archived MP3? This cannot be restored.':action==='restore'?'Restore this shared song?':'Archive this shared song? Current playback of this song will stop.'))return;
   busy=true;freeze();
   try{
    if(action==='delete'){
     if(asset.status!=='deleted'||!asset.stored||!asset.path.startsWith(asset.room_id+'/')||asset.path.includes('..'))throw Error('Archive this song before deletion.');
     const result=await removeArchived(asset.path);if(!current())return;
     if(!Array.isArray(result)||!result.some(row=>row.name===asset.path))throw Error('Delete outcome unverified. Reload to check it.');
    }else{
     const requestId=crypto.randomUUID(),result=await request('owner_archive_room_shared_music_v1',{p_asset:asset.id,p_archived:action==='archive',p_request:requestId});
     if(!current())return;
     if(result?.asset!==asset.id||result.request_id!==requestId||result.archived!==(action==='archive'))throw Error('Song change could not be verified.');
    }
    status.textContent='Song updated. Reload to inspect the saved state.';blocked=true;
   }catch(error){if(current()){status.textContent=error.message||'Outcome unverified. Reload before another change.';blocked=true;}}
   finally{busy=false;}
  };
 };
 const load=async()=>{
  if(busy||!current())return;busy=true;freeze();
  try{
   const [cfg,list]=await Promise.all([request('owner_room_shared_music_v1'),request('owner_room_shared_music_assets_v1')]);
   if(!current())return;if(!validSharedMusicSettings(cfg)||!Array.isArray(list?.assets)||list.assets.length>100)throw Error('Shared music settings could not be verified.');
   for(const asset of list.assets)if(!/^[0-9a-f-]{36}$/i.test(asset.id)||!/^[0-9a-f-]{36}$/i.test(asset.room_id)||typeof asset.path!=='string'||typeof asset.name!=='string'||!Number.isSafeInteger(asset.bytes))throw Error('Song list could not be verified.');
   settings=cfg;assets=list.assets;blocked=false;$('music-enabled').checked=cfg.enabled;$('music-file-limit').value=cfg.max_file_bytes/1048576;$('music-track-limit').value=cfg.max_room_tracks;$('music-total-limit').value=cfg.max_total_bytes/1048576;
   status.textContent=`${cfg.enabled?'ON':'OFF'} · Saved revision ${cfg.revision}`;for(const el of root.querySelectorAll('input,button'))el.disabled=false;renderAssets();
  }catch(error){if(current()){status.textContent=error.message||'Unable to load shared music.';blocked=true;}}
  finally{busy=false;}
 };
 $('music-save').onclick=async()=>{
  if(busy||blocked||!settings||!current())return;
  const file=Number($('music-file-limit').value),tracks=Number($('music-track-limit').value),total=Number($('music-total-limit').value),enabled=$('music-enabled').checked;
  if(![file,tracks,total].every(Number.isInteger)||file<1||file>8||tracks<1||tracks>50||total<file||total>512){status.textContent='Choose valid size, room and storage limits.';return;}
  busy=true;freeze();
  const expected={p_enabled:enabled,p_revision:settings.revision,p_max_file_bytes:file*1048576,p_max_room_tracks:tracks,p_max_total_bytes:total*1048576};
  try{const result=await request('owner_room_shared_music_v1',expected);if(!current())return;if(!sameSharedMusicSettings(result,expected,expected.p_revision))throw Error('Saved settings could not be verified.');status.textContent=`Saved ${enabled?'ON':'OFF'} · revision ${result.revision}. Reload to inspect.`;blocked=true;}
  catch(error){if(current()){status.textContent=error.message||'Save outcome unverified. Reload before trying again.';blocked=true;}}
  finally{busy=false;}
 };
 $('music-refresh').onclick=load;await load();return {reload:load};
}
