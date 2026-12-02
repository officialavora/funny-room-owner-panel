const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function publicMedia(value, video = false) {
 if (typeof value !== 'string' || !value || value.length > 2000 || /\s/.test(value)) return '';
 try {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return '';
  if (/\/storage\/v1\/object\/(?:sign|authenticated)\//i.test(url.pathname)) return '';
  return !video || /\.mp4$/i.test(url.pathname) ? value : '';
 } catch {
  return '';
 }
}

function duration(value) {
 const ms = Number(value);
 return Number.isSafeInteger(ms) && ms >= 1000 && ms <= 30000 ? ms : null;
}

export function entryDraftFromGift(gift) {
 const video = publicMedia(gift?.effect_asset_url, true);
 if (!video || !uuid.test(gift.id || '')) return null;
 const poster = publicMedia(gift.asset_key);
 const ms = duration(gift.effect_duration_ms);
 return {
  code: 'gift_entry_' + gift.id.replaceAll('-', '').toLowerCase(),
  name: gift.name, kind: 'entry', tier: 'standard', asset_url: video,
  sound_url: publicMedia(gift.sound_url),
  visual: { ...(poster ? { poster_url: poster } : {}), ...(ms ? { duration_ms: ms } : {}) },
  price_exact: '', duration_days: 30, sort_order: 100, active: false, purchasable: false,
  reason: 'Reuse saved video from gift ' + gift.slug
 };
}

export function giftDraftFromEntry(entry) {
 const video = publicMedia(entry?.asset_url, true);
 if (!video || entry.kind !== 'entry' || entry.visual?.preview_owner_user_id != null) return null;
 return {
  name: entry.name, category: 'standard', effect_kind: 'video', effect_asset_url: video,
  asset_key: publicMedia(entry.visual?.poster_url), sound_url: publicMedia(entry.sound_url),
  effect_duration_ms: duration(entry.visual?.duration_ms) ?? '', coin_price: ''
 };
}

export function addReuseButton(form, label, action) {
 const button = form.ownerDocument.createElement('button');
 button.type = 'button';
 button.className = 'mini';
 button.textContent = label;
 button.onclick = action;
 form.querySelector('h3').after(button);
}

export function addReuseNotice(form, message) {
 const notice = form.ownerDocument.createElement('p');
 notice.className = 'muted';
 notice.textContent = message;
 form.querySelector('h3').after(notice);
}

export async function findGiftUsingVideo(client, url) {
 const { data, error } = await client.from('gift_catalog').select('*')
  .eq('effect_asset_url', url).order('active', { ascending: false }).order('id').limit(1);
 if (error) throw error;
 return data?.[0] ?? null;
}

export async function findEntryUsingVideo(client, rpc, draft) {
 const lookup = code => rpc('owner_load_props_v169', {p_search: code, p_kind: 'entry', p_offset: 0});
 const linked = (await lookup(draft.code)).items?.find(row => row.code === draft.code);
 if (linked) return linked;
 const {data, error} = await client.from('cosmetic_catalog').select('code')
  .eq('kind', 'entry').eq('asset_url', draft.asset_url).order('code').limit(1);
 if (error) throw error;
 const code = data?.[0]?.code;
 if (!code) return null;
 const record = (await lookup(code)).items?.find(row => row.code === code);
 if (!record) throw Error('An entry already uses this video. Search for ' + code + ' in My Props.');
 return record;
}
