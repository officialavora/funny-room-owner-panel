'use strict';
const {createHash}=require('node:crypto');
const clone=x=>JSON.parse(JSON.stringify(x));
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===k.split(' ').sort().join('|');
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const ids=['normal-500','merchant-1000','merchant-2000','merchant-3000','merchant-5000','merchant-10000'];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const pg=x=>Array.isArray(x)?'['+x.map(pg).join(', ')+']':x!==null&&typeof x==='object'?'{'+Object.keys(x).sort((a,b)=>Buffer.byteLength(a)-Buffer.byteLength(b)||Buffer.compare(Buffer.from(a),Buffer.from(b))).map(k=>JSON.stringify(k)+': '+pg(x[k])).join(', ')+'}':JSON.stringify(x);
const digest=(x,alg='sha256')=>createHash(alg).update(pg(x)).digest('hex');
const immutable=x=>Object.freeze(clone(x));
const eq=(a,b)=>digest(a)===digest(b);
const lanes=['staging','production'];
function rows(packages){
 need(Array.isArray(packages)&&packages.length===6,'SIX_PACKAGES');
 let prev=0;
 return packages.map((p,i)=>{
  need(keys(p,'id kind enabled bonusBps usdCents')&&p.id===ids[i]&&p.kind===(i?'merchant':'normal')&&p.enabled===true,'PACKAGE_IDENTITY');
  need(Number.isSafeInteger(p.usdCents)&&p.usdCents>prev&&p.usdCents<=10000000&&Number.isSafeInteger(p.bonusBps)&&p.bonusBps>=0&&p.bonusBps<=10000,'PACKAGE_BOUNDS');
  prev=p.usdCents;
  const total=p.usdCents*(10000+p.bonusBps);
  need(Number.isSafeInteger(total),'TOTAL');
  return {id:p.id,kind:p.kind,usdCents:p.usdCents,bonusBps:p.bonusBps,totalCoins:total};
 });
}
function config(c){
 need(keys(c,'brand schema version channels packages countries termsState catalogKind coinsPerUsd checkoutOpen applicationOpen allowedCountries countryOverrides')&&c.brand==='Funny Room'&&c.schema===1&&Number.isSafeInteger(c.version)&&c.version>=2&&c.catalogKind==='public_preview'&&c.coinsPerUsd===1000000&&c.checkoutOpen===false&&c.applicationOpen===false&&c.termsState==='not_configured'&&Array.isArray(c.channels)&&c.channels.length===0&&Array.isArray(c.allowedCountries)&&c.allowedCountries.length===0&&keys(c.countryOverrides,'')&&Array.isArray(c.countries),'HELD_CONFIG');
 rows(c.packages);return c;
}
function snapshot(c){return {policyRevision:c.version,coinsPerUsd:c.coinsPerUsd,packages:rows(c.packages)}}
function cas(c){return {revision:c.version,md5:digest(c,'md5')}}
function createModel(initial,{requireFounder=()=>false,verifyTrustedReceipt=()=>false,readVisibility=()=>null,now=()=>Date.now()}={}){
 // Trusted callbacks are composition-root dependencies, NEVER browser arguments.
 const base=config(clone(initial));need(base.version===2&&digest(base,'md5')==='30e800c123eab146bbec16b3748df613','EXACT_BASE');
 const state={lanes:Object.fromEntries(lanes.map(l=>[l,{canonical:clone(base),draft:{revision:2,packages:clone(base.packages)},history:[]} ])),publicPointer:{revision:2,snapshot:snapshot(base)},publicHistory:[],ops:new Map()};
 state.publicPointer.sha=digest(state.publicPointer.snapshot);
 const auth=(ctx,l)=>need(requireFounder(ctx,l)===true,'FOUNDER_REQUIRED');
 const get=l=>state.lanes[l];
 const pubCAS=()=>({revision:state.publicPointer.revision,sha:state.publicPointer.sha});
 const readState=()=>clone({lanes:state.lanes,publicPointer:state.publicPointer,publicHistory:state.publicHistory,operations:[...state.ops.values()]});
 const expected=(l,o)=>{need(eq(cas(get(l).canonical),o.expected[l].canonical)&&eq({revision:get(l).draft.revision,sha:digest(get(l).draft.packages)},o.expected[l].draft),'STALE_LANE_CAS')};
 const input=o=>{
  need(keys(o,'id expected packages reason')&&uuid.test(o.id)&&typeof o.reason==='string'&&o.reason.trim().length>=3&&o.reason.length<=240,'REQUEST_SHAPE');
  need(keys(o.expected,'staging production public')&&lanes.every(l=>keys(o.expected[l],'canonical draft')&&keys(o.expected[l].canonical,'revision md5')&&keys(o.expected[l].draft,'revision sha'))&&keys(o.expected.public,'revision sha'),'EXPECTED_SHAPE');
  rows(o.packages);
 };
 function saveDraft(ctx,l,expectedRevision,packages){
  need(lanes.includes(l),'LANE');auth(ctx,l);rows(packages);
  need(![...state.ops.values()].some(o=>!['published','aborted'].includes(o.status)),'OPERATION_IN_PROGRESS');
  const d=get(l).draft;need(d.revision===expectedRevision,'STALE_DRAFT');
  d.revision++;d.packages=clone(packages);return clone(d);
 }
 function begin(ctx,o){
  auth(ctx,'staging');input(o);
  const prior=state.ops.get(o.id), requestHash=digest(o);
  if(prior){need(prior.requestHash===requestHash,'ID_CONFLICT');return clone(prior)}
  need(![...state.ops.values()].some(v=>!['published','aborted'].includes(v.status)),'OPERATION_IN_PROGRESS');
  need(eq(pubCAS(),o.expected.public),'STALE_PUBLIC_CAS');lanes.forEach(l=>expected(l,o));
  need(lanes.every(l=>eq(get(l).draft.packages,o.packages)),'DRAFT_MISMATCH');
  const next=Math.max(...lanes.map(l=>get(l).canonical.version),state.publicPointer.revision)+1;
  const rec={id:o.id,requestHash,status:'stage_committed',request:clone(o),prior:Object.fromEntries(lanes.map(l=>[l,clone(get(l))])),next,contentSha:digest(rows(o.packages))};
  apply('staging',rec);state.ops.set(o.id,rec);return clone(rec);
 }
 function apply(l,r){
  const s=get(l),next=config({...clone(s.canonical),version:r.next,packages:clone(r.request.packages)});
  s.history.push({type:'approve',id:r.id,canonical:clone(s.canonical),draft:clone(s.draft)});
  s.canonical=next;s.draft={revision:s.draft.revision+1,packages:clone(next.packages)};
 }
 function checkApplied(l,r){const s=get(l);need(eq(s.canonical,{...r.prior[l].canonical,version:r.next,packages:r.request.packages})&&eq(s.draft,{revision:r.prior[l].draft.revision+1,packages:r.request.packages}),'COMMITTED_CAS_CHANGED')}
 function receipt(l,r){
  checkApplied(l,r);
  const expectedReceipt={schema:'seller-approved-server-receipt.v1',environment:l,operationId:r.id,requestHash:r.requestHash,revision:r.next,canonicalMd5:cas(get(l).canonical).md5,contentSha:r.contentSha,displayOnly:true,checkoutOpen:false,applicationOpen:false};
  // Adapter must authenticate actual remote receipt, bind all fields and return strict true.
  // No receipt body is accepted from the caller.
  need(verifyTrustedReceipt(l,immutable(expectedReceipt))===true,'TRUSTED_RECEIPT_REQUIRED');
 }
 function approveProduction(ctx,id){
  auth(ctx,'production');const r=state.ops.get(id);need(r,'UNKNOWN_ID');
  if(['production_committed','published'].includes(r.status))return clone(r);
  need(r.status==='stage_committed','WRONG_PHASE');receipt('staging',r);expected('production',r.request);
  need(eq(pubCAS(),r.request.expected.public),'STALE_PUBLIC_CAS');
  apply('production',r);r.status='production_committed';return clone(r);
 }
 function publish(ctx,id){
  auth(ctx,'production');const r=state.ops.get(id);need(r,'UNKNOWN_ID');
  if(r.status==='published')return clone(r);
  need(r.status==='production_committed','WRONG_PHASE');receipt('staging',r);receipt('production',r);
  need(eq(pubCAS(),r.request.expected.public),'STALE_PUBLIC_CAS');
  const snap=snapshot(get('production').canonical);
  need(eq(snap,snapshot(get('staging').canonical))&&digest(snap.packages)===r.contentSha,'LANE_MISMATCH');
  state.publicHistory.push(clone(state.publicPointer));
  state.publicPointer={revision:r.next,snapshot:clone(snap),sha:digest(snap)};
  r.status='published';return clone(r);
 }
 function rollback(ctx,id){
  auth(ctx,'staging');auth(ctx,'production');const r=state.ops.get(id);need(r,'UNKNOWN_ID');
  if(r.status==='aborted')return clone(r);
  need(['stage_committed','production_committed'].includes(r.status)&&eq(pubCAS(),r.request.expected.public),'ROLLBACK_NOT_ALLOWED');
  const affected=r.status==='stage_committed'?['staging']:lanes;
  affected.forEach(l=>{checkApplied(l,r);receipt(l,r)});
  const rev=Math.max(...lanes.map(l=>get(l).canonical.version))+1;
  for(const l of affected){
   const s=get(l);s.history.push({type:'compensate',id:r.id,canonical:clone(s.canonical),draft:clone(s.draft)});
   s.canonical=config({...clone(r.prior[l].canonical),version:rev});
   s.draft={revision:s.draft.revision+1,packages:clone(r.prior[l].draft.packages)};
  }
  r.status='aborted';return clone(r);
 }
 function readPublic({nonce}={}){
  const v=readVisibility();
  if(!keys(v,'siteEnabled sellerVisible revision')||v.siteEnabled!==true||v.sellerVisible!==true||!Number.isSafeInteger(v.revision)||v.revision<1||typeof nonce!=='string'||!/^[0-9a-f]{32}$/.test(nonce))return null;
  const p=state.publicPointer,s=p.snapshot;
  if(p.sha!==digest(s)||p.revision!==s.policyRevision||!keys(s,'policyRevision coinsPerUsd packages')||s.coinsPerUsd!==1000000)return null;
  const rechecked=rows(s.packages.map(({id,kind,usdCents,bonusBps})=>({id,kind,usdCents,bonusBps,enabled:true})));
  if(!eq(rechecked,s.packages))return null;
  return {schema:'funnyroom.public-seller-preview.v1',environment:'production',nonce,policyRevision:s.policyRevision,visibilityRevision:v.revision,checkedAt:new Date(now()).toISOString(),coinsPerUsd:s.coinsPerUsd,packages:clone(s.packages)};
 }
 return {saveDraft,begin,approveProduction,publish,rollback,readPublic,readState};
}
module.exports={createModel,digest,rows,cas};
