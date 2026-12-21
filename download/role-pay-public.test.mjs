import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateRolePaySnapshot,renderRolePay} from './role-pay-public.mjs';
const read=(s)=>readFileSync(new URL(s,import.meta.url),'utf8');
const A=JSON.parse(read('./data/agency-commission-public.json')), B=JSON.parse(read('./data/bd-commission-public.json')),now=Math.max(Date.parse(A.publishedAt),Date.parse(B.publishedAt))+1000;
const create=tag=>({tag,children:[],attrs:{},appendChild(n){this.children.push(n)},replaceChildren(...x){this.children=x},setAttribute(k,v){this.attrs[k]=v}});
const root=create('div');root.ownerDocument={createElement:create};const all=n=>[n,...n.children.flatMap(all)];
test('official role snapshots stay separate with 20 verified rows and currency sign',()=>{
 const ag=validateRolePaySnapshot('agency',A,now),bd=validateRolePaySnapshot('bd',B,now);
 assert.equal(ag.aggregateMinimumUsdMinor,10000);assert.equal(ag.rateBps,2000);assert.equal(ag.tiers[0].commissionUsdMinor,50);assert.equal(ag.tiers.at(-1).commissionUsdMinor,50000);
 assert.equal(bd.minimumCompositeUsdMinor,30000);assert.equal(bd.rateBps,500);assert.deepEqual(ag.tiers.map(q=>q.targetCoins),bd.illustrations.map(q=>q.targetCoins));
 assert.deepEqual(bd.illustrations.map(row=>row.commissionUsdMinor),[...Array(11).fill(null),1500,2100,3000,4500,6000,7500,9000,10500,15000]);
 for(const lang of ['en','hi','ar']){
  renderRolePay(root,'agency',ag,{now,lang});assert.equal(all(root).filter(n=>n.tag==='tr').length,21);assert.ok(all(root).some(n=>n.tag==='td'&&n.textContent.startsWith('$')));
  renderRolePay(root,'bd',bd,{now,lang});assert.equal(all(root).filter(n=>n.tag==='tr').length,21);assert.equal(all(root).filter(n=>n.textContent==='—').length,11);
  assert.deepEqual(all(root).filter(n=>n.scope==='col').map(n=>n.textContent),['Tier','Target Coins','$']);
 }
});
test('wrong role, private extra keys, stale data and partial tiers fail closed',()=>{
 for(const [role,s] of [['agency',B],['bd',A],['agency',{...A,scope:'country'}],['agency',{...A,rateBps:1}],['agency',{...A,tiers:A.tiers.slice(1)}],['agency',{...A,privateId:'never'}],['bd',{...B,baseKey:'host_only'}]])assert.equal(validateRolePaySnapshot(role,s,now),null);
 assert.equal(validateRolePaySnapshot('agency',A,Date.parse(A.validUntil)),null);
});
test('Host has no Community Rules reference; standalone link remains in App Rules',()=>{
 const html=read('./index.html');const section=id=>html.match(new RegExp('<section class="policy-topic" id="policy-'+id+'"[\\s\\S]*?<\\/section>'))?.[0];
 assert.match(section('host'),/host-instant-public/);assert.doesNotMatch(section('host'),/policies\/community|Community Rules/);
 assert.match(section('agency'),/id="public-pay-agency"/);assert.doesNotMatch(section('agency'),/host-instant-public|public-pay-bd/);
 assert.match(section('bd'),/id="public-pay-bd"/);assert.doesNotMatch(section('bd'),/host-instant-public|public-pay-agency/);
 assert.match(section('app-rules'),/data-policy-slug="community"[^>]*>Community Rules/);
});
