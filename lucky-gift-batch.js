import { uploadPropMedia, validatePropMedia } from './props-media-upload.js?v=20261027';

const PREPARED_NAME = /^(.+)__(\d{6})__(100|200|300|400|500)__(\d{4,5})\.(gif|webp|png|jpg|jpeg)$/i;

function describe(file) {
  const entry = PREPARED_NAME.exec(file.name);
  if (!entry) throw new Error('Use the prepared gift filename with name, reference, price and duration.');
  const [, title, id, price, duration] = entry;
  if (title.length > 60 || Number(duration) < 1000 || Number(duration) > 30000) {
    throw new Error('Gift name or duration is outside its supported range.');
  }
  return { file, id, name: `Lucky ${title} (${id})`, price: Number(price), duration: Number(duration) };
}

async function thumbnail(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1,144/Math.max(bitmap.width,bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1,Math.round(bitmap.width*ratio));
    canvas.height = Math.max(1,Math.round(bitmap.height*ratio));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/webp',0.85));
    if (!blob || blob.type !== 'image/webp') throw new Error('Could not make the gift thumbnail.');
    return new File([blob],'gift-preview.webp',{type:blob.type});
  } finally { bitmap.close(); }
}

export function renderLuckyGiftBatch({root,client,rpc,isCurrent,toast}) {
  root.innerHTML = `<form class="card section">
    <h3>Import prepared Lucky gifts</h3>
    <p>Upload prepared images and GIFs at 100–500 coins. Each selected file becomes an active Lucky gift with the standard Lucky rules.</p>
    <label for="lucky-batch-files">Prepared gift files</label>
    <input id="lucky-batch-files" type="file" accept=".gif,.webp,.png,.jpg,.jpeg" multiple required>
    <button type="submit" class="primary">Import Lucky gifts</button>
    <p role="status" aria-live="polite"></p><ul></ul>
    </form>`;
  const form = root.querySelector('form');
  const input = form.querySelector('input');
  const button = form.querySelector('button');
  const status = form.querySelector('[role="status"]');
  const errors = form.querySelector('ul');
  const current = () => isCurrent() && form.isConnected;
  const uploaded = new Map();

  form.onsubmit=async event => {
    event.preventDefault();
    if (!current() || button.disabled) return;
    button.disabled=input.disabled=true;
    errors.replaceChildren();
    try {
      const items = Array.from(input.files,describe);
      if (!items.length || items.length > 100 || new Set(items.map(item=>item.id)).size!==items.length) {
        throw new Error('Select 1 to 100 files with distinct references.');
      }
      await Promise.all(items.map(item => validatePropMedia(item.file,'artwork')));
      if (!current()) return;
      const {data: existing,error} = await client.from('gift_catalog').select('name,category,coin_price,active,effect_asset_url').in('name',items.map(item=>item.name));
      if (error) throw error;
      const already = new Map(existing.map(row=>[row.name,row]));
      let saved=0, skipped=0, failed=0, offset=0;
      const progress=()=>{status.textContent=`${saved} added · ${skipped} already present · ${failed} failed · ${items.length} selected`;};
      progress();
      async function processItem(item) {
        const earlier=already.get(item.name);
        if (earlier) {
          if (earlier.category!=='lucky' || Number(earlier.coin_price)!==item.price || !earlier.active || !earlier.effect_asset_url) {
            throw new Error('An existing record has different settings. Review it in Gift catalogue.');
          }
          skipped++;
          return;
        }
        const preview=await thumbnail(item.file);
        const media=uploaded.get(item.id) || {};
        uploaded.set(item.id,media);
        media.artwork ??= await uploadPropMedia({client,file:item.file,slot:'artwork',isCurrent:current});
        media.poster ??= await uploadPropMedia({client,file:preview,slot:'poster',isCurrent:current});
        if (!current()) return;
        await rpc('owner_save_gift_v3',{p_gift:null,p_expected_version:null,p_values:{
          name:item.name,category:'lucky',effect_kind:'lucky',coin_price:item.price,diamond_value:0,
          asset_key:media.poster.url,effect_asset_url:media.artwork.url,sound_url:null,
          effect_duration_ms:item.duration,combo_quantities:[1,10,50,99],allow_custom_combo:true,
          custom_combo_max:999,sort_order:100,min_vip_level:0,active:true,featured:false,
        }});
        saved++;
      }
      async function worker() {
        while (current() && offset<items.length) {
          const item=items[offset++];
          try { await processItem(item); }
          catch(error) {
            failed++;
            if (current()) {
              const li=document.createElement('li');
              li.textContent=`${item.name} — ${error.message || 'Import failed'}`;
              errors.append(li);
            }
          }
          if (current()) progress();
        }
      }
      await Promise.all([worker(),worker(),worker(),worker()]);
      if (current()) toast(failed?'Lucky gift import finished with errors':'Lucky gift import saved',failed>0);
    } catch(error) {
      if (current()) status.textContent=error.message || 'Gift import could not start.';
    } finally {
      if (current()) button.disabled=input.disabled=false;
    }
  };
}
