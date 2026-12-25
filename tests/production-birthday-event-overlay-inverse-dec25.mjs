// Only project exact Birthday/Event successor app/index to its immutable 92dd parent.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
export function beforeBirthdayEventOverlay(raw,p){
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
