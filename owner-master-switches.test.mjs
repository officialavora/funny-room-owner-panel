import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MASTER_SWITCHES, SWITCH_KEYS, cleanVoiceProviderConfig,
  cleanSwitchRows, buildSavePayload, nextProviderSuggestion,
} from './owner-master-switches.mjs';

const rev = '2027-01-01T00:00:00.000Z';
const rows = () => SWITCH_KEYS.map(key => ({
  key, enabled: false, revision: rev,
  config: key === 'voice_provider_ready' ? {provider: 'agora', fallback: ['zegocloud']} : {},
}));

test('app ke saare core switches panel list mein hain, koi duplicate nahi', () => {
  for (const k of ['voice_provider_ready','audio_rooms','audio_pk','video_live','video_pk',
    'private_video_calls','payments_live','global_maintenance','server_runtime','games',
    'gifts','lucky_gifts','lucky_pocket','premium_cosmetics','emotion_social','reels','demo_economy']) {
    assert(SWITCH_KEYS.includes(k), k);
  }
  assert.equal(new Set(SWITCH_KEYS).size, SWITCH_KEYS.length);
  assert.equal(MASTER_SWITCHES.length, SWITCH_KEYS.length);
});

test('voice ON company chune bina nahi hota (fail-closed)', () => {
  assert.equal(buildSavePayload({key:'voice_provider_ready', enabled:true, config:{},
    expectedRevision:rev, reason:'minute khatm, company badalni hai'}), null);
  const ok = buildSavePayload({key:'voice_provider_ready', enabled:true,
    config:{provider:'zegocloud', fallback:['agora','cloudflare'], minuteAlertAt:500},
    expectedRevision:rev, reason:'minute khatm, company badalni hai'});
  assert.equal(ok.p_config.provider, 'zegocloud');
  assert.deepEqual(ok.p_config.fallback, ['agora','cloudflare']);
});

test('anjaan company / duplicate fallback / khud fallback mein — sab reject', () => {
  assert.equal(cleanVoiceProviderConfig({provider:'unknown-co'}), null);
  assert.equal(cleanVoiceProviderConfig({provider:'agora', fallback:['agora']}), null);
  assert.equal(cleanVoiceProviderConfig({provider:'agora', fallback:['tencent','tencent']}), null);
});

test('switch rows adhoori ya ghalat hon to null — panel edit nahi karega', () => {
  assert(cleanSwitchRows(rows()));
  assert.equal(cleanSwitchRows(rows().slice(1)), null);
  const bad = rows(); bad[0] = {...bad[0], enabled:'yes'};
  assert.equal(cleanSwitchRows(bad), null);
  const voiceOnNoCompany = rows().map(r =>
    r.key === 'voice_provider_ready' ? {...r, enabled:true, config:{}} : r);
  assert.equal(cleanSwitchRows(voiceOnNoCompany), null);
});

test('audit reason chhota ho ya key anjaan ho to payload nahi banta', () => {
  assert.equal(buildSavePayload({key:'audio_rooms', enabled:true, expectedRevision:rev, reason:'ok'}), null);
  assert.equal(buildSavePayload({key:'nope', enabled:true, expectedRevision:rev, reason:'lambi wajah yahan hai'}), null);
  assert(buildSavePayload({key:'audio_rooms', enabled:false, expectedRevision:rev, reason:'band karna hai abhi'}));
});

test('minute khatm: bundled company pehle, na ho to needsBuild sach saamne', () => {
  const cfg = {provider:'agora', fallback:['cloudflare','zegocloud']};
  assert.deepEqual(nextProviderSuggestion(cfg, ['agora','zegocloud']),
    {provider:'zegocloud', label:'ZEGOCLOUD', needsBuild:false});
  assert.equal(nextProviderSuggestion(cfg, ['agora']).needsBuild, true);
  assert.equal(nextProviderSuggestion({provider:'agora', fallback:[]}, ['agora']), null);
});
