'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createModel,digest,cas}=require('./seller-cas-model.HELD.cjs');
const file=process.argv[2]; const sql=fs.readFileSync(file,'utf8');
const base=JSON.parse(sql.match(/UPDATE private\.coin_seller_catalog_v1 SET version=2,config='(.*?)'::jsonb/s)[1]);
let checks=0;
const ok=(x)=>{assert.ok(x);checks++},equal=(a,b)=>{assert.deepEqual(a,b);checks++},denied=(f,m)=>{assert.throws(f,new RegExp(m));checks++};
equal(digest(base,'md5'),'30e800c123eab146bbec16b3748df613');
const stage={lane:'staging'},prod={lane:'production'},both={lane:'both'};
const permit=new Set();let visible=true;
const factory=()=>createModel(base,{requireFounder:(ctx,l)=>ctx===both||(l==='staging'?ctx===stage:ctx===prod),verifyTrustedReceipt:(l,p)=>permit.has(l+':'+digest(p)),readVisibility:()=>({siteEnabled:visible,sellerVisible:visible,revision:1}),now:()=>Date.parse('2026-12-29T00:00:00Z')});
const nonce='0123456789abcdef0123456789abcdef';
const id='a1111111-1111-4111-8111-111111111111',id2='b1111111-1111-4111-8111-111111111111';
const packages=base.packages.map((p,i)=>({...p,bonusBps:p.bonusBps+i+1}));
const req=(m,id0=id,rows=packages)=>{const s=m.readState();return {id:id0,reason:'Synthetic display correction',packages:rows,expected:{...Object.fromEntries(['staging','production'].map(l=>[l,{canonical:cas(s.lanes[l].canonical),draft:{revision:s.lanes[l].draft.revision,sha:digest(s.lanes[l].draft.packages)}}])),public:{revision:s.publicPointer.revision,sha:s.publicPointer.sha}}}};
const trust=(l,record,m)=>{const s=m.readState();const p={schema:'seller-approved-server-receipt.v1',environment:l,operationId:record.id,requestHash:record.requestHash,revision:record.next,canonicalMd5:cas(s.lanes[l].canonical).md5,contentSha:record.contentSha,displayOnly:true,checkoutOpen:false,applicationOpen:false};permit.add(l+':'+digest(p))};
const drafts=m=>{for(const [l,c] of [['staging',stage],['production',prod]])m.saveDraft(c,l,m.readState().lanes[l].draft.revision,packages)};
const m=factory(), prior=m.readPublic({nonce});
equal(prior.packages.map(p=>p.totalCoins),[575000000,1180000000,2420000000,3720000000,6350000000,13000000000]);
equal(Object.keys(prior).sort(),['schema','environment','nonce','policyRevision','visibilityRevision','checkedAt','coinsPerUsd','packages'].sort());
for(const r of prior.packages)equal(Object.keys(r).sort(),['id','kind','usdCents','bonusBps','totalCoins'].sort());
equal(m.readPublic({nonce:'bad'}),null);visible=false;equal(m.readPublic({nonce}),null);visible=true;
denied(()=>createModel(base).begin(stage,req(m)),'FOUNDER_REQUIRED');
equal(createModel(base).readPublic({nonce}),null);
denied(()=>m.saveDraft({},'staging',2,packages),'FOUNDER_REQUIRED');
denied(()=>m.saveDraft(stage,'production',2,packages),'FOUNDER_REQUIRED');
denied(()=>m.begin(stage,req(m)),'DRAFT_MISMATCH');drafts(m);
const o=req(m);
denied(()=>m.begin(prod,o),'FOUNDER_REQUIRED');
denied(()=>m.begin(stage,{...o,id:'bad'}),'REQUEST_SHAPE');
denied(()=>m.begin(stage,{...o,receipt:{trusted:true}}),'REQUEST_SHAPE');
denied(()=>m.begin(stage,{...o,packages:packages.slice(1)}),'SIX_PACKAGES');
denied(()=>m.begin(stage,{...o,packages:packages.map((p,i)=>i? p:{...p,checkoutOpen:true})}),'PACKAGE_IDENTITY');
denied(()=>m.begin(stage,{...o,packages:packages.map((p,i)=>i? p:{...p,bonusBps:10001})}),'PACKAGE_BOUNDS');
denied(()=>m.begin(stage,{...o,packages:packages.map((p,i)=>i? p:{...p,usdCents:0})}),'PACKAGE_BOUNDS');
for(const l of ['staging','production']){for(const k of ['canonical','draft']){const x=structuredClone(o);x.expected[l][k].revision--;denied(()=>m.begin(stage,x),'STALE_LANE_CAS')}}
const stale=structuredClone(o);stale.expected.public.revision--;denied(()=>m.begin(stage,stale),'STALE_PUBLIC_CAS');
const r=m.begin(stage,o);equal(r.status,'stage_committed');equal(m.begin(stage,o),r);
denied(()=>m.begin(stage,{...o,reason:'different'}),'ID_CONFLICT');
denied(()=>m.begin(stage,{...o,id:id2}),'OPERATION_IN_PROGRESS');
denied(()=>m.saveDraft(stage,'staging',4,packages),'OPERATION_IN_PROGRESS');
equal(m.readPublic({nonce}),prior);equal(m.readState().lanes.production.canonical,base);
denied(()=>m.publish(prod,id),'WRONG_PHASE');denied(()=>m.approveProduction(stage,id),'FOUNDER_REQUIRED');
denied(()=>m.approveProduction(prod,id),'TRUSTED_RECEIPT_REQUIRED');
trust('production',r,m);denied(()=>m.approveProduction(prod,id),'TRUSTED_RECEIPT_REQUIRED');
permit.clear();trust('staging',r,m);const p=m.approveProduction(prod,id);equal(p.status,'production_committed');
equal(m.approveProduction(prod,id),p);equal(m.readPublic({nonce}),prior);
denied(()=>m.publish(prod,id),'TRUSTED_RECEIPT_REQUIRED');
trust('production',r,m);equal(m.publish(prod,id).status,'published');
equal(m.publish(prod,id).status,'published');equal(m.readState().publicHistory.length,1);
equal(m.readPublic({nonce}).policyRevision,3);equal(m.readPublic({nonce}).packages[0].bonusBps,1501);
denied(()=>m.rollback(both,id),'ROLLBACK_NOT_ALLOWED');
for(const l of ['staging','production']){const v=m.readState().lanes[l];equal(v.canonical.checkoutOpen,false);equal(v.canonical.applicationOpen,false);equal(v.canonical.channels,[]);equal(v.history[0].canonical,base);equal(v.history.length,1)}
const out=m.readPublic({nonce});out.packages[0].totalCoins=0;ok(m.readPublic({nonce}).packages[0].totalCoins>0);
for(const full of [false,true]){
 permit.clear();const x=factory();drafts(x);const a=x.begin(stage,req(x));
 denied(()=>x.rollback(both,id),'TRUSTED_RECEIPT_REQUIRED');trust('staging',a,x);
 if(full){x.approveProduction(prod,id);denied(()=>x.rollback(both,id),'TRUSTED_RECEIPT_REQUIRED');trust('production',a,x)}
 denied(()=>x.rollback(stage,id),'FOUNDER_REQUIRED');equal(x.rollback(both,id).status,'aborted');equal(x.rollback(both,id).status,'aborted');
 equal(x.readPublic({nonce}),prior);equal(x.readState().lanes.staging.canonical.packages,base.packages);equal(x.readState().lanes.staging.canonical.version,4);
 denied(()=>x.approveProduction(prod,id),'WRONG_PHASE');denied(()=>x.publish(prod,id),'WRONG_PHASE');
 equal(x.readState().lanes.staging.history.length,2);equal(x.readState().lanes.production.history.length,full?2:0);
 // New operation may reconcile differing compensation revisions, old ID stays closed.
 permit.clear();drafts(x);const b=x.begin(stage,req(x,id2));equal(b.next,5);trust('staging',b,x);x.approveProduction(prod,id2);trust('production',b,x);x.publish(prod,id2);equal(x.readPublic({nonce}).policyRevision,5);
}
console.log('PASS '+checks+' seller CAS model checks; isolated synthetic only');
