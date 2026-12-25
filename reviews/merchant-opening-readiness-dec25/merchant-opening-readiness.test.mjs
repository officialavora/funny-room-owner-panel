import {test} from 'node:test';import assert from 'node:assert/strict';
import {verifiedMerchantOpening} from '../../owner-withdrawal-route-readiness.mjs';
const now=Date.parse('2026-12-25T13:00:00Z');
const base=lane=>({environment:lane,route:'usd_to_merchant_coins',external_cash:false,wallet_equality_only:true,enabled:false,revision:1,wallet_status:{total:1,reconciliation_preview:{schemaVersion:1,route:'usd_to_merchant_coins',balanceWrites:false,certificationWrites:false,externalCash:false,openingOnly:true,testedAt:new Date(now-1000).toISOString(),reviewable_exact_opening:0,reasonCounts:{founder_excluded:1}}}});
for(const environment of ['staging','production'])test(environment+' exact Merchant opening fails closed',()=>{
 const b=base(environment),verify=x=>verifiedMerchantOpening(x,{environment,now});assert.equal(verify(b).eligible,0);
 assert.equal(verifiedMerchantOpening(b,{environment:environment==='staging'?'production':'staging',now}),null);
 assert.equal(verifiedMerchantOpening(b,{environment,now:now+121000}),null);
 let valid=structuredClone(b);valid.wallet_status.reconciliation_preview.reasonCounts={reviewable_exact_opening:1};valid.wallet_status.reconciliation_preview.reviewable_exact_opening=1;
 assert.equal(verifiedMerchantOpening(valid,{environment,selected:true,now}).eligible,1);
 for(let[k,v]of [['balanceWrites',true],['certificationWrites',true],['externalCash',true],['openingOnly',false],['reviewable_exact_opening',2],['reasonCounts',{arbitrary:1}],['reasonCounts',{founder_excluded:-1}]]){let x=structuredClone(b);x.wallet_status.reconciliation_preview[k]=v;assert.equal(verify(x),null);}
 let x=structuredClone(b);x.wallet_status.total=2;assert.equal(verify(x),null);x.wallet_status.reconciliation_preview.reasonCounts={founder_excluded:2};assert.equal(verifiedMerchantOpening(x,{environment,now,selected:true}),null);
});
