// DRAFT — panel master switches (1 Jan 2027). NOT wired into app.js/index.html.
// Live ON nahi, main/production/server ko haath nahi. Sirf naksha + taiyaar code.
//
// Masla jo ye hal karta hai:
// App (funny-room src/runtimeConfig.js) feature_flags se 17 core switches padhta
// hai, lekin panel runtime-controls.js sirf 4 keys badal sakta hai
// (room_rocket, lucky_gifts, popular_country_room_counts, owner_center_entry).
// audio_rooms / video_live / payments_live jaise switches panel se badalne ka
// raasta hi nahi — isiliye har chhoti cheez par build/OTA ki naubat aati hai.
//
// Design (bina build/OTA/APK ke panel se sab):
// 1. Panel -> Supabase RPC owner_save_web_runtime_control_v4 (naya, server par
//    alag approval se lagega; v3 wala purana 4-key wala waisa hi rahega).
// 2. Server feature_flags row badalta hai: {key, enabled, config, updated_at}.
// 3. App pehle se har ~5 minute + app foreground par feature_flags dobara
//    padhta hai (runtimeConfig.js CACHE_TTL). Switch badla -> agle refresh par
//    app ko pata, koi build nahi.
// 4. Voice company bhi isi raaste: voice_provider_ready.config.provider =
//    'agora' | 'cloudflare' | 'tencent' | 'zegocloud', config.fallback = order.
//    Minute khatm hon to panel se provider badlo; app agle room-join par nayi
//    company ka token server broker se lega.
//    SHART (sach): bina build switch tabhi jab us company ka SDK/plugin app
//    build mein PEHLE SE bundled ho. Nayi company ka native SDK pehli baar
//    jodna = ek build lazmi. Isiliye saari companies ke plugin ek hi build
//    mein pehle se rakho, phir switch hamesha panel se.
// 5. Fail-closed: jawab verify na ho to kuch ON nahi hota; purani haalat rehti
//    hai. Secret kabhi panel/app code mein nahi — token sirf server broker se.
import {providers} from './provider-registry.mjs';

// App ke CORE_KEYS (src/runtimeConfig.js) + panel ke maujooda 4 keys, ek jagah.
// group = panel mein kis hisse mein dikhega. danger = ON karne se pehle doosri
// tasdeeq (paisa / live awaaz) — panel UI is par confirm maangega.
export const MASTER_SWITCHES = Object.freeze([
  // Voice / video — company switch ke saath
  {key:'voice_provider_ready', group:'voice', label:'Voice company ready (master)', danger:true},
  {key:'audio_rooms', group:'voice', label:'Audio rooms', danger:true},
  {key:'audio_pk', group:'voice', label:'Audio PK', danger:true},
  {key:'video_live', group:'voice', label:'Video live', danger:true},
  {key:'video_pk', group:'voice', label:'Video PK', danger:true},
  {key:'private_video_calls', group:'voice', label:'Private video calls', danger:true},
  // Paisa
  {key:'payments_live', group:'money', label:'Recharge / payments live', danger:true},
  {key:'demo_economy', group:'money', label:'Demo economy', danger:false},
  // Features
  {key:'games', group:'feature', label:'Games', danger:false},
  {key:'gifts', group:'feature', label:'Gifts', danger:false},
  {key:'lucky_gifts', group:'feature', label:'Lucky gifts sending', danger:false},
  {key:'lucky_pocket', group:'feature', label:'Lucky pocket', danger:false},
  {key:'premium_cosmetics', group:'feature', label:'Premium cosmetics (frame/entry)', danger:false},
  {key:'emotion_social', group:'feature', label:'Emotion / social', danger:false},
  {key:'reels', group:'feature', label:'Reels', danger:false},
  {key:'room_rocket', group:'feature', label:'Room Rocket contributions', danger:false},
  {key:'popular_country_room_counts', group:'feature', label:'Popular countries room counts', danger:false},
  {key:'owner_center_entry', group:'feature', label:'App Profile Owner Center entry', danger:false},
  // Hifazat / maintenance
  {key:'global_maintenance', group:'safety', label:'Global maintenance (sab band)', danger:true},
  {key:'server_runtime', group:'safety', label:'Server runtime', danger:true},
]);

export const SWITCH_KEYS = Object.freeze(MASTER_SWITCHES.map(s => s.key));
const byKey = new Map(MASTER_SWITCHES.map(s => [s.key, s]));
export const isMasterSwitch = key => byKey.has(key);
export const switchMeta = key => byKey.get(key) || null;

// Voice company config jo voice_provider_ready.config mein jayegi.
// provider = abhi wali company, fallback = minute khatm hon par order.
// minuteAlertAt = free minute is se kam bachein to panel par laal nishan.
export function cleanVoiceProviderConfig(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) return null;
  const supported = k => typeof k === 'string' && Object.hasOwn(providers, k);
  if (!supported(config.provider)) return null;
  const fallback = Array.isArray(config.fallback) ? config.fallback : [];
  if (fallback.some(k => !supported(k)) || new Set(fallback).size !== fallback.length) return null;
  if (fallback.includes(config.provider)) return null;
  const minuteAlertAt = config.minuteAlertAt ?? null;
  if (minuteAlertAt !== null && (!Number.isSafeInteger(minuteAlertAt) || minuteAlertAt < 0)) return null;
  return Object.freeze({
    provider: config.provider,
    fallback: Object.freeze([...fallback]),
    minuteAlertAt,
  });
}

// Server se aayi switch rows ki jaanch — runtime-controls.js wali sakhti:
// poori list, har key ek baar, enabled boolean, revision tareekh. Kuch bhi
// ghalat ho to null (panel kuch edit nahi karega, fail-closed).
export function cleanSwitchRows(rows) {
  if (!Array.isArray(rows) || rows.length !== SWITCH_KEYS.length) return null;
  const seen = new Set();
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
    if (!isMasterSwitch(row.key) || seen.has(row.key)) return null;
    if (typeof row.enabled !== 'boolean') return null;
    if (typeof row.revision !== 'string' || !Number.isFinite(Date.parse(row.revision))) return null;
    if (row.key === 'voice_provider_ready' && row.enabled && !cleanVoiceProviderConfig(row.config)) return null;
    seen.add(row.key);
  }
  return Object.freeze(rows.map(r => Object.freeze({...r})));
}

// Panel save ka payload — proposed RPC owner_save_web_runtime_control_v4.
// CAS: expected revision mile tabhi badle, audit reason lazmi (8-500).
// Ye function sirf payload banata hai; bhejna panel UI ka kaam, server RPC
// lagne ke baad hi. Tab tak ye draft kahin wired nahi hai.
export function buildSavePayload({key, enabled, config, expectedRevision, reason} = {}) {
  if (!isMasterSwitch(key) || typeof enabled !== 'boolean') return null;
  if (typeof expectedRevision !== 'string' || !Number.isFinite(Date.parse(expectedRevision))) return null;
  const why = typeof reason === 'string' ? reason.trim() : '';
  if (Array.from(why).length < 8 || Array.from(why).length > 500) return null;
  let cleanConfig = {};
  if (key === 'voice_provider_ready' && enabled) {
    cleanConfig = cleanVoiceProviderConfig(config);
    if (!cleanConfig) return null; // company chune bina voice ON nahi
  } else if (config && typeof config === 'object' && !Array.isArray(config)) {
    cleanConfig = config;
  }
  return Object.freeze({
    p_key: key,
    p_enabled: enabled,
    p_config: cleanConfig,
    p_expected_updated_at: expectedRevision,
    p_reason: why,
  });
}

// Minute khatm hon par agli company kaun si — panel ek click mein ye order
// dikhaye. Jo company app build mein bundled nahi, wo skip (build lazmi wala
// sach panel par saaf likha aaye).
export function nextProviderSuggestion(config, bundledProviders) {
  const clean = cleanVoiceProviderConfig(config);
  if (!clean || !Array.isArray(bundledProviders)) return null;
  for (const key of clean.fallback) {
    if (bundledProviders.includes(key)) {
      return Object.freeze({provider: key, label: providers[key].label, needsBuild: false});
    }
  }
  const unbundled = clean.fallback[0] || null;
  return unbundled
    ? Object.freeze({provider: unbundled, label: providers[unbundled].label, needsBuild: true})
    : null;
}
