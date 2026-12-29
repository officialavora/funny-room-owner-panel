import {validateChairModeItem} from './chair-mode-catalogue.mjs?v=20261229-chair-mode';
import {activeEditLabel,catalogueWriteJournal,propReceiptMatches,setReceiptMatches,setReadbackMatches} from './catalogue-save-guard.mjs?v=20261229-archive-receipt';
import {giftDraftFromEntry, findEntryUsingVideo, addReuseButton, addReuseNotice} from './catalogue-video-reuse.mjs';
import {createGiftThumbnail,giftThumbnailSource} from './gift-thumbnail.js';
import {addMediaHistory} from './catalogue-media-history.js';
import {addSavedMediaDownloads} from './catalogue-media-download.js?v=20261224-private';
import {savedCatalogueBlob,addSavedEntryPreview} from './catalogue-private-media.mjs?v=20261224-private';
export const KINDS=['frame','entry','bubble','badge','medal','room_frame','room_theme','nameplate','noble','emoji_pack','gift_theme'];
export const CATEGORIES=['normal','room','family','agency','rocket','birthday','noble','official','role','vip','svip','cp','recharge','sender','bestie','brother','sister','mentor'];
const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
export function integer(v,label){if(!/^\d+$/.test(String(v).trim())||!Number.isSafeInteger(Number(v)))throw Error(label+' must be a supported whole number');return Number(v)}
export function itemPayload(form,old=null){
 const value=n=>form.elements.namedItem(n).value;
 const visual=JSON.parse(value('visual')||'{}');if(!visual||Array.isArray(visual)||typeof visual!=='object')throw Error('Visual settings must be a JSON object');
 return validateChairModeItem({code:old?.code||value('code').trim(),name:value('name').trim(),kind:old?.kind||value('kind'),tier:value('tier'),visual,asset_url:value('asset_url').trim()||null,sound_url:value('sound_url').trim()||null,sound_key:value('sound_key').trim()||null,price_coins:integer(value('price_coins'),'Price'),duration_days:integer(value('duration_days'),'Duration'),sort_order:integer(value('sort_order'),'Order'),purchasable:value('purchasable')==='true',active:value('active')==='true'});
}
const select=(name,values,current)=>'<select name="'+name+'">'+values.map(v=>'<option '+(String(v)===String(current)?'selected ':'')+'value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select>';
const input=(name,value='',type='text',readonly=false)=>'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(readonly?'readonly':'')+'>';
const label=(title,field)=>'<label>'+esc(title)+'</label>'+field;
export async function showPropsControl({root,rpc,client,isCurrent,isMediaCurrent=isCurrent,toast,reuseAsGift,videoDraft,makeThumbnail=createGiftThumbnail,environment,grantStorage,isFounder=false}){
 let offset=0,items=[],sets=[],busy=false,request=0,search='',kind='';
 const safe=()=>isCurrent()&&root.isConnected;
 async function load(){const token=++request;const data=await rpc('owner_load_props_v169',{p_search:search,p_kind:kind,p_offset:offset});if(!safe()||token!==request)return;items=data.items||[];sets=data.sets||[];render()}
 function render(){
 root.innerHTML='<div class="hero"><p class="kicker">MY PROPS CONTROL</p><h3>Catalogue & matching sets</h3><p>Upload artwork and optional sound for frames, entries, emoji packs and other props; choose files, then Save. Edit price, duration and availability. Archive hides future availability; existing grants and purchase history are retained. Set category controls catalogue placement; automatic rewards are separate rules.</p></div><div class="card section"><form id="propSearch">'+input('search',search)+select('kind',['',...KINDS],kind)+'<button class="mini">Search</button></form><div class="actions"><button class="mini" data-new-item>Add prop</button><button class="mini" data-new-set>Add matching set</button></div><div class="table-wrap"><table><thead><tr><th>Prop</th><th>Kind / tier</th><th>Price / days</th><th>Status</th><th></th></tr></thead><tbody>'+items.map((r,i)=>'<tr><td>'+esc(r.name)+'<small style="display:block">'+esc(r.code)+'</small></td><td>'+esc(r.kind)+' / '+esc(r.tier)+'</td><td>'+esc(r.price_exact??r.price_coins??0)+' / '+esc(r.duration_days)+'</td><td>'+esc(r.active?'Active':'Archived')+' · '+esc(r.purchasable?'Sale':'Grant only')+'</td><td><button class="mini" data-edit-item="'+i+'">'+activeEditLabel(r.active)+'</button></td></tr>').join('')+'</tbody></table></div><div class="actions"><button class="mini" data-prev '+(offset===0?'disabled':'')+'>Previous</button><button class="mini" data-next '+(items.length<100?'disabled':'')+'>Next</button></div></div><div class="card section"><h3>Matching sets</h3><div class="table-wrap"><table><thead><tr><th>Set</th><th>Category</th><th>Items / status</th><th></th></tr></thead><tbody>'+sets.map((r,i)=>'<tr><td>'+esc(r.set.name)+'<small style="display:block">'+esc(r.set.code)+'</small></td><td>'+esc(r.set.category)+'</td><td>'+r.items.length+' / '+esc(r.set.active?'Active':'Archived')+'</td><td><button class="mini" data-edit-set="'+i+'">'+activeEditLabel(r.set.active,'membership / category')+'</button><button class="mini" data-grant-set="'+i+'">Grant matching set</button></td></tr>').join('')+'</tbody></table></div></div><div id="propVisibility"></div><div id="propEditor"></div>';
 root.querySelector('#propSearch').onsubmit=e=>{e.preventDefault();search=e.target.elements.search.value.trim();kind=e.target.elements.kind.value;offset=0;load().catch(e=>safe()&&toast(e.message,true))};
 if(isFounder){const d=root.ownerDocument,b=d.createElement('button');b.type='button';b.className='mini';b.textContent='Chair Modes · price & days';b.setAttribute('data-chair-modes','');b.onclick=()=>{if(busy||!safe())return;search='chair_mode_v2_';kind='room_theme';offset=0;load().catch(e=>safe()&&toast(e.message,true))};root.querySelector('[data-new-item]').parentElement.append(b);const n=d.createElement('p');n.className='muted';n.textContent='Bedroom, Couple, Dinner and Royal use these catalogue prices, durations and sale switches. Edit each existing prop; purchases and expiry use the normal Store ledger and grants. Changing price or days applies to future purchases. Existing paid expiry is preserved.';root.querySelector('#propEditor').before(n);}
 root.querySelector('[data-new-item]').onclick=()=>editItem(null);root.querySelector('[data-new-set]').onclick=()=>editSet(null);
 if(isFounder){const waveButton=root.ownerDocument.createElement('button');waveButton.type='button';waveButton.className='mini';waveButton.textContent='SVIP Mic Wave';waveButton.onclick=()=>void openWave(1);root.querySelector('[data-new-item]').parentElement.append(waveButton);}
 if(isFounder){const d=root.ownerDocument,s=d.createElement('section');s.className='card section';const h=d.createElement('h3');h.textContent='SVIP 1–10 · reward matching sets';s.append(h);const row=d.createElement('div');row.className='actions';s.append(row);for(let tier=1;tier<=10;tier++){const r=sets.find(x=>x?.set?.code==='ai142_svip_'+tier),b=d.createElement('button');b.type='button';b.className='mini';b.textContent='SVIP '+tier+(r?' · Edit rewards':' · Unavailable');b.disabled=!r;b.onclick=()=>{if(!busy&&safe()&&r)editSet(r)};row.append(b)}root.querySelector('#propEditor').before(s);}
 root.querySelectorAll('[data-edit-item]').forEach(b=>b.onclick=()=>{const item=items[Number(b.dataset.editItem)];if(item?.kind==='mic_wave'){if(isFounder)void openWave(Number(item.code.split('_').pop()));return;}editItem(item);});root.querySelectorAll('[data-edit-set]').forEach(b=>b.onclick=()=>editSet(sets[Number(b.dataset.editSet)]));
 root.querySelectorAll('[data-grant-set]').forEach(b=>b.onclick=async()=>{if(busy||!safe())return;const row=sets[Number(b.dataset.grantSet)];if(!row?.set)return;try{const {showManualSetGrant}=await import('./manual-set-grant.js?v=20261213');if(safe())await showManualSetGrant({client,document:root.ownerDocument,set:row.set,environment,storage:grantStorage,isCurrent:safe});}catch(e){if(safe())toast('Set grant control unavailable.',true);}});
 root.querySelector('[data-prev]').onclick=()=>{offset=Math.max(0,offset-100);load().catch(e=>safe()&&toast(e.message,true))};root.querySelector('[data-next]').onclick=()=>{offset+=100;load().catch(e=>safe()&&toast(e.message,true))};
 const controlsRoot=root.querySelector('#propVisibility');if(controlsRoot)import('./prop-visibility.js?v=20261009').then(({showPropVisibility})=>safe()&&controlsRoot.isConnected&&showPropVisibility({root:controlsRoot,rpc,isCurrent:()=>safe()&&controlsRoot.isConnected,toast,kinds:KINDS})).catch(e=>safe()&&toast(e.message,true));
 }
 async function openWave(tier){if(!isFounder||busy||!safe())return;try{const {showSvipMicWaveControls}=await import('./owner-svip-mic-wave.mjs?v=20261223-mic-wave');if(safe())await showSvipMicWaveControls({client,document:root.ownerDocument,isCurrent:safe,environment,tier});}catch(e){if(safe())toast('SVIP Mic Wave control unavailable.',true);}}
 function editItem(old,draft=null){
 if(busy||!safe())return;
 const r=old||{kind:'frame',tier:'standard',visual:{},duration_days:30,sort_order:100,price_exact:'0',active:true,purchasable:false,...draft};
 const editor=root.querySelector('#propEditor');
 editor.innerHTML='<form class="card section" id="itemForm"><h3>'+esc(old?'Edit prop':'Add prop')+'</h3>'+label('Stable code',input('code',r.code,'text',!!old))+label('Name',input('name',r.name))+label('Kind',old?input('kind',r.kind,'text',true):select('kind',KINDS,r.kind))+label('Tier',select('tier',['standard','premium','vip','official'],r.tier))+label('Original artwork HTTPS URL',input('asset_url',r.asset_url))+mediaUploadField('artwork','Artwork / video file','image/png,image/jpeg,image/webp,image/gif,video/mp4')+'<div data-entry-poster><label>Upload entry cover (optional)</label><input name="poster_file" type="file" accept="image/png,image/jpeg,image/webp"><p role="status" data-upload-status="poster"></p><label><input name="refresh_poster" type="checkbox"> Generate cover from the saved entry video</label></div>'+label('Original sound HTTPS URL',input('sound_url',r.sound_url))+mediaUploadField('sound','Sound file','audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/wav,audio/x-m4a,audio/x-wav')+'<label><input name="video_embedded_sound" type="checkbox" '+(!r.sound_url&&/[.]mp4(?:[?#]|$)/i.test(r.asset_url||'')?'checked':'')+'>Use video’s own sound</label><p>Choose a file, then Save. Separate sound is optional.</p>'+label('Bundled sound key',input('sound_key',r.sound_key))+label('Visual JSON (preserve existing artwork / set metadata)','<textarea name="visual" rows="8" style="width:100%">'+esc(JSON.stringify(r.visual||{},null,2))+'</textarea>')+label('Coin price',input('price_coins',r.price_exact??r.price_coins??0,'number'))+label('Duration in days',input('duration_days',r.duration_days,'number'))+label('Order',input('sort_order',r.sort_order,'number'))+label('Available for sale',select('purchasable',['false','true'],r.purchasable))+label('Active (false archives, true restores)',select('active',['true','false'],r.active))+label('Required audit reason',input('reason'))+'<button class="primary" type="submit">Save prop</button><p>Existing code and kind are fixed to preserve purchases. To replace a kind, archive this item and create a new code.</p></form>';
 const form=editor.querySelector('form');wireMediaUploads(form);
 if(draft)form.elements.namedItem('reason').value=draft.reason;
 const giftDraft=reuseAsGift&&giftDraftFromEntry(old);
 if(giftDraft)addReuseButton(form,'Use video as Gift',()=>{if(!busy&&safe())reuseAsGift(giftDraft)});
 if(draft)addReuseNotice(form,'Review the entry price, duration and availability. Save the entry first, then archive the source gift in Gift Catalogue if you want to move it.');
 if(isFounder&&old?.kind==='entry'&&/^https:\/\/[^\s]+\.mp4(?:[?#].*)?$/i.test(old.asset_url||'')){
  addSavedEntryPreview(form,old.asset_url,{client,isCurrent:()=>isFounder&&safe()&&isMediaCurrent(),toast});
 }if(isFounder)addSavedMediaDownloads(form,old,[['asset_url','artwork'],['sound_url','sound']],toast,{client,isCurrent:safe,isMediaCurrent:()=>safe()&&isMediaCurrent()});addMediaHistory(form,old,{client,toast,action:'catalog.prop_saved_v169',target:'cosmetic',id:old?.code,fields:['asset_url','sound_url','sound_key'],fileFields:['artwork_file','sound_file','poster_file']});form.onsubmit=e=>{e.preventDefault();return submit(form,async(journal)=>{
 const payload=itemPayload(form,old);
 if(draft&&payload.kind==='entry'&&await findEntryUsingVideo(client,rpc,payload))throw Error('An entry already uses this video. Reopen Use video as Room Entry to review it.');
 if(!safe()||!form.isConnected)return;
 return journal.run('prop',payload.code,()=>rpc('owner_save_prop_v169',{p_item:payload,p_revision:old?.revision||null,p_reason:form.elements.reason.value.trim()}),receipt=>propReceiptMatches(receipt,payload));
 },old)};editor.scrollIntoView({block:'start'});
 }
 function editSet(old){
 const r=old?.set||{category:'normal',active:false,official:false,sort_order:0};
 const editor=root.querySelector('#propEditor');
 editor.innerHTML='<form class="card section" id="setForm"><h3>Matching set</h3>'+label('Stable set code',input('code',r.code,'text',!!old))+label('Name',input('name',r.name))+label('Placement category',select('category',CATEGORIES,r.category))+label('Official protection',select('official',['false','true'],r.official))+label('Active (false archives, true restores)',select('active',['false','true'],r.active))+label('Order',input('sort_order',r.sort_order,'number'))+label('Item codes, one per line','<textarea name="items" rows="11" style="width:100%">'+esc((old?.items||[]).join('\n'))+'</textarea>')+label('Required audit reason',input('reason'))+'<button class="primary" type="submit">Save set</button><p>An active set needs all nine My Props kinds. Create its items first, then paste their codes. SVIP Mic Wave is managed separately and is not a matching-set item. Archive preserves existing grants. Official items cannot be sold.</p></form>';
 const form=editor.querySelector('form');if(isFounder&&/^ai142_svip_(?:[1-9]|10)$/.test(old?.set?.code||''))wireSvipRewardPicker(form);form.onsubmit=e=>{e.preventDefault();return submit(form,async(journal)=>{const args={p_set:{code:old?.set.code||form.elements.code.value.trim(),name:form.elements.name.value.trim(),category:form.elements.category.value,official:form.elements.official.value==='true',active:form.elements.active.value==='true',sort_order:integer(form.elements.sort_order.value,'Order')},p_items:form.elements.items.value.split(/\s+/).filter(Boolean),p_revision:old?.revision||null,p_reason:form.elements.reason.value.trim()};return journal.run('set',args.p_set.code,()=>rpc('owner_save_prop_set_v169',args),async receipt=>{if(!setReceiptMatches(receipt,args.p_set)||!safe())return false;const observed=await rpc('owner_load_props_v169',{p_search:args.p_set.code,p_kind:'',p_offset:0});return setReadbackMatches(observed?.sets?.find(r=>r?.set?.code===args.p_set.code),args.p_set,args.p_items);})})};editor.scrollIntoView({block:'start'});
 }
 function wireSvipRewardPicker(form){
 const d=form.ownerDocument,E=(tag,t='')=>{const n=d.createElement(tag);n.textContent=t;return n},area=E('fieldset'),q=E('input'),searchBtn=E('button','Search gallery'),chosen=E('select'),target=E('select'),apply=E('button','Add / replace in draft'),remove=E('button','Remove selected from draft'),status=E('p');
 let seq=0,found=[];const list=()=>form.elements.items.value.split(/\s+/).filter(Boolean),active=()=>isFounder&&safe()&&form.isConnected&&!busy,targets=()=>{const keep=target.value;target.replaceChildren();const a=E('option','Add new item');a.value='';target.append(a);for(const code of list()){const o=E('option',code);o.value=code;target.append(o)}if(list().includes(keep))target.value=keep},setDraft=codes=>{form.elements.items.value=codes.join('\n');targets();status.textContent='Draft only. Existing Save set applies after review.'};
 q.type='search';q.placeholder='Artwork name or code';q.setAttribute('aria-label','Search artwork');chosen.setAttribute('aria-label','Choose existing artwork');target.setAttribute('aria-label','Replace or remove existing artwork');status.setAttribute('role','status');for(const b of [searchBtn,apply,remove])b.type='button';area.append(E('legend','Choose existing gallery artwork'),q,searchBtn,chosen,target,apply,remove,status);form.querySelector('button[type=submit]').before(area);targets();form.elements.items.addEventListener('input',()=>{seq++;targets()});
 searchBtn.onclick=async()=>{const req=++seq;if(!active())return;found=[];chosen.replaceChildren();try{const r=await rpc('owner_load_props_v169',{p_search:q.value.trim(),p_kind:'',p_offset:0});if(req!==seq||!active())return;found=(Array.isArray(r?.items)?r.items:[]).filter(x=>x?.active===true&&KINDS.includes(x.kind)&&typeof x.code==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(x.code));for(const x of found){const o=E('option',x.kind+' · '+x.name+' · '+x.code);o.value=x.code;chosen.append(o)}status.textContent=found.length?'Choose artwork and optional existing row to replace.':'No active matching artwork.'}catch(e){if(req===seq&&active())status.textContent='Gallery search unavailable'}};
 apply.onclick=async()=>{if(!active())return;const req=++seq,code=chosen.value,oldCode=target.value,x=found.find(v=>v.code===code),current=list();if(!x||current.includes(code)){status.textContent='Choose a different existing gallery item.';return}if(oldCode){if(!current.includes(oldCode))return;try{const r=await rpc('owner_load_props_v169',{p_search:oldCode,p_kind:'',p_offset:0}),prev=r?.items?.find(v=>v.code===oldCode);if(req!==seq||!active()||list().join('\n')!==current.join('\n'))return;if(!prev||prev.kind!==x.kind){status.textContent='Replace only the same artwork kind.';return}}catch{if(req===seq&&active())status.textContent='Could not verify existing artwork kind.';return}setDraft(current.map(v=>v===oldCode?code:v))}else setDraft([...current,code])};
 remove.onclick=()=>{if(!active()||!target.value)return;seq++;setDraft(list().filter(v=>v!==target.value))};
 }
 function mediaUploadField(slot,title,accept){return '<div class="section"><label for="catalogue-'+slot+'-file">'+(slot==='artwork'?'Upload video / image':'Upload sound (optional)')+'</label><input id="catalogue-'+slot+'-file" name="'+slot+'_file" type="file" accept="'+accept+'"><p role="status" aria-live="polite" data-upload-status="'+slot+'"></p></div>';}
 function lockForm(form){const fields=[...form.querySelectorAll('input,select,textarea,button')].map(el=>[el,el.disabled]);fields.forEach(([el])=>{el.disabled=true});return()=>fields.forEach(([el,disabled])=>{el.disabled=disabled});}
 function wireMediaUploads(form){
  const art=form.elements.namedItem('artwork_file'),sound=form.elements.namedItem('sound_file');
  const kindField=form.elements.namedItem('kind'),embeddedField=form.elements.namedItem('video_embedded_sound');
  const updateMediaKind=()=>{const video=kindField.value==='entry';art.accept='image/png,image/jpeg,image/webp,image/gif'+(video?',video/mp4':'');form.querySelector('label[for="catalogue-artwork-file"]').textContent=video?'Upload video / image':'Upload image / GIF';embeddedField.disabled=!video;embeddedField.closest('label').hidden=!video;embeddedField.closest('label').style.display=video?'':'none';if(!video)embeddedField.checked=false;form.querySelector('[data-entry-poster]').hidden=!video;};
  kindField.onchange=updateMediaKind;updateMediaKind();
  const note=slot=>form.querySelector('[data-upload-status="'+slot+'"]');
  art.onchange=()=>{const file=art.files?.[0];note('artwork').textContent=file?'Selected. Save will upload and apply this file.':'';if(file&&/\.mp4$/i.test(file.name)&&!sound.files?.length){form.elements.namedItem('video_embedded_sound').checked=true;note('sound').textContent="Video's own sound selected. A separate soundtrack is optional.";}};
  sound.onchange=()=>{if(sound.files?.length){form.elements.namedItem('video_embedded_sound').checked=false;note('sound').textContent='Separate soundtrack selected. Save will upload and apply it.';}};
  form.elements.namedItem('sound_url').oninput=()=>{form.elements.namedItem('video_embedded_sound').checked=false;};
 }
 async function prepareFormMedia(form,old){
  const current=()=>safe()&&form.isConnected;
  const art=form.elements.namedItem('artwork_file'),sound=form.elements.namedItem('sound_file');if(!art||!sound)return;const artFile=art.files?.[0],soundFile=sound.files?.[0];
  const asset=form.elements.namedItem('asset_url'),soundURL=form.elements.namedItem('sound_url'),embedded=form.elements.namedItem('video_embedded_sound').checked&&!soundFile;
  const kind=form.elements.namedItem('kind').value;
  if(artFile&&kind!=='entry'&&/[.]mp4$/i.test(artFile.name))throw Error('This prop uses images and GIFs. Use an image or GIF for its artwork.');
  const poster=form.elements.namedItem('poster_file'),visualInput=form.elements.namedItem('visual');
  const visual=JSON.parse(visualInput.value||'{}');
  const posterStatus=form.querySelector('[data-upload-status="poster"]');
  let posterFile=kind==='entry'?poster.files?.[0]:null;
  const source=kind==='entry'?giftThumbnailSource({file:artFile,videoUrl:asset.value,assetKey:visual.poster_url,
   originalAssetKey:old?.visual?.poster_url,originalVideoUrl:old?.asset_url,regenerate:form.elements.namedItem('refresh_poster').checked}):null;
  if(!posterFile&&source){
   posterStatus.textContent='Extracting an entry cover…';
   try{const media=typeof source==='string'&&client?await savedCatalogueBlob(source,client,()=>current()&&isMediaCurrent()):null;posterFile=await makeThumbnail(media||source);}
   catch(error){posterStatus.textContent='Choose a JPG, PNG or WebP entry cover and save again.';throw error;}
  }
  if(artFile||soundFile||posterFile){
   if(!client)throw Error('Upload unavailable. Reload the panel.');
   const {uploadPropMedia,validatePropMedia}=await import('./props-media-upload.js?v=20261224-private');
   if(artFile)await validatePropMedia(artFile,'artwork');if(soundFile)await validatePropMedia(soundFile,'sound');if(posterFile)await validatePropMedia(posterFile,'poster');
   if(!current())throw Error('Editor changed; reopen this item.');
   for(const [slot,file,input,target] of [['artwork',artFile,art,asset],['sound',soundFile,sound,soundURL],['poster',posterFile,poster,null]]){
    if(!file)continue;const status=form.querySelector('[data-upload-status="'+slot+'"]');status.textContent='Uploading…';
    try{const result=await uploadPropMedia({client,file,slot,isCurrent:current});if(!current())throw Error('Editor changed; reopen this item.');if(slot==='poster')visualInput.value=JSON.stringify({...visual,poster_url:result.url},null,2);else target.value=result.url;input.value='';status.textContent='Uploaded; saving catalogue changes…';}
    catch(error){if(current())status.textContent=error.message;throw error;}
   }
  }
  if(embedded&&/\.mp4(?:[?#]|$)/i.test(asset.value))soundURL.value='';
 }
 async function submit(form,action,old=null){if(busy||!safe())return;busy=true;const unlock=lockForm(form);try{const journal=await catalogueWriteJournal({client,isCurrent:safe});if(form.id==='itemForm'){const payload=itemPayload(form,old);journal.assertAvailable('prop',payload.code);if(!form.elements.reason.value.trim())throw Error('Audit reason required');}else journal.assertAvailable('set',form.elements.code.value.trim());await prepareFormMedia(form,old);if(!safe()||!form.isConnected)return;await action(journal);if(!safe())return;toast('Saved with audit history');await load()}catch(e){if(safe())toast(e.message,true)}finally{busy=false;if(safe()&&form.isConnected)unlock()}}
 await load();
 if(videoDraft&&safe()){
  const existing=await findEntryUsingVideo(client,rpc,videoDraft);
  if(!safe())return;
  if(existing)toast('An existing room entry already uses this video.');
  editItem(existing,existing?null:videoDraft);
 }
}


