import assert from 'node:assert/strict';
import {renderSvipCatalog,validateSvipCatalog,approvedPreview} from './svip-rewards-public.mjs';
class Node {
 constructor(tag){this.tagName=tag;this.children=[];this.textContent='';this.style={};this.attrs={};this.hidden=false;this.events={};}
 append(...n){this.children.push(...n)}
 replaceChildren(...n){this.children=n}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,v){this.events[k]=v}
 querySelectorAll(tag){return this.children.flatMap(n=>[...(n.tagName===tag?[n]:[]),...n.querySelectorAll(tag)])}
 querySelector(tag){return this.querySelectorAll(tag)[0]}
 pause(){this.paused=true}
}
const flat=n=>[n,...n.children.flatMap(flat)];
const now=Date.now(),ids=['svip-catalogue-list','svip-catalogue-status','svip-catalogue-summary'];
function doc(lang='en'){const nodes=Object.fromEntries(ids.map(k=>[k,new Node('div')]));return {documentElement:{lang},createElement:t=>new Node(t),getElementById:k=>nodes[k],nodes}}
const fixture=()=>({schema:'funnyroom.svip-rewards.public.v1',environment:'production',checkedAt:new Date(now).toISOString(),tiers:Array.from({length:10},(_,i)=>({tier:i+1,title:'Tier '+(i+1),days:i===1?30:15+i,dailyEnabled:false,dailyCoins:'0',purchaseCoins:'0',assets:[{kind:'badge',code:'badge_'+(i+1),title:'Badge '+i,previewUrl:null},...(i===0?[{kind:'entry',code:'entry_1',title:'Entry',previewUrl:'https://officialavora.github.io/funny-room-owner-panel/download/assets/svip-preview/entry_1-0123456789ab-preview.mp4'},{kind:'frame',code:'frame_1',title:'Frame',previewUrl:'https://example.com/original.png'}]:[])]}))});
const locales=["en","hi","ar","ur","bn","ru","id","ne","tr","es","fr","ja","fil","pa","ml","bho","ta","as","gu","te","mai","mr","kn","or","fa","kok","sw","sd","zh","doi","pt","ko","it","nl","pl","sv","da","nb","ms","th","vi","de","fi","el","ro","he","uk","cs"];
for(const locale of locales){let d=doc(locale),f=fixture();renderSvipCatalog(d,f,{now});let all=flat(d.nodes[ids[0]]);assert.equal(all.filter(n=>n.tagName==='h5').length,10,locale);assert.equal(all.filter(n=>n.tagName==='h4').length,2,locale);assert.equal(all.filter(n=>n.className==='svip-daily-state').length,1,locale);assert.equal(all.filter(n=>n.className==='svip-tier-duration')[1].textContent.startsWith('30 '),true,locale);assert.equal(all.filter(n=>n.tagName==='details').length,1,locale);assert.equal(all.filter(n=>n.tagName==='video'||n.tagName==='img').length,0,locale);assert.equal(all.filter(n=>n.tagName==='a').length,0,locale);}
let d=doc(),f=fixture();renderSvipCatalog(d,f,{now});let host=d.nodes[ids[0]],all=flat(host),details=all.find(n=>n.tagName==='details'),btn=flat(details).find(n=>n.tagName==='button');btn.onclick();all=flat(host);assert.equal(all.filter(n=>n.tagName==='video').length,1);assert.equal(all.find(n=>n.tagName==='video').src,f.tiers[0].assets[1].previewUrl);assert.equal(all.some(n=>n.src==='https://example.com/original.png'),false);assert.equal(all.find(n=>n.tagName==='video').attrs.controlsList,'nodownload noremoteplayback nofullscreen');btn.onclick();assert.equal(flat(host).filter(n=>n.tagName==='video').length,0);
f.tiers[3].dailyEnabled=true;f.tiers[3].dailyCoins='123';renderSvipCatalog(d,f,{now});all=flat(host);assert.equal(all.filter(n=>n.className==='svip-daily-state').length,10);assert.equal(all.filter(n=>n.className==='svip-daily-state').some(n=>n.textContent.includes('123')),true);assert.equal(all.some(n=>n.textContent.includes('Amounts are not set')),false);
f.tiers[3].dailyEnabled=false;renderSvipCatalog(d,f,{now});assert.equal(flat(host).some(n=>n.textContent.includes('123')),false);assert.equal(flat(host).some(n=>n.textContent.includes('Amounts are not set')),false);
f=fixture();f.checkedAt=new Date(now-61000).toISOString();renderSvipCatalog(d,f,{now});assert.equal(host.children.length,0);assert.ok(d.nodes[ids[1]].textContent);
f=fixture();f.tiers=[];renderSvipCatalog(d,f,{now});assert.equal(host.children.length,0);assert.ok(d.nodes[ids[1]].textContent);
assert.equal(approvedPreview('https://example.com/original.png','frame','frame_1'),null);
console.log('PASS: 48-locale numbered monthly list, isolated daily state and planned-only copy, protected lazy previews, invalid/stale/empty fail-closed.');