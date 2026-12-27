// Only project exact Birthday/Event successor app/index to its immutable 92dd parent.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
// Exact recruitment and banner draft successor, historical test-only projection.
// Exact private Seller control successor; only app/index are inverted for historical tests.
// Exact Stage163 private proof successor; historical source-only inverse, never runtime code.
// Exact app-owned silence diagnostic successor; inverse only inside historical source tests.
// Exact Stage164 successor, history only. Reject any app/index drift before inverse.
// Exact Stage165 successor, history only. Reject drift before replaying the prior Stage164 source.
// Exact Stage166 successor, historical replay only.
// Exact private clock-registration cache/mount successor. Historical tests only; no reviewed SQL or manifest is published.
// Exact Stage167 private module mount, historical inverse only.
// Exact Stage168 private module mount, historical inverse only.
// Exact Stage170 private source-bound diagnostic and registration module mount; historical inverse only.
export function beforeStage170PanelOverlay(raw,p){
 if(!['app.js','index.html'].includes(p))return raw(p);
 assert.equal(hash(raw('owner-stage170-generated-proof.mjs')),'6bf87ba3e040551d69c267e13b7c49dd6ec592b1');assert.equal(hash(raw('owner-stage170-native-clock-registration.mjs')),'432839987da1f20fbe02f8b4aa3fa5d2a06877cd');
 const x=[{"path":"app.js","before_sha":"febc45a65238a96342349247011c212621fa94c9","after_sha":"fb501e1cbcc0dcbb8898968f9313764aa01707a7","changes":[{"before":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage169PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage169-generated-proof.mjs?v=20261227-stage169-silence-80bc894fdc4d')]);if(clockCurrent())mountStage169PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}","after":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage170PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage170-generated-proof.mjs?v=20261227-stage170-silence-6bf87ba3e040')]);if(clockCurrent())mountStage170PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}"},{"before":"  if(clockCurrent())try{const {trustAnchorsReady,mountFounderClockPasteInput}=await import('./owner-stage169-native-clock-registration.mjs?v=20261227-stage169-clock-b2e64a1e9566');if(clockCurrent()&&trustAnchorsReady())await mountFounderClockPasteInput({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* No effect on the existing private MP3/diagnostic controls. */}","after":"  if(clockCurrent())try{const {trustAnchorsReady,mountFounderClockPasteInput}=await import('./owner-stage170-native-clock-registration.mjs?v=20261227-stage170-clock-432839987da1');if(clockCurrent()&&trustAnchorsReady())await mountFounderClockPasteInput({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* No effect on the existing private MP3/diagnostic controls. */}"}]},{"path":"index.html","before_sha":"4127ccc49e75beea39752876afbc337e9e9c322b","after_sha":"595f148fabc6afd5bf6fd4d3d53b2b0cf9a18d18","changes":[{"before":"app.js?v=20261225-production-invite-recharge-held-febc45a65238","after":"app.js?v=20261225-production-invite-recharge-held-fb501e1cbcc0"}]}].find(v=>v.path===p),current=raw(p);
 assert.equal(hash(current),x.after_sha);let prior=current;for(const c of x.changes){assert.equal(prior.split(c.after).length,2);prior=prior.replace(c.after,()=>c.before);}assert.equal(hash(prior),x.before_sha);return prior;
}
// Exact Stage169 private module mount, historical inverse only.
export function beforeStage169PanelOverlay(input,p){
 const raw=f=>['app.js','index.html'].includes(f)&&hash(input(f))===(f==='app.js'?'febc45a65238a96342349247011c212621fa94c9':'4127ccc49e75beea39752876afbc337e9e9c322b')?input(f):beforeStage170PanelOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 assert.equal(hash(raw('owner-stage169-generated-proof.mjs')),'80bc894fdc4de240b2f0c654a14fce60e42c8267');assert.equal(hash(raw('owner-stage169-native-clock-registration.mjs')),'b2e64a1e95664308911f29487ed3e6e96202e1ad');
 const x=[{"path":"app.js","before_sha":"7a2dbec4d8c1f48304d29b0b2a609a8311749b71","after_sha":"febc45a65238a96342349247011c212621fa94c9","changes":[{"before":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage168PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage168-generated-proof.mjs?v=20261227-stage168-silence-fe6e22978e1c')]);if(clockCurrent())mountStage168PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}","after":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage169PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage169-generated-proof.mjs?v=20261227-stage169-silence-80bc894fdc4d')]);if(clockCurrent())mountStage169PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}"},{"before":"  if(clockCurrent())try{const {trustAnchorsReady,mountFounderClockPasteInput}=await import('./owner-stage168-native-clock-registration.mjs?v=20261227-stage168-clock-667337d344a0');if(clockCurrent()&&trustAnchorsReady())await mountFounderClockPasteInput({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* No effect on the existing private MP3/diagnostic controls. */}","after":"  if(clockCurrent())try{const {trustAnchorsReady,mountFounderClockPasteInput}=await import('./owner-stage169-native-clock-registration.mjs?v=20261227-stage169-clock-b2e64a1e9566');if(clockCurrent()&&trustAnchorsReady())await mountFounderClockPasteInput({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* No effect on the existing private MP3/diagnostic controls. */}"}]},{"path":"index.html","before_sha":"f07e7f8a868e10402bc817a65148b548b52752a1","after_sha":"4127ccc49e75beea39752876afbc337e9e9c322b","changes":[{"before":"app.js?v=20261225-production-invite-recharge-held-7a2dbec4d8c1","after":"app.js?v=20261225-production-invite-recharge-held-febc45a65238"}]}].find(v=>v.path===p),current=raw(p);
 assert.equal(hash(current),x.after_sha);let prior=current;for(const c of x.changes){assert.equal(prior.split(c.after).length,2);prior=prior.replace(c.after,()=>c.before);}assert.equal(hash(prior),x.before_sha);return prior;
}
export function beforeStage168PanelOverlay(input,p){
 const raw=f=>['app.js','index.html'].includes(f)&&hash(input(f))===(f==='app.js'?'7a2dbec4d8c1f48304d29b0b2a609a8311749b71':'f07e7f8a868e10402bc817a65148b548b52752a1')?input(f):beforeStage169PanelOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 assert.equal(hash(raw('owner-stage168-generated-proof.mjs')),'fe6e22978e1c77e2c407986b2d9f76fa80441a96');assert.equal(hash(raw('owner-stage168-native-clock-registration.mjs')),'667337d344a009323a2190505ac5f93341f31b17');
 const x=[{"path":"app.js","before_sha":"3cc1a0835d13cbe94ca10e6ff3d1175b941466ea","after_sha":"7a2dbec4d8c1f48304d29b0b2a609a8311749b71","changes":[{"before":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage167PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage167-generated-proof.mjs?v=20261227-stage167-silence-9819c1d9107a')]);if(clockCurrent())mountStage167PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}","after":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage168PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage168-generated-proof.mjs?v=20261227-stage168-silence-fe6e22978e1c')]);if(clockCurrent())mountStage168PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}"},{"before":"  if(clockCurrent())try{const {trustAnchorsReady,mountFounderClockPasteInput}=await import('./owner-stage167-native-clock-registration.mjs?v=20261227-stage167-clock-2e65fe8e5e0c');if(clockCurrent()&&trustAnchorsReady())await mountFounderClockPasteInput({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* No effect on the existing private MP3/diagnostic controls. */}","after":"  if(clockCurrent())try{const {trustAnchorsReady,mountFounderClockPasteInput}=await import('./owner-stage168-native-clock-registration.mjs?v=20261227-stage168-clock-667337d344a0');if(clockCurrent()&&trustAnchorsReady())await mountFounderClockPasteInput({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* No effect on the existing private MP3/diagnostic controls. */}"}]},{"path":"index.html","before_sha":"c32ca64ed9344810e4147f826cfcf6d9f6ad4598","after_sha":"f07e7f8a868e10402bc817a65148b548b52752a1","changes":[{"before":"app.js?v=20261225-production-invite-recharge-held-3cc1a0835d13","after":"app.js?v=20261225-production-invite-recharge-held-7a2dbec4d8c1"}]}].find(v=>v.path===p),current=raw(p);
 assert.equal(hash(current),x.after_sha);let prior=current;for(const c of x.changes){assert.equal(prior.split(c.after).length,2);prior=prior.replace(c.after,()=>c.before);}assert.equal(hash(prior),x.before_sha);return prior;
}
export function beforeStage167PanelOverlay(input,p){
 const raw=f=>['app.js','index.html'].includes(f)&&hash(input(f))===(f==='app.js'?'3cc1a0835d13cbe94ca10e6ff3d1175b941466ea':'c32ca64ed9344810e4147f826cfcf6d9f6ad4598')?input(f):beforeStage168PanelOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 assert.equal(hash(raw('owner-stage167-generated-proof.mjs')),'9819c1d9107a6001388a705cb475572e8a4ee043');assert.equal(hash(raw('owner-stage167-native-clock-registration.mjs')),'2e65fe8e5e0c97004cb7f4b5dab27b5f5daa208c');
 const x=[{"path":"app.js","before_sha":"7c48d396f50ecd993faf39e2df44655d1ee0771d","after_sha":"3cc1a0835d13cbe94ca10e6ff3d1175b941466ea","changes":[{"before":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage166PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage166-generated-proof.mjs?v=20261227-stage166-silence-927ef117a13b')]);if(clockCurrent())mountStage166PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}","after":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage167PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage167-generated-proof.mjs?v=20261227-stage167-silence-9819c1d9107a')]);if(clockCurrent())mountStage167PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}"},{"before":"  if(clockCurrent())try{const {trustAnchorsReady,mountFounderClockPasteInput}=await import('./owner-stage-native-clock-registration.mjs?v=20261227-stage166-clock-70a72ff8182b');if(clockCurrent()&&trustAnchorsReady())await mountFounderClockPasteInput({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* No effect on the existing private MP3/diagnostic controls. */}","after":"  if(clockCurrent())try{const {trustAnchorsReady,mountFounderClockPasteInput}=await import('./owner-stage167-native-clock-registration.mjs?v=20261227-stage167-clock-2e65fe8e5e0c');if(clockCurrent()&&trustAnchorsReady())await mountFounderClockPasteInput({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* No effect on the existing private MP3/diagnostic controls. */}"}]},{"path":"index.html","before_sha":"a71db366845ba076cb5ec01883e0ea45ebb39ac9","after_sha":"c32ca64ed9344810e4147f826cfcf6d9f6ad4598","changes":[{"before":"app.js?v=20261225-production-invite-recharge-held-7c48d396f50e","after":"app.js?v=20261225-production-invite-recharge-held-3cc1a0835d13"}]}].find(v=>v.path===p),current=raw(p);
 assert.equal(hash(current),x.after_sha);let prior=current;for(const c of x.changes){assert.equal(prior.split(c.after).length,2);prior=prior.replace(c.after,()=>c.before);}assert.equal(hash(prior),x.before_sha);return prior;
}
export function beforeStageNativeClockRegistrationOverlay(input,p){
 const raw=f=>['app.js','index.html'].includes(f)&&hash(input(f))===(f==='app.js'?'7c48d396f50ecd993faf39e2df44655d1ee0771d':'a71db366845ba076cb5ec01883e0ea45ebb39ac9')?input(f):beforeStage167PanelOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 assert.equal(hash(raw('owner-stage-native-clock-registration.mjs')),'70a72ff8182bc2e6be28c91958e3648a4f9c4ba2');assert.equal(hash(raw('owner-stage166-generated-proof.mjs')),'927ef117a13baa1f893b7b16437359ec9d07d46d');assert.equal(hash(raw('owner-stage163-generated-silence.mjs')),'04465dce19f558dfbe82cd33034cdd3dd2e776e0');assert.equal(hash(raw('owner-private-mp3-test.mjs')),'801b53a295510b0395dfd34b6598c464e61a2eda');
 const x=([{"path":"app.js","before_sha":"9632be919389e9f1bfa9263a9c4a0ebc631a9f12","after_sha":"7c48d396f50ecd993faf39e2df44655d1ee0771d","before":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage166PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage166-generated-proof.mjs?v=20261227-stage166-silence-927ef117a13b')]);if(clockCurrent())mountStage166PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}","after":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage166PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage166-generated-proof.mjs?v=20261227-stage166-silence-927ef117a13b')]);if(clockCurrent())mountStage166PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}\n  if(clockCurrent())try{const {trustAnchorsReady,mountFounderClockPasteInput}=await import('./owner-stage-native-clock-registration.mjs?v=20261227-stage166-clock-70a72ff8182b');if(clockCurrent()&&trustAnchorsReady())await mountFounderClockPasteInput({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* No effect on the existing private MP3/diagnostic controls. */}"},{"path":"index.html","before_sha":"7dd10ddd5076ef9505f45a3793d5e6116572fea4","after_sha":"a71db366845ba076cb5ec01883e0ea45ebb39ac9","before":"app.js?v=20261225-production-invite-recharge-held-9632be919389","after":"app.js?v=20261225-production-invite-recharge-held-7c48d396f50e"}]).find(v=>v.path===p),current=raw(p);
 assert.equal(hash(current),x.after_sha);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),x.before_sha);return prior;
}
export function beforeStage166GeneratedSilenceOverlay(input,p){
 const raw=f=>beforeStageNativeClockRegistrationOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 const m={runtimeInverse:[{"path":"app.js","before_sha":"fbbcf1c30da0d18bf497f8763e9ce3eae37eb284","after_sha":"9632be919389e9f1bfa9263a9c4a0ebc631a9f12","before":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage165PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage165-generated-proof.mjs?v=20261227-stage165-silence-dd3325be04ba')]);if(clockCurrent())mountStage165PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}","after":"  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage166PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage166-generated-proof.mjs?v=20261227-stage166-silence-927ef117a13b')]);if(clockCurrent())mountStage166PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}"},{"path":"index.html","before_sha":"1f45c36eeb2297bfd7f8067a6c9ed4bd9886c97e","after_sha":"7dd10ddd5076ef9505f45a3793d5e6116572fea4","before":"app.js?v=20261225-production-invite-recharge-held-fbbcf1c30da0","after":"app.js?v=20261225-production-invite-recharge-held-9632be919389"}]}; // exact reviewed cache/mount inverse, no published SQL manifest.
 assert.equal(hash(raw('owner-stage166-generated-proof.mjs')),'927ef117a13baa1f893b7b16437359ec9d07d46d');assert.equal(hash(raw('owner-stage165-generated-proof.mjs')),'dd3325be04ba93f99bc9adfa5b503b488340815c');assert.equal(hash(raw('owner-stage163-generated-silence.mjs')),'04465dce19f558dfbe82cd33034cdd3dd2e776e0');assert.equal(hash(raw('owner-private-mp3-test.mjs')),'801b53a295510b0395dfd34b6598c464e61a2eda');
 const x=m.runtimeInverse.find(v=>v.path===p),pins=p==='app.js'?['9632be919389e9f1bfa9263a9c4a0ebc631a9f12','fbbcf1c30da0d18bf497f8763e9ce3eae37eb284']:['7dd10ddd5076ef9505f45a3793d5e6116572fea4','1f45c36eeb2297bfd7f8067a6c9ed4bd9886c97e'],current=raw(p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
export function beforeStage165GeneratedSilenceOverlay(input,p){
 const raw=f=>beforeStage166GeneratedSilenceOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/stage165-generated-silence-qualified-dec27/manifest.json'));assert.equal(m.parent,'a773a243b4eb574b9f2792545d751dc02d15fe4c');
 assert.equal(hash(raw('owner-stage165-generated-proof.mjs')),'dd3325be04ba93f99bc9adfa5b503b488340815c');assert.equal(hash(raw('owner-stage164-generated-proof.mjs')),'2e6cf534e99ce2ad8d79012e3bc08f3f8a44c67c');assert.equal(hash(raw('owner-stage163-generated-silence.mjs')),'04465dce19f558dfbe82cd33034cdd3dd2e776e0');assert.equal(hash(raw('owner-private-mp3-test.mjs')),'801b53a295510b0395dfd34b6598c464e61a2eda');
 const x=m.runtimeInverse.find(v=>v.path===p),pins=p==='app.js'?['fbbcf1c30da0d18bf497f8763e9ce3eae37eb284','68ff288c62d7f65d5ea6f397d2dbbca036620833']:['1f45c36eeb2297bfd7f8067a6c9ed4bd9886c97e','9bd929d949f1f5cbde4bb51d2b8b37249b560128'],current=raw(p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
export function beforeStage164GeneratedSilenceOverlay(input,p){
 const raw=f=>beforeStage165GeneratedSilenceOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/stage164-generated-silence-held-dec26/manifest.json'));assert.equal(m.parent,'354be9dba3ba41a75d8626aa4247e70481b8e4f4');
 assert.equal(hash(raw('owner-stage164-generated-proof.mjs')),'2e6cf534e99ce2ad8d79012e3bc08f3f8a44c67c');assert.equal(hash(raw('owner-stage163-generated-proof.mjs')),'f9c72b3eaf0b491d0bad84d2d7d58b02e10bbd47');assert.equal(hash(raw('owner-stage163-generated-silence.mjs')),'04465dce19f558dfbe82cd33034cdd3dd2e776e0');assert.equal(hash(raw('owner-private-mp3-test.mjs')),'801b53a295510b0395dfd34b6598c464e61a2eda');
 const x=m.runtimeInverse.find(v=>v.path===p),pins=p==='app.js'?['68ff288c62d7f65d5ea6f397d2dbbca036620833','d1a462e4e5a5e95b3a62a05f135e2699edc4afd2']:['9bd929d949f1f5cbde4bb51d2b8b37249b560128','d598b9a9d6c010beb3f6daba7a8976e651348e27'],current=raw(p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
export function beforeStage163GeneratedSilenceOverlay(input,p){
 const raw=f=>beforeStage164GeneratedSilenceOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/stage163-generated-silence-held-dec26/manifest.json'));assert.equal(m.parent,'d7e3eeda08786bd40383fb137a023890f0973240');assert.equal(hash(raw('owner-stage163-generated-proof.mjs')),'f9c72b3eaf0b491d0bad84d2d7d58b02e10bbd47');assert.equal(hash(raw('owner-stage163-generated-silence.mjs')),'04465dce19f558dfbe82cd33034cdd3dd2e776e0');assert.equal(hash(raw('owner-stage163-private-proof.mjs')),'07197aacded001eca96858a5b705843aa57960fc');
 const x=m.runtimeInverse.find(v=>v.path===p),pins=p==='app.js'?['d1a462e4e5a5e95b3a62a05f135e2699edc4afd2','d7f7ef45d37bf65ca60fa88e9b3a0692cbf5e5af']:['d598b9a9d6c010beb3f6daba7a8976e651348e27','30ac1c470516fe5f45efc0e4a50cc4ef8443410f'],current=raw(p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
export function beforeStage163ProofOverlay(input,p){
 const raw=f=>beforeStage163GeneratedSilenceOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/stage163-private-proof-repin-dec26/manifest.json'));assert.equal(m.parent,'11f4ae302378715997ab26eae016081482097259');assert.equal(hash(raw('owner-stage163-private-proof.mjs')),'07197aacded001eca96858a5b705843aa57960fc');assert.equal(hash(raw('owner-private-mp3-test.mjs')),'801b53a295510b0395dfd34b6598c464e61a2eda');
 const x=m.runtimeInverse.find(v=>v.path===p),pins=p==='app.js'?['d7f7ef45d37bf65ca60fa88e9b3a0692cbf5e5af','df8632b2d75c42a5fcf3cf9d6340353821349236']:['30ac1c470516fe5f45efc0e4a50cc4ef8443410f','99fa5d0f7df0ccfb60b201ac1bd39a3c5d72fd5c'],current=raw(p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
export function beforeStageOpeningClockOverlay(input,p){
 const raw=f=>beforeStage163ProofOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/stage-opening-clock-held-dec26/manifest.json'));assert.equal(m.parent,'5a4bb602df9865b60ad672ae783f7c9ac5262947');assert.equal(hash(raw('owner-stage-opening-clock-held.mjs')),'02f76dcf634c3621bc677b49ea437c842da1fd8e');
 const x=m.runtimeInverse.find(v=>v.path===p),pins=p==='app.js'?['df8632b2d75c42a5fcf3cf9d6340353821349236','17c53bd081eaf44d614a2fc9aa45107057746635']:['99fa5d0f7df0ccfb60b201ac1bd39a3c5d72fd5c','f0fe9ab9b781f8b2ed23a15640b71320ffba132e'],current=raw(p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
export function beforeProductionWeeklyOverlay(input,p){
 const raw=f=>beforeStageOpeningClockOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/private-seller-weekly-combined-dec26/manifest.json'));assert.equal(m.parent,'89ea3b202023516de0099b2a55b71e06e68a4680');assert.equal(hash(raw('owner-weekly-star-production-held.mjs')),'37b20c59777251da98251219bb906cee8ebae677');
 const x=m.runtimeInverse.find(v=>v.path===p),pins=p==='app.js'?['17c53bd081eaf44d614a2fc9aa45107057746635','fa8ce9e7ece62aa74d85bd7ee5380a9bb36dce54']:['f0fe9ab9b781f8b2ed23a15640b71320ffba132e','3c15ca794f7052f89f22bf0422ac4dadd6849997'],current=raw(p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
export function beforePrivateSellerOverlay(input,p){
 const raw=f=>beforeProductionWeeklyOverlay(input,f);
 if(!['app.js','index.html'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/private-seller-panel-qualified-dec26/manifest.json'));
 assert.equal(m.parent,'d54f6bb5c8b54857fe4478f784e55d4e7877f877');assert.equal(m.previousRuntime,'7defcc270e6a9e6ba043d9d1800672f9cdf9a2df');
 assert.equal(hash(raw('owner-coin-seller-setup-proposal.mjs')),'5a6acd6e4473cc3f59a9bc673fdade94ef54f525');
 assert.equal(hash(raw('owner-coin-seller-channel-registry-held.mjs')),'0a196d2d0b04dde0db2c881457949430dba122dd');
 const x=m.runtimeInverse.find(v=>v.path===p),pins=p==='app.js'?['fa8ce9e7ece62aa74d85bd7ee5380a9bb36dce54','29243416085528949babe25765258c47dd43161e']:['3c15ca794f7052f89f22bf0422ac4dadd6849997','6ae43d5e514c016002a64b5c56a381e2b9fb9f36'],current=raw(p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
export function beforeRecruitmentBannerOverlay(input,p){
 const raw=f=>beforePrivateSellerOverlay(input,f);
 if(!['app.js','index.html','banner-workspace.js'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/recruitment-banner-draft-dec25/panel-manifest.json'));assert.equal(m.parent,'8fe98fd211eedbb037c603120ede3c1d27e54e2d');const current=raw(p);
 if(p==='banner-workspace.js'){const x=m.banner,pins=['cc8f9dcb23d0a9aeb9773c8047bcbd6580667a3a','ad25c16cc1eb5d2029b43dad90ce33c32662ff40'];assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.slice(x.offset,x.offset+x.after.length),x.after);const prior=current.slice(0,x.offset)+x.before+current.slice(x.offset+x.after.length);assert.equal(hash(prior),pins[1]);return prior;}
 assert.equal(hash(raw('owner-region-recruitment-review.mjs')),'02610b3cc764c7550484998179bd3321745a9ee9');assert.equal(hash(raw('banner-workspace.js')),'cc8f9dcb23d0a9aeb9773c8047bcbd6580667a3a');
 const pins=p==='app.js'?['29243416085528949babe25765258c47dd43161e','7115cd7dfa851d4cec15c1cbe6b56b13ab2e82e3']:['6ae43d5e514c016002a64b5c56a381e2b9fb9f36','af79f4e7b4dad6cb243182d4ba6ea2587416e9fa'];
 assert.equal(hash(current),pins[0]);const changes=p==='app.js'?m.cache.changes:[{before:m.cache.indexFrom,after:m.cache.indexTo}];assert.equal(changes.length,p==='app.js'?2:1);let prior=current;for(const x of changes){assert.equal(prior.split(x.after).length,2);prior=prior.replace(x.after,()=>x.before);}assert.equal(hash(prior),pins[1]);return prior;
}
// Exact Merchant pending attestation source successor. Historical tests alone may invert.
export function beforeMerchantPendingOverlay(input,p){
 const raw=f=>beforeRecruitmentBannerOverlay(input,f);
 if(!['app.js','index.html','merchant-resolution.mjs'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/merchant-pending-attestation-dec25/combined-panel-manifest.json'));assert.equal(m.parent,'8214701ab2c1e054afd8884c79913533f0e20b78');
 const current=raw(p);
 if(p==='merchant-resolution.mjs'){const x=m.source,pins=['47d2c9d3882070738e49d686a73ff48c14b4579d','7d485bf3493c201593de31f31eb8132bc14902f4'];assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.slice(x.offset,x.offset+x.after.length),x.after);const prior=current.slice(0,x.offset)+x.before+current.slice(x.offset+x.after.length);assert.equal(hash(prior),pins[1]);return prior;}
 assert.equal(hash(raw('merchant-resolution.mjs')),'47d2c9d3882070738e49d686a73ff48c14b4579d');
 const pins=p==='app.js'?['7115cd7dfa851d4cec15c1cbe6b56b13ab2e82e3','337e410d7ef5452468bfdf20d3e36105e92e757a']:['af79f4e7b4dad6cb243182d4ba6ea2587416e9fa','19a77120a6495600aa95e196fd03e5abbebaf472'];
 assert.equal(hash(current),pins[0]);const changes=p==='app.js'?m.cache.changes:[{before:m.cache.indexFrom,after:m.cache.indexTo}];assert.equal(changes.length,p==='app.js'?2:1);
 let prior=current;for(const x of changes){assert.equal(prior.split(x.after).length,2);prior=prior.replace(x.after,()=>x.before);}assert.equal(hash(prior),pins[1]);return prior;
}
// Exact Company guard successor: historical review only, never a runtime read.
export function beforeCompanyAcceptanceOverlay(input,p){
 const raw=f=>beforeMerchantPendingOverlay(input,f);
 if(!['app.js','index.html','usd-finance.js','usd-finance-owner.mjs'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/company-acceptance-guard-dec25/combined-panel-manifest.json'));assert.equal(m.parent,'b1869b48631b700f19adfa3657b5210189b93c2a');
 const current=raw(p);
 if(p==='app.js'||p==='index.html'){
  assert.equal(hash(raw('usd-finance.js')),'a44d46f286de43fb91e1694eec2016d176026fc6');assert.equal(hash(raw('usd-finance-owner.mjs')),'265826fa9639639f233815707219a04ad0994a30');
  const pins=p==='app.js'?['337e410d7ef5452468bfdf20d3e36105e92e757a','c0badfd2bd5d16f644591a923e995b71645198ca','./usd-finance.js?v=20261225-company-acceptance-guard-a44d46f286de','./usd-finance.js?v=20261225-withdrawal-runtime-07f64b56d839',2]:['19a77120a6495600aa95e196fd03e5abbebaf472','b5a46c4c69107aca7c03287f3cde878c8cc7dff3','app.js?v=20261225-production-invite-recharge-held-337e410d7ef5','app.js?v=20261225-production-invite-recharge-held-c0badfd2bd5d',1];
  assert.equal(hash(current),pins[0]);assert.equal(current.split(pins[2]).length,pins[4]+1);const prior=current.split(pins[2]).join(pins[3]);assert.equal(hash(prior),pins[1]);return prior;
 }
 const pins=p==='usd-finance.js'?['a44d46f286de43fb91e1694eec2016d176026fc6','07f64b56d839b1cc6df83533df58a7f48d356c16']:['265826fa9639639f233815707219a04ad0994a30','05eba3579cd9a0a05bc821149819312a64f25c78'],x=m.entries.find(x=>x.path===p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.slice(x.offset,x.offset+x.after.length),x.after);
 const prior=current.slice(0,x.offset)+x.before+current.slice(x.offset+x.after.length);assert.equal(hash(prior),pins[1]);return prior;
}
// Exact BDM Stage session successor cache-only inverse to e8225; no runtime projection.
export function beforeBdmStageSessionOverlay(input,p){
 const raw=f=>beforeCompanyAcceptanceOverlay(input,f);
 if(p!=='app.js'&&p!=='index.html')return raw(p);
 assert.equal(hash(raw('owner-bdm-commission-draft.mjs')),'a1e5ed836d4cbc20820d233ee267a3b4ee53ff6c');
 const pins=p==='app.js'?['c0badfd2bd5d16f644591a923e995b71645198ca','77ec35d2ddd32bdd78978abfc137fee424f831c2','owner-bdm-commission-draft.mjs?v=20261225-stage-session-a1e5ed836d4c','owner-bdm-commission-draft.mjs?v=20261225-stage-scope-c3bf83251d7b']:['b5a46c4c69107aca7c03287f3cde878c8cc7dff3','584e7c7038369c3ad5bd73366dff6dad358c0e25','app.js?v=20261225-production-invite-recharge-held-c0badfd2bd5d','app.js?v=20261225-production-invite-recharge-held-77ec35d2ddd3'];
 const current=raw(p);assert.equal(hash(current),pins[0]);assert.equal(current.split(pins[2]).length,2);
 const prior=current.replace(pins[2],()=>pins[3]);assert.equal(hash(prior),pins[1]);return prior;
}
// Exact Stage Family observer overlay only; feed the immutable 9ba predecessor to historical readers.
export function beforeStageFamilyOverlay(input,p){
 const raw=f=>beforeBdmStageSessionOverlay(input,f);
 if(!['app.js','index.html','campaign-timing-controls.mjs'].includes(p))return raw(p);
 const m=JSON.parse(raw('reviews/stage-family-current-score-dec25/manifest.json'));assert.equal(m.parent,'9ba7dfeb7126d50c9ea9047ef370924784c57d7c');
 const pins={'app.js':['77ec35d2ddd32bdd78978abfc137fee424f831c2','b5e2a37a48169f1e1098ef7af576b9b72b17e812'],'index.html':['584e7c7038369c3ad5bd73366dff6dad358c0e25','8dd906d5a5e1d6757adfa06d93ba0556309d1d64'],'campaign-timing-controls.mjs':['e81aee8ae6850b75cba0b4c32ebbca34671b6b41','c9dc7d796340293b47b34baaaf9791ba8277c676']}[p],x=m.entries.find(x=>x.path===p),current=raw(p);
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
export function beforeBirthdayEventOverlay(input,p){
 const raw=f=>beforeStageFamilyOverlay(input,f);
 if(p==='production-existing-invite-qualification-draft.mjs'){
  const m=JSON.parse(raw('reviews/production-invite-recharge-held-dec25/panel-manifest.json')),x=m.entries.find(x=>x.path===p),current=raw(p);assert.equal(m.parent,'92dd272d');assert.deepEqual([x.after_sha,x.before_sha],['e63d142d3c72900974fe967cef7db7ea3418a660','ea215fe4e6ff3da31f6f090bf70c7863533721b2']);assert.equal(hash(current),x.after_sha);assert.equal(current.split(x.after).length,2);const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),x.before_sha);return prior;
 }
 if(p!=='app.js'&&p!=='index.html')return raw(p);
 const m=JSON.parse(raw('reviews/production-birthday-event-held-dec25/panel-manifest.json'));assert.equal(m.parent,'92dd272d');
 const x=m.entries.find(x=>x.path===p);assert.ok(x);const current=raw(p);
 const pins=p==='app.js'?['b5e2a37a48169f1e1098ef7af576b9b72b17e812','6c5104510034420ed9ecdd366081e01b63f2f7d3']:['8dd906d5a5e1d6757adfa06d93ba0556309d1d64','af9232d0268e8de9507622a5482ccba962682bf7'];
 assert.deepEqual([x.after_sha,x.before_sha],pins);assert.equal(hash(current),pins[0]);assert.equal(current.split(x.after).length,2);
 const prior=current.replace(x.after,()=>x.before);assert.equal(hash(prior),pins[1]);return prior;
}
