import {activeEditLabel,catalogueWriteJournal,giftReceiptMatches} from './catalogue-save-guard.mjs?v=20261229-archive-receipt';
import {entryDraftFromGift, findGiftUsingVideo, addReuseButton, addReuseNotice} from './catalogue-video-reuse.mjs';
import {createGiftThumbnail,giftThumbnailSource} from './gift-thumbnail.js';
import {addMediaHistory} from './catalogue-media-history.js';
import {addSavedMediaDownloads} from './catalogue-media-download.js?v=20261224-private';
import {savedCatalogueBlob} from './catalogue-private-media.mjs?v=20261224-private';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function giftInteger(v,label,min=0,max=Number.MAX_SAFE_INTEGER){const text=String(v).trim();if(!/^\d+$/.test(text)||!Number.isSafeInteger(Number(text))||Number(text)<min||Number(text)>max)throw Error(label+' is outside its supported whole-number range');return Number(text)}
function https(value,label){const s=String(value||'').trim();if(!s)return null;const u=new URL(s);if(u.protocol!=='https:'||u.username||u.password||s.length>2000||/\s/.test(s))throw Error(label+' must be a public HTTPS URL');return s}
export function giftPayload(value,old={}){
 const max=giftInteger(value('custom_combo_max'),'Maximum combo',1,9999),combos=value('combo_quantities').split(',').map(x=>giftInteger(x,'Combo',1,max));
 if(!combos.length||combos.length>12||new Set(combos).size!==combos.length)throw Error('Use 1–12 unique combo quantities');
 const name=value('name').trim();if(!name)throw Error('Gift name required');
 return {...old,name,coin_price:giftInteger(value('coin_price'),'Coin price',1,10000000),diamond_value:giftInteger(value('diamond_value'),'Diamonds',0,10000000),category:value('category').trim(),asset_key:value('asset_key').trim(),effect_kind:value('effect_kind').trim(),effect_asset_url:https(value('effect_asset_url'),'Artwork'),sound_url:https(value('sound_url'),'Sound'),effect_duration_ms:giftInteger(value('effect_duration_ms'),'Duration milliseconds',1000,30000),combo_quantities:combos,custom_combo_max:max,allow_custom_combo:value('allow_custom_combo')==='true',active:value('active')==='true',featured:value('featured')==='true',sort_order:giftInteger(value('sort_order'),'Order'),min_vip_level:giftInteger(value('min_vip_level'),'Minimum VIP',0,100)};
}
const field=(name,title,value='',type='text')=>'<label>'+esc(title)+'</label><input name="'+name+'" type="'+type+'" value="'+esc(value)+'">';
const toggle=(name,title,value)=>'<label>'+esc(title)+'</label><select name="'+name+'"><option value="true" '+(value?'selected':'')+'>Yes</option><option value="false" '+(!value?'selected':'')+'>No</option></select>';
export async function showGiftControl({root,rpc,client,isCurrent,isMediaCurrent=isCurrent,toast,reuseAsEntry,videoDraft,makeThumbnail=createGiftThumbnail}){
 let rows=[],offset=0,search='',busy=false,revision=0;
 const safe=()=>isCurrent()&&root.isConnected;
 async function load(){const token=++revision;let query=client.from('gift_catalog').select('*').order('sort_order').order('id').range(offset,offset+99);if(search)query=query.ilike('name','%'+search.replace(/[%_]/g,'')+'%');const {data,error}=await query;if(error)throw error;if(!safe()||token!==revision)return;rows=data||[];render()}
 function render(){root.innerHTML='<div class="hero"><p class="kicker">GIFT CATALOGUE</p><h3>Original artwork, price & availability</h3><p>Active and archived gifts. Existing IDs, purchases and gift history are preserved. Financial outcomes remain server controlled.</p></div><div class="card section"><form id="giftSearch">'+field('search','Gift name',search)+'<button class="mini">Search</button></form><button class="mini" data-new>Add original gift</button><button class="mini" data-lucky-batch>Import Lucky gift batch</button><div class="table-wrap"><table><thead><tr><th>Name / stable slug</th><th>Category</th><th>Coins</th><th>Status</th><th></th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+esc(r.name)+'<small style="display:block">'+esc(r.slug)+'</small></td><td>'+esc(r.category)+'</td><td>'+esc(r.coin_price)+'</td><td>'+esc(r.active?'Active':'Archived')+'</td><td><button class="mini" data-edit="'+i+'">'+activeEditLabel(r.active)+'</button></td></tr>').join('')+'</tbody></table></div><button class="mini" data-prev '+(!offset?'disabled':'')+'>Previous</button><button class="mini" data-next '+(rows.length<100?'disabled':'')+'>Next</button></div><div id="giftEditor"></div>';
 if(client?.supabaseUrl==='https://supaxsiylqysvzutwjrw.supabase.co'){const button=document.createElement('button');button.className='mini';button.textContent='Copy approved Lucky gifts to Staging';root.querySelector('[data-lucky-batch]').after(button);button.onclick=async()=>{if(busy||!safe())return;const holder=root.querySelector('#giftEditor');try{const {renderLucky25Import}=await import('./lucky25-import.mjs?v=20261220-frozen25');if(!safe()||!holder.isConnected)return;renderLucky25Import({root:holder,client,isCurrent:safe,toast});holder.scrollIntoView({block:'start'});}catch(error){if(safe())toast(error.message,true);}};}
 root.querySelector('#giftSearch').onsubmit=e=>{e.preventDefault();if(busy||!safe())return;search=e.target.elements.search.value.trim();offset=0;load().catch(e=>safe()&&toast(e.message,true))};root.querySelector('[data-new]').onclick=()=>edit(null);root.querySelector('[data-lucky-batch]').onclick=async()=>{if(busy||!safe())return;const holder=root.querySelector('#giftEditor');try{const {renderLuckyGiftBatch}=await import('./lucky-gift-batch.js?v=20261203');if(!safe()||!holder.isConnected)return;renderLuckyGiftBatch({root:holder,client,rpc,isCurrent:safe,toast});holder.scrollIntoView({block:'start'});}catch(error){if(safe())toast(error.message,true);}};root.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(rows[Number(b.dataset.edit)]));root.querySelector('[data-prev]').onclick=()=>{if(busy||!safe())return;offset=Math.max(0,offset-100);load().catch(e=>safe()&&toast(e.message,true))};root.querySelector('[data-next]').onclick=()=>{if(busy||!safe())return;offset+=100;load().catch(e=>safe()&&toast(e.message,true))};
 }
 function edit(old,draft=null){if(busy||!safe())return;const r=old||{coin_price:1,diamond_value:0,category:'standard',asset_key:'',effect_kind:'standard',effect_duration_ms:4000,combo_quantities:[1,10,99],custom_combo_max:9999,active:false,featured:false,allow_custom_combo:true,sort_order:100,min_vip_level:0,...draft};const holder=root.querySelector('#giftEditor');holder.innerHTML='<form id="giftForm" class="card section"><h3>'+esc(old?'Edit '+r.name:'New gift draft')+'</h3>'+field('name','Name',r.name)+field('category','Category',r.category)+field('asset_key','Catalogue thumbnail HTTPS URL / bundled asset key',r.asset_key)+'<label>Upload catalogue thumbnail (optional)</label><input name="poster_file" type="file" accept="image/png,image/jpeg,image/webp"><p role="status" data-upload-status="poster"></p><label><input name="refresh_poster" type="checkbox"> Generate thumbnail from the saved video</label>'+field('effect_kind','Effect kind',r.effect_kind)+field('effect_asset_url','Original artwork / animation HTTPS URL',r.effect_asset_url)+mediaUploadField('artwork','Artwork / animation file','image/png,image/jpeg,image/webp,image/gif,video/mp4')+field('sound_url','Sound HTTPS URL',r.sound_url)+mediaUploadField('sound','Sound file','audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/wav,audio/x-m4a,audio/x-wav')+'<label><input name="video_embedded_sound" type="checkbox" '+(!r.sound_url&&/[.]mp4(?:[?#]|$)/i.test(r.effect_asset_url||'')?'checked':'')+'>Use video’s own sound</label><p>Choose a file, then Save. Separate sound is optional.</p>'+field('coin_price','Coin price',r.coin_price,'number')+field('diamond_value','Diamond value',r.diamond_value,'number')+field('effect_duration_ms','Effect duration milliseconds (1000–30000)',r.effect_duration_ms,'number')+field('combo_quantities','Combo quantities, comma separated',(r.combo_quantities||[1]).join(','))+field('custom_combo_max','Maximum combo',r.custom_combo_max,'number')+field('sort_order','Order',r.sort_order,'number')+field('min_vip_level','Minimum VIP',r.min_vip_level,'number')+toggle('allow_custom_combo','Allow custom combo',r.allow_custom_combo)+toggle('active','Active (No archives, Yes restores)',r.active)+toggle('featured','Featured',r.featured)+'<button class="primary">Save with version check</button><p>Stable slug and ID cannot be changed. Conflicts require reopening the latest record. Server audit records the actor and before/after values.</p></form>';const form=holder.querySelector('form');wireMediaUploads(form);
 const entryDraft=reuseAsEntry&&entryDraftFromGift(old);
 if(entryDraft)addReuseButton(form,'Use video as Room Entry',()=>{if(!busy&&safe())reuseAsEntry(entryDraft)});
 if(draft)addReuseNotice(form,'Review the gift price, animation length and availability. Save the gift first, then archive the source entry in My Props if you want to move it.');addSavedMediaDownloads(form,old,[['asset_key','icon'],['effect_asset_url','animation'],['sound_url','sound']],toast,{client,isCurrent:safe,isMediaCurrent:()=>safe()&&isMediaCurrent()});addMediaHistory(form,old,{client,toast,action:'gift.catalog.save_v3',target:'gift',id:old?.id,fields:['asset_key','effect_kind','effect_asset_url','sound_url'],fileFields:['artwork_file','sound_file','poster_file']});form.onsubmit=async e=>{e.preventDefault();if(busy||!safe())return;const value=n=>form.elements.namedItem(n).value;let payload;try{payload=giftPayload(value,r)}catch(e){return toast(e.message,true)}busy=true;const unlock=lockForm(form);try{const journal=await catalogueWriteJournal({client,isCurrent:safe}),saveKey=old?.id||'new';journal.assertAvailable('gift',saveKey);await prepareFormMedia(form,r);if(!safe()||!form.isConnected)return;payload=giftPayload(value,r);
 if(draft&&await findGiftUsingVideo(client,payload.effect_asset_url))throw Error('A gift already uses this video. Reopen Use video as Gift to review it.');
 if(!safe()||!form.isConnected)return;
 await journal.run('gift',saveKey,()=>rpc('owner_save_gift_v3',{p_gift:old?.id||null,p_values:payload,p_expected_version:old?.policy_version??null}),receipt=>giftReceiptMatches(receipt,payload,old));if(!safe())return;toast('Gift saved with server audit');await load()}catch(e){if(safe())toast(e.message,true)}finally{busy=false;if(safe()&&form.isConnected)unlock()}};holder.scrollIntoView({block:'start'});
 }
 function mediaUploadField(slot,title,accept){return '<div class="section"><label for="catalogue-'+slot+'-file">'+(slot==='artwork'?'Upload video / image':'Upload sound (optional)')+'</label><input id="catalogue-'+slot+'-file" name="'+slot+'_file" type="file" accept="'+accept+'"><p role="status" aria-live="polite" data-upload-status="'+slot+'"></p></div>';}
 function lockForm(form){const fields=[...form.querySelectorAll('input,select,textarea,button')].map(el=>[el,el.disabled]);fields.forEach(([el])=>{el.disabled=true});return()=>fields.forEach(([el,disabled])=>{el.disabled=disabled});}
 function wireMediaUploads(form){
  const art=form.elements.namedItem('artwork_file'),sound=form.elements.namedItem('sound_file');
  const note=slot=>form.querySelector('[data-upload-status="'+slot+'"]');
  art.onchange=()=>{const file=art.files?.[0];note('artwork').textContent=file?'Selected. Save will upload and apply this file.':'';if(file&&/\.mp4$/i.test(file.name)&&!sound.files?.length){form.elements.namedItem('video_embedded_sound').checked=true;note('sound').textContent="Video's own sound selected. A separate soundtrack is optional.";}};
  sound.onchange=()=>{if(sound.files?.length){form.elements.namedItem('video_embedded_sound').checked=false;note('sound').textContent='Separate soundtrack selected. Save will upload and apply it.';}};
  form.elements.namedItem('sound_url').oninput=()=>{form.elements.namedItem('video_embedded_sound').checked=false;};
 }
 async function prepareFormMedia(form,original){
  const current=()=>safe()&&form.isConnected;
  const art=form.elements.namedItem('artwork_file'),sound=form.elements.namedItem('sound_file');if(!art||!sound)return;const artFile=art.files?.[0],soundFile=sound.files?.[0];
  const asset=form.elements.namedItem('effect_asset_url'),soundURL=form.elements.namedItem('sound_url'),embedded=form.elements.namedItem('video_embedded_sound').checked&&!soundFile;
  const poster=form.elements.namedItem('poster_file');
  const assetKey=form.elements.namedItem('asset_key');
  const posterStatus=form.querySelector('[data-upload-status="poster"]');
  const source=giftThumbnailSource({file:artFile,videoUrl:asset.value,assetKey:assetKey.value,originalAssetKey:original.asset_key,originalVideoUrl:original.effect_asset_url,regenerate:form.elements.namedItem('refresh_poster').checked});
  let posterFile=poster.files?.[0];
  if(!posterFile&&source){
   posterStatus.textContent='Extracting a frame from the gift video…';
   try{const media=typeof source==='string'&&client?await savedCatalogueBlob(source,client,()=>current()&&isMediaCurrent()):null;posterFile=await makeThumbnail(media||source);}
   catch(error){posterStatus.textContent='Choose a JPG, PNG or WebP thumbnail and save again.';throw error;}
  }
  if(artFile||soundFile||posterFile){
   if(!client)throw Error('Upload unavailable. Reload the panel.');
   const {uploadPropMedia,validatePropMedia}=await import('./props-media-upload.js?v=20261224-private');
   if(artFile)await validatePropMedia(artFile,'artwork');if(soundFile)await validatePropMedia(soundFile,'sound');if(posterFile)await validatePropMedia(posterFile,'poster');
   if(!current())throw Error('Editor changed; reopen this item.');
   for(const [slot,file,input,target] of [['artwork',artFile,art,asset],['sound',soundFile,sound,soundURL],['poster',posterFile,poster,assetKey]]){
    if(!file)continue;const status=form.querySelector('[data-upload-status="'+slot+'"]');status.textContent='Uploading…';
    try{const result=await uploadPropMedia({client,file,slot,isCurrent:current});if(!current())throw Error('Editor changed; reopen this item.');target.value=result.url;if(slot==='artwork'){const effect=form.elements.namedItem('effect_kind');if(/\.mp4$/i.test(file.name))effect.value='video';else if(effect.value==='video')effect.value='standard';}input.value='';status.textContent='Uploaded; saving catalogue changes…';}
    catch(error){if(current())status.textContent=error.message;throw error;}
   }
  }
  if(embedded&&/\.mp4(?:[?#]|$)/i.test(asset.value))soundURL.value='';
 }
 await load();
 if(videoDraft&&safe()){
  const existing=await findGiftUsingVideo(client,videoDraft.effect_asset_url);
  if(!safe())return;
  if(existing)toast('An existing gift already uses this video.');
  edit(existing,existing?null:videoDraft);
 }
}

