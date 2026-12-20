import test from 'node:test';
import assert from 'node:assert/strict';
import {showMerchantResolution} from '../merchant-resolution.mjs';
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.textContent='';this.value='';}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=[...items];}
 find(predicate){if(predicate(this))return this;for(const child of this.children){const result=child.find(predicate);if(result)return result;}}
}
const find=(root,tag,label)=>root.find(x=>x.tagName===tag&&(!label||x.textContent===label));
function rig(enabled=true){
 const root=new Element('root'), calls=[];let alive=true,policy={enabled,revision:1,hours:24,pre_cutover_excluded:true,effective_at:'2026-12-20T21:04:00Z'},status='pending',allowed=true;
 globalThis.document={createElement:tag=>new Element(tag)};globalThis.confirm=()=>allowed;
 const record={id:'fixture-id',found:true,source_account:'usd_wallet',amount_units:'10000000',status:'pending',updated_at:'2026-12-20T20:00:00Z',expires_at:'2026-12-21T20:00:00Z',can_review:true};
 const rpc=async(name,args={})=>{calls.push({name,args});switch(name){
 case 'owner_load_merchant_expiry_policy_v1':return policy;
 case 'load_withdrawal_policy':return {mode:'enabled',min_units:1000,max_units:10000000,allow_coins:false,allow_diamonds:true,allow_seller_balance:true,merchant_enabled:true,official_enabled:false};
 case 'owner_withdrawal_history':return [{request_id:record.id,user_name:'Synthetic fixture',user_public_id:'fixture',processing_route:'merchant',source_account:record.source_account,amount_units:record.amount_units,status,created_at:record.updated_at}];
 case 'owner_load_pending_merchant_resolution_v1':return record;
 case 'owner_update_merchant_expiry_policy_v1':assert.equal(args.p_expected_revision,policy.revision);policy={...policy,revision:policy.revision+1,enabled:args.p_enabled};return policy;
 case 'owner_resolve_pending_merchant_v1':assert.equal(args.p_expected_updated_at,record.updated_at);status=args.p_action==='cancel'?'cancelled':'rejected';return {id:record.id,refunded_units:record.amount_units,status};
 default:throw Error(name);
 }};
 return {root,calls,show:()=>showMerchantResolution({root,rpc,isCurrent:()=>alive}),retire:()=>alive=false,denyConfirm:()=>allowed=false};
}
const auditReason=(root,label)=>{const b=find(root,'button',label);assert(b,label);const findParent=n=>n.children.includes(b)?n:n.children.map(findParent).find(Boolean);const parent=findParent(root);find(parent,'input').value='Synthetic audited test only';return b;};
test('saved ON readback and exact-revision toggle, verified reload',async()=>{const h=rig();await h.show();assert(h.root.find(x=>x.textContent.includes('Saved switch: ON · revision 1')));const b=auditReason(h.root,'Turn auto refunds OFF');await b.onclick();assert(h.root.find(x=>x.textContent.includes('Saved switch: OFF · revision 2')));assert.equal(h.calls.filter(x=>x.name==='owner_update_merchant_expiry_policy_v1').length,1);});
test('pending reject and cancel use exact reserve version; terminal rows never offer review',async()=>{for(const [name,action] of [['Reject and refund','reject'],['Cancel and refund','cancel']]){const h=rig();await h.show();await find(h.root,'button','Review / cancel / reject').onclick();const b=auditReason(h.root,name);await b.onclick();assert.equal(h.calls.find(x=>x.name==='owner_resolve_pending_merchant_v1').args.p_action,action);assert(!find(h.root,'button','Review / cancel / reject'));}});
test('missing reason, declined confirm and stale page make no writes',async()=>{const h=rig();await h.show();const b=find(h.root,'button','Turn auto refunds OFF');await b.onclick();auditReason(h.root,'Turn auto refunds OFF');h.denyConfirm();await b.onclick();h.retire();await b.onclick();assert(!h.calls.some(x=>x.name==='owner_update_merchant_expiry_policy_v1'));});
