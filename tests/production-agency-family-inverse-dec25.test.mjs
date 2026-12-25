import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {historicalAgencyFamilyRead} from './production-company-runtime-overlay-inverse-dec25.mjs';const raw=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const read=p=>historicalAgencyFamilyRead(raw,p);const hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
test('all combined Agency/Family source hunks reverse to exact current parent without touching older historical fixture',()=>{
 const m=JSON.parse(read('reviews/production-agency-family-held-dec25/manifest.json'));assert.equal(m.parent,'1a94d870e68b6c424e8518138f096e3b2d7ef63b');assert.equal(m.entries.length,4);
 for(const x of m.entries){const current=read(x.path);assert.equal(hash(current),x.after_sha,x.path);assert.equal(current.split(x.after).length,2,x.path);assert.equal(hash(current.replace(x.after,x.before)),x.before_sha,x.path);}
 for(const [p,h] of Object.entries(m.new_files))assert.equal(hash(read(p)),h,p);
 assert.equal(hash(read('agency-flat-reward-held.mjs')),m.stage_module_unchanged);assert.equal(hash(read('tests/agency-flat-reward-held.test.mjs')),m.historical_fixture_unchanged);
 const timing=read('production-existing-campaign-timing-controls.mjs'),app=read('app.js'),idx=read('index.html');assert.ok(app.includes('production-existing-campaign-timing-controls.mjs?v=20261225-agency-family-held-'+hash(timing).slice(0,12)));assert.ok(idx.includes('app.js?v=20261225-production-invite-recharge-held-'+hash(app).slice(0,12)));
 assert.match(timing,/mountProductionFamilyHeldScore/);assert.match(timing,/strictFlat/);assert.match(timing,/familyScoreRoot\.remove\(\)/);assert.match(timing,/pendingFocus/);
});
