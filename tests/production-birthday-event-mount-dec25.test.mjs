import {beforeStageFamilyOverlay} from './production-birthday-event-overlay-inverse-dec25.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const raw=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),read=p=>beforeStageFamilyOverlay(raw,p),hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
test('exact six files reverse to original 92dd272d, mount only existing correct routes',()=>{
 const m=JSON.parse(read('reviews/production-birthday-event-held-dec25/panel-manifest.json'));
 assert.equal(m.parent,'92dd272d');assert.equal(m.entries.length,6);
 for(const x of m.entries){const c=read(x.path);assert.equal(hash(c),x.after_sha,x.path);assert.equal(c.split(x.after).length,2,x.path);assert.equal(hash(c.replace(x.after,x.before)),x.before_sha,x.path);}
 const app=read('app.js'),idx=read('index.html'),b=read('owner-birthday-reward-preview.mjs'),e=read('owner-weekly-event-reward-preview.mjs');
 assert.equal((app.match(/id="birthday-reward-held-preview"/g)||[]).length,1);assert.equal((app.match(/eventRoot\.id='weekly-event-reward-held-preview'/g)||[]).length,1);
 assert.match(app,/panelTarget\.stage===birthdayStage&&panelTarget\.url===origin/);
 assert.match(app,/eventRoot\.isConnected&&dl\(\)&&panelTarget\.stage===eventStage&&page==='giftRankEvents'/);
 assert.ok(app.includes('owner-birthday-reward-preview.mjs?v=20261225-prod-held-'+hash(b).slice(0,12)));
 assert.ok(app.includes('owner-weekly-event-reward-preview.mjs?v=20261225-prod-held-'+hash(e).slice(0,12)));
 assert.ok(idx.includes('app.js?v=20261225-production-invite-recharge-held-'+hash(app).slice(0,12)));
 const pattern=/\(\(panelTarget\.stage===true&&di==='https:\/\/supaxsiylqysvzutwjrw\.supabase\.co'\)\|\|\(panelTarget\.stage===false&&di==='https:\/\/zspcgyhchaqpiyujyxqp\.supabase\.co'\)\)/;
 const rule=app.match(pattern)[0],gate=new Function('panelTarget','di','return '+rule);
 for(const [stage,origin,allowed] of [[true,'https://supaxsiylqysvzutwjrw.supabase.co',true],[false,'https://zspcgyhchaqpiyujyxqp.supabase.co',true],[true,'https://zspcgyhchaqpiyujyxqp.supabase.co',false],[false,'https://supaxsiylqysvzutwjrw.supabase.co',false],[false,'https://zspcgyhchaqpiyujyxqp.supabase.co.example',false],[undefined,'https://zspcgyhchaqpiyujyxqp.supabase.co',false]])assert.equal(gate({stage},origin),allowed);
});
