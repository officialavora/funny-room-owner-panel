// Historical Agency/Family inverse reader. Never used by runtime or generalized to other paths.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {beforeBirthdayEventOverlay,beforeCompanyAcceptanceOverlay} from './production-birthday-event-overlay-inverse-dec25.mjs';
const hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
export function historicalAgencyFamilyRead(raw,p){
 if(p==='tests/production-agency-flat-held-dec25.test.mjs'){
  const rawTest=raw(p);assert.equal(hash(rawTest),'db3931ea9034ebead481cdefb57e03f696965aa4','exact current Agency fixture');
  const from="import {historicalAgencyFamilyRead} from './production-company-runtime-overlay-inverse-dec25.mjs';\nconst raw=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),read=f=>historicalAgencyFamilyRead(raw,f),hash=",to="const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),hash=";
  assert.equal(rawTest.split(from).length-1,1);
  const prior=rawTest.replace(from,()=>to);assert.equal(hash(prior),'ef5c7402c89728db5ee2c8b27d7e4d4f03079d44','exact prior Agency fixture');
  return prior;
 }
 if(p!=='app.js'&&p!=='index.html')return beforeBirthdayEventOverlay(raw,p);
 const app=beforeBirthdayEventOverlay(raw,'app.js'),index=beforeBirthdayEventOverlay(raw,'index.html');
 assert.equal(hash(app),'6c5104510034420ed9ecdd366081e01b63f2f7d3','raw current app');
 assert.equal(hash(index),'af9232d0268e8de9507622a5482ccba962682bf7','raw current index');
 assert.equal(hash(beforeCompanyAcceptanceOverlay(raw,'usd-finance.js')),'07f64b56d839b1cc6df83533df58a7f48d356c16','exact runtime view');
 assert.equal(hash(raw('owner-company-runtime-control.mjs')),'26f23a80626a94439212f9985ee340fcd834e9fe','exact runtime controller');
 const from='usd-finance.js?v=20261225-withdrawal-runtime-07f64b56d839',to='usd-finance.js?v=20261225-withdrawal-expiry-ad7e5a683597';
 assert.equal(app.split(from).length-1,2);
 const before=app.split(from).join(to);
 const newTag='app.js?v=20261225-production-invite-recharge-held-6c5104510034',oldTag='app.js?v=20261225-production-invite-recharge-held-c98c279324fc';
 assert.equal(index.split(newTag).length-1,1);
 const beforeIndex=index.replace(newTag,oldTag);
 assert.equal(hash(before),'c98c279324fced52ae2e82150058f52a0b32e0ad','exact decd app');
 assert.equal(hash(beforeIndex),'e2a33f98caf6d7fa59949f84cdef795d3c80115b','exact decd index');
 return p==='app.js'?before:beforeIndex;
}
