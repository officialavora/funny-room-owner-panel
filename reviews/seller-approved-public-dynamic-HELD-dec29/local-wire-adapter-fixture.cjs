'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createModel}=require('./seller-cas-model.HELD.cjs');
const {createSellerPublicWireAdapter}=require('./seller-public-wire-adapter.HELD.cjs');
const rpcFixture=fs.readFileSync(require('node:path').join(__dirname,'local-rpc-fixture.cjs'),'utf8'),base=JSON.parse(rpcFixture.match(/const cfg=(\{.*?\}),manifest=/s)[1]);
const browserSource=fs.readFileSync(require('node:path').join(__dirname,'coin-seller-canonical-public.HELD.mjs'),'utf8');
const bare=browserSource.replace(/^import .*?;\n/,'const resolvePublicPolicyPage=()=>false;\n');
(async()=>{
const {validateSellerPreview}=await import('data:text/javascript;base64,'+Buffer.from(bare).toString('base64'));
const now=Date.parse('2026-12-29T00:00:00.000Z'),nonce='a'.repeat(64),other='a'.repeat(63)+'b';let n=0,visible=true;
const model=createModel(base,{readVisibility:()=>({siteEnabled:visible,sellerVisible:visible,revision:1}),now:()=>now});
const wire=createSellerPublicWireAdapter({readTrustedProjection:model.readPublic,now:()=>now});
const e=(a,b)=>{assert.deepEqual(a,b);n++};
e(createSellerPublicWireAdapter()(nonce),null);e(wire('a'.repeat(32)),null);e(wire({nonce}),null);
const valid=wire(nonce);e(valid.nonce,nonce);e(valid.policyRevision,'2');e(valid.visibilityRevision,'1');e(valid.rows.map(x=>x.totalCoins),['575000000','1180000000','2420000000','3720000000','6350000000','13000000000']);assert(validateSellerPreview(valid,nonce));n++;e(validateSellerPreview(valid,other),null);assert(validateSellerPreview(wire(other),other));n++;
e(Object.keys(valid).sort(),['schema','environment','nonce','policyRevision','visibilityRevision','checkedAt','coinsPerUsd','rows'].sort());
visible=false;e(wire(nonce),null);visible=true;
for(const fn of [r=>({...r,environment:'staging'}),r=>({...r,nonce:'0'.repeat(32)}),r=>({...r,draft:{secret:true}}),r=>({...r,checkoutOpen:false}),r=>({...r,policyRevision:'2'}),r=>({...r,visibilityRevision:0}),r=>({...r,checkedAt:new Date(now-8001).toISOString()}),r=>({...r,checkedAt:new Date(now+1).toISOString()}),r=>({...r,packages:r.packages.slice(1)}),r=>({...r,packages:r.packages.map((p,i)=>i?p:{...p,totalCoins:p.totalCoins+1})}),r=>({...r,packages:r.packages.map((p,i)=>i?p:{...p,bonusBps:1501,totalCoins:575050000})}),r=>({...r,packages:r.packages.map((p,i)=>i?p:{...p,privateId:'no'})}),r=>({...r,packages:[...r.packages].reverse()})]){
 const bad=createSellerPublicWireAdapter({now:()=>now,readTrustedProjection:q=>fn(model.readPublic(q))});e(bad(nonce),null);
}
let seen=[];const w=createSellerPublicWireAdapter({now:()=>now,readTrustedProjection:q=>{seen.push(q.nonce);return model.readPublic(q)}});w(nonce);w(other);assert.notEqual(...seen);n++;
e(createSellerPublicWireAdapter({readTrustedProjection:()=>{throw Error('offline')},now:()=>now})(nonce),null);
console.log('PASS '+n+' Seller internal model → exact browser wire synthetic checks');
})().catch(e=>{console.error(e);process.exitCode=1});
