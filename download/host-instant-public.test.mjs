import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateHostInstantSnapshot, readHostInstantPublicSnapshot} from './host-instant-public.mjs';
const config=JSON.parse(readFileSync(new URL('./data/host-instant-public.json',import.meta.url),'utf8'));
const checkDate=Date.parse(config.publishedAt)+1000;
const copy=()=>structuredClone(config);
test('exact public Host schedule shows only configured amounts with payout OFF',()=>{
 const got=validateHostInstantSnapshot(config,checkDate);
 assert.equal(got.enabled,false);
 assert.equal(got.tiers.length,20);
 assert.deepEqual(got.tiers[0],{minimumCoins:5000000,hostUsdMinor:250});
 assert.deepEqual(got.tiers.at(-1),{minimumCoins:5000000000,hostUsdMinor:250000});
});
test('malformed, unapproved, expired or wrong-environment rates remain hidden',()=>{
 assert.equal(validateHostInstantSnapshot(config,Date.parse(config.validUntil)),null);
 for(const k of ['publicApproved','schema','environment','region','program','currency']){
   const x=copy();x[k]=null;assert.equal(validateHostInstantSnapshot(x,checkDate),null,k);
 }
 const x=copy();x.tiers[1].minimumCoins=x.tiers[0].minimumCoins;assert.equal(validateHostInstantSnapshot(x,checkDate),null);
 const pii=copy();pii.privateToken='not public';assert.equal(validateHostInstantSnapshot(pii,checkDate),null);
});
test('fetch is anonymous, same-origin HTTPS, no cache or redirect',async()=>{
 const url=new URL('https://officialavora.github.io/funny-room-owner-panel/download/#policy-host');
 const win={location:url};
 const got=await readHostInstantPublicSnapshot(win,async(href,req)=>{
   assert.equal(href,'https://officialavora.github.io/funny-room-owner-panel/download/data/host-instant-public.json');
   assert.equal(req.credentials,'omit');assert.equal(req.redirect,'error');assert.equal(req.cache,'no-store');
   return {ok:true,url:href,headers:new Headers({'content-type':'application/json'}),text:async()=>JSON.stringify(config)};
 },checkDate);
 assert.equal(got.tiers.length,20);
});
