// Candidate for the EXISTING official Owner Panel. Not registered/published yet.
export function createFundingOwner({rpc, uuid, environment, isCurrent}) {
 if (!rpc || !uuid || !environment || !isCurrent) throw Error('INVALID_OWNER_CONTEXT');
 let fish=null;
 let active=true,busy=false,rows=[],pending=null,pendingRoute='owner_game_funding_policy_v1';
 const check=()=>{if(!active||!isCurrent(environment))throw Error('OWNER_CONTEXT_CHANGED')};
 const run=async fn=>{check();if(busy)throw Error('OWNER_BUSY');busy=true;try{return await fn()}finally{busy=false}};
 const call=async(p,route='owner_game_funding_policy_v1')=>{const r=await rpc(route,p);check();if(r.error)throw Error(r.error.message||'OWNER_REQUEST_FAILED');return r.data};
 const validate=r=>{
  if(!r||typeof r.game!=='string'||typeof r.adapter_ready!=='boolean'||typeof r.demo_enabled!=='boolean'||typeof r.main_enabled!=='boolean'||!Number.isSafeInteger(r.revision)||r.revision<1||r.main_enabled&&!r.adapter_ready)throw Error('INVALID_OWNER_POLICY');
  return structuredClone(r);
 };
 async function send() {
  if(pendingRoute==='owner_game_fish_settings_v1'){
   const r=await call(structuredClone(pending),pendingRoute);
   if(r?.revision!==pending.p_revision+1||JSON.stringify(r.settings?.levels)!==JSON.stringify(pending.p_settings.levels)||r.settings?.return_percent!==pending.p_settings.return_percent||r.settings?.sound_enabled!==pending.p_settings.sound_enabled||r.settings?.sound_volume!==pending.p_settings.sound_volume)throw Error('OWNER_RECEIPT_MISMATCH');
   fish=structuredClone(r);pending=null;return structuredClone(r);
  }

  const r=validate(await call(structuredClone(pending),pendingRoute));
  if(pendingRoute==='owner_game_canonical_settings_v1'&&(r.canonical_return_percent!==pending.p_percent||r.canonical_open_seconds!==pending.p_open||r.canonical_draw_seconds!==pending.p_draw||r.canonical_result_seconds!==pending.p_result||r.canonical_sound_enabled!==pending.p_sound))throw Error('OWNER_RECEIPT_MISMATCH');
  if(r.game!==pending.p_game||r.revision!==pending.p_revision+1||(pendingRoute==='owner_game_funding_policy_v1'&&(r.demo_enabled!==pending.p_demo||r.main_enabled!==pending.p_main))||(pendingRoute==='owner_game_skill_settings_v1'&&(r.skill_stake!==pending.p_stake||r.skill_solo_multiplier!==pending.p_solo||r.skill_return_percent!==pending.p_percent||r.skill_inactive_seconds!==pending.p_inactive)))throw Error('OWNER_RECEIPT_MISMATCH');
  rows=rows.map(x=>x.game===r.game?r:x);pending=null;return structuredClone(r);
 }
 return Object.freeze({
  load:()=>run(async()=>{const result=await call({});if(!Array.isArray(result))throw Error('INVALID_OWNER_POLICY');rows=result.map(validate);return structuredClone(rows)}),
  save:change=>run(async()=>{
   if(pending)throw Error('CONFIRM_PREVIOUS_SAVE');
   const p=rows.find(x=>x.game===change.game);
   if(!p||typeof change.demo!=='boolean'||typeof change.main!=='boolean'||typeof change.reason!=='string'||change.reason.trim().length<3||change.reason.length>500)throw Error('INVALID_POLICY_CHANGE');
   if(change.main&&!p.adapter_ready)throw Error('GAME_ADAPTER_NOT_READY');
   pendingRoute='owner_game_funding_policy_v1';pending={p_game:p.game,p_revision:p.revision,p_demo:change.demo,p_main:change.main,p_reason:change.reason,p_request:uuid()};
   return send();
  }),
  saveSettings:change=>run(async()=>{
   if(pending)throw Error('CONFIRM_PREVIOUS_SAVE');const p=rows.find(x=>x.game===change.game);
   if(!p||!['ludo','carrom'].includes(p.game)||typeof change.reason!=='string'||change.reason.trim().length<3||change.reason.length>500||!Number.isSafeInteger(change.stake)||change.stake<0||change.stake>1000000||!Number.isSafeInteger(change.solo)||change.solo<1||change.solo>10||!Number.isSafeInteger(change.percent)||change.percent<1||change.percent>100||!Number.isSafeInteger(change.inactive)||change.inactive<300||change.inactive>86400)throw Error('INVALID_SKILL_POLICY');
   pendingRoute='owner_game_skill_settings_v1';pending={p_game:p.game,p_revision:p.revision,p_stake:change.stake,p_solo:change.solo,p_percent:change.percent,p_inactive:change.inactive,p_request:uuid(),p_reason:change.reason};return send();
  }),
  saveCanonical:change=>run(async()=>{
   if(pending)throw Error('CONFIRM_PREVIOUS_SAVE');const p=rows.find(x=>x.game===change.game);
   if(!p||typeof change.reason!=='string'||change.reason.trim().length<3||change.reason.length>500||!Number.isInteger(change.percent)||change.percent<75||change.percent>100||!Number.isInteger(change.open)||change.open<5||change.open>120||!Number.isInteger(change.draw)||change.draw<1||change.draw>30||!Number.isInteger(change.result)||change.result<1||change.result>30||typeof change.sound!=='boolean')throw Error('INVALID_CANONICAL_POLICY');
   pendingRoute='owner_game_canonical_settings_v1';pending={p_game:p.game,p_revision:p.revision,p_percent:change.percent,p_open:change.open,p_draw:change.draw,p_result:change.result,p_sound:change.sound,p_request:uuid(),p_reason:change.reason};return send();
  }),
  loadFish:()=>run(async()=>{const r=await call({},'owner_game_fish_settings_v1');if(!Number.isSafeInteger(r?.revision)||!Array.isArray(r?.settings?.levels))throw Error('INVALID_FISH_POLICY');fish=structuredClone(r);return structuredClone(r)}),
  saveFish:change=>run(async()=>{
   if(pending)throw Error('CONFIRM_PREVIOUS_SAVE');
   const s=change.settings;
   if(!fish||!s||!Array.isArray(s.levels)||s.levels.length<1||s.levels.length>8||new Set(s.levels).size!==s.levels.length||s.levels.some(n=>!Number.isSafeInteger(n)||n<1||n>1000000)||!Number.isFinite(s.return_percent)||s.return_percent<1||s.return_percent>100||typeof s.sound_enabled!=='boolean'||!Number.isFinite(s.sound_volume)||s.sound_volume<0||s.sound_volume>1||typeof change.reason!=='string'||change.reason.trim().length<3||change.reason.length>500)throw Error('INVALID_FISH_POLICY');
   pendingRoute='owner_game_fish_settings_v1';pending={p_revision:fish.revision,p_settings:structuredClone(s),p_request:uuid(),p_reason:change.reason};return send();
  }),
  get fish(){return fish&&structuredClone(fish)},
  retry:()=>run(async()=>{if(!pending)throw Error('NO_PENDING_SAVE');return send()}),
  get pending(){return pending&&structuredClone(pending)},
  invalidate(){active=false;rows=[]}
 });
}
