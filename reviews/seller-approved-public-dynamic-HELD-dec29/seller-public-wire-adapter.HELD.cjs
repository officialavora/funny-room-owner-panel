'use strict';
const {createHash}=require('node:crypto');
const keys=(o,k)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const ids=['normal-500','merchant-1000','merchant-2000','merchant-3000','merchant-5000','merchant-10000'];
const baseUsd=[50000,100000,200000,300000,500000,1000000],baseBps=[1500,1800,2100,2400,2700,3000];
// Held local bridge; composition root only. The caller may supply nonce, never a projection or lane.
function createSellerPublicWireAdapter({readTrustedProjection=()=>null,now=()=>Date.now()}={}){
 return function read(p_nonce){
  try{
   if(typeof p_nonce!=='string'||!/^[0-9a-f]{64}$/.test(p_nonce))return null;
   // Internal model accepts 128-bit nonce. Domain-separated SHA256 binds all 256 public bits.
   const internalNonce=createHash('sha256').update('funnyroom.seller-cas-model-nonce.v1\n'+p_nonce).digest('hex').slice(0,32);
   const r=readTrustedProjection({nonce:internalNonce});
   if(!keys(r,['schema','environment','nonce','policyRevision','visibilityRevision','checkedAt','coinsPerUsd','packages'])||r.schema!=='funnyroom.public-seller-preview.v1'||r.environment!=='production'||r.nonce!==internalNonce||r.coinsPerUsd!==1000000||!Number.isSafeInteger(r.policyRevision)||r.policyRevision<2||!Number.isSafeInteger(r.visibilityRevision)||r.visibilityRevision<1||typeof r.checkedAt!=='string'||!Array.isArray(r.packages)||r.packages.length!==6)return null;
   const t=Date.parse(r.checkedAt),current=now();
   if(!Number.isFinite(t)||!Number.isFinite(current)||new Date(t).toISOString()!==r.checkedAt||t>current||current-t>8000)return null;
   let last=0;
   const rows=r.packages.map((x,i)=>{
    if(!keys(x,['id','kind','usdCents','bonusBps','totalCoins'])||x.id!==ids[i]||x.kind!==(i?'merchant':'normal')||!Number.isSafeInteger(x.usdCents)||x.usdCents<100||x.usdCents>10000000||x.usdCents<=last||!Number.isSafeInteger(x.bonusBps)||x.bonusBps<0||x.bonusBps>10000||r.policyRevision===2&&(x.usdCents!==baseUsd[i]||x.bonusBps!==baseBps[i]))throw Error('INVALID_ROW');
    last=x.usdCents;
    const total=BigInt(x.usdCents)*(10000n+BigInt(x.bonusBps));
    if(!Number.isSafeInteger(x.totalCoins)||BigInt(x.totalCoins)!==total)throw Error('INVALID_TOTAL');
    return {id:x.id,kind:x.kind,usdCents:x.usdCents,bonusBps:x.bonusBps,totalCoins:String(total)};
   });
   return {schema:'funnyroom.coin-seller.public-preview.v1',environment:'production',nonce:p_nonce,policyRevision:String(r.policyRevision),visibilityRevision:String(r.visibilityRevision),checkedAt:r.checkedAt,coinsPerUsd:r.coinsPerUsd,rows};
  }catch{return null;}
 };
}
module.exports={createSellerPublicWireAdapter};
