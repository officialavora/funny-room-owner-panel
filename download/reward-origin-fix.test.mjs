import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {read as readCore} from './core-reward-public.mjs';
import {readAgencyPolicy} from './agency-reward-current.mjs';
// Regression: public reward modules only allowed the old GitHub Pages origin,
// so on the canonical funnyroom.aquazal.com site they returned null before
// fetching and the page stayed on "Checking current reward…".
const fakeFetch=calls=>async(url,opt)=>{calls.push({url,opt});return {ok:false,redirected:false,url,headers:{get:()=>'application/json'},text:async()=>'{}'};};
test('canonical aquazal origin reaches the read-only reward RPC',async()=>{
  for(const [readFn,rpc] of [[readCore,'read_core_reward_public_v1'],[readAgencyPolicy,'load_public_agency_weekly_policy_v1']]){
    const calls=[];
    const win={location:{href:'https://funnyroom.aquazal.com/funny-room-owner-panel/download/#policy-reward-tasks'}};
    assert.equal(await readFn({},win,fakeFetch(calls)),null); // RPC failure still yields null, not a throw
    assert.equal(calls.length,1);
    assert.ok(calls[0].url.endsWith('/'+rpc));
    assert.equal(calls[0].opt.method,'GET');
    assert.equal(calls[0].opt.credentials,'omit');
  }
});
test('unknown origin is still refused before any fetch',async()=>{
  const calls=[];
  const win={location:{href:'https://example.com/funny-room-owner-panel/download/'}};
  assert.equal(await readCore({},win,fakeFetch(calls)),null);
  assert.equal(calls.length,0);
});
test('missing-data message is the friendly coming-soon text',()=>{
  for(const f of ['core-reward-public.mjs','cp-reward-public.mjs','agency-reward-current.mjs']){
    const src=fs.readFileSync(new URL('./'+f,import.meta.url),'utf8');
    assert.ok(src.includes('Reward jald aa raha hai'),f);
    assert.ok(src.includes('https://funnyroom.aquazal.com'),f);
  }
});
