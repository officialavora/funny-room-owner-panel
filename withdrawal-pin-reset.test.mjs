import test from 'node:test';
import assert from 'node:assert/strict';
import {showWithdrawalPinReset} from './withdrawal-pin-reset.mjs';
class Element{constructor(tag){this.tag=tag;this.children=[];this.value='';}append(...v){this.children.push(...v);}replaceChildren(...v){this.children=[...v];}setAttribute(){} }
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('Owner reset binds checked ID and revision, confirms, and never renders a PIN',async()=>{
 globalThis.document={createElement:tag=>new Element(tag)};globalThis.confirm=()=>true;
 const root=new Element('root'),calls=[];let approved=false;
 showWithdrawalPinReset({root,isCurrent:()=>true,rpc:async(name,args)=>{calls.push({name,args});approved=args.p_action==='approve';return {publicId:args.p_public_id,configured:true,revision:approved?'2':'1',requestedAt:'2026-12-21T10:00:00Z',approvedAt:approved?'2026-12-21T10:01:00Z':null};}});
 const kids=root.children[0].children,inputs=kids.filter(x=>x.tag==='input'),buttons=kids.filter(x=>x.tag==='button'),status=kids.findLast(x=>x.tag==='p');
 inputs[0].value='100742';inputs[0].oninput();inputs[1].value='Verified identity through support';inputs[1].oninput();buttons[0].onclick();await tick();
 assert.equal(buttons[1].disabled,false);buttons[1].onclick();await tick();assert.equal(calls.length,2);assert.equal(calls[1].args.p_expected_revision,'1');assert.equal(calls[1].args.p_reason,inputs[1].value);assert.ok(status.textContent.includes('sign out'));assert.ok(!JSON.stringify(root).includes('pin_hash'));
 inputs[0].value='100743';inputs[0].oninput();assert.equal(buttons[1].disabled,true);buttons[1].onclick();await tick();assert.equal(calls.length,2);
});
test('editing ID during lookup discards stale response and leaves lookup usable',async()=>{
 globalThis.document={createElement:tag=>new Element(tag)};let resolve;
 const root=new Element('root');showWithdrawalPinReset({root,isCurrent:()=>true,rpc:()=>new Promise(r=>resolve=r)});
 const kids=root.children[0].children,inputs=kids.filter(x=>x.tag==='input'),buttons=kids.filter(x=>x.tag==='button');
 inputs[0].value='100742';buttons[0].onclick();inputs[0].value='100743';inputs[0].oninput();resolve({publicId:'100742',configured:true,revision:'1',requestedAt:'now',approvedAt:null});await tick();assert.equal(buttons[0].disabled,false);assert.equal(buttons[1].disabled,true);
});
