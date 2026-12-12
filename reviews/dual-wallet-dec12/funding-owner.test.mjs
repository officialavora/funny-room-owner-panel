import test from 'node:test';
import assert from 'node:assert/strict';
import {createFundingOwner} from './funding-owner.mjs';
const policy={game:'ludo',revision:1,demo_enabled:true,main_enabled:false,adapter_ready:false};
function setup({ready=false,fail=false}={}) {
 const calls=[];let current=true;
 const c=createFundingOwner({environment:'staging',isCurrent:()=>current,uuid:()=> 'same-request',rpc:async(name,p)=>{calls.push(p);if(!p.p_request)return {data:[{...policy,adapter_ready:ready}]};if(fail)throw Error('TIMEOUT');return {data:{...policy,adapter_ready:ready,revision:2,demo_enabled:p.p_demo,main_enabled:p.p_main}}}});
 return {c,calls,change:()=>{current=false}};
}
test('unready engine cannot be switched to main',async()=>{const {c,calls}=setup();await c.load();await assert.rejects(c.save({game:'ludo',demo:true,main:true,reason:'activate'}),/ADAPTER_NOT_READY/);assert.equal(calls.length,1)});
test('configuration save requires explicit booleans and reason',async()=>{const {c}=setup();await c.load();await assert.rejects(c.save({game:'ludo',demo:'true',main:false,reason:'x'}),/INVALID_POLICY_CHANGE/)});
test('authorized save sends revision and request identity',async()=>{const {c,calls}=setup({ready:true});await c.load();const r=await c.save({game:'ludo',demo:true,main:true,reason:'stage acceptance'});assert.equal(r.main_enabled,true);assert.equal(calls[1].p_revision,1);assert.equal(c.pending,null)});
test('timeout retry preserves exact identity/payload/revision',async()=>{const {c,calls}=setup({fail:true});await c.load();await assert.rejects(c.save({game:'ludo',demo:false,main:false,reason:'pause demo'}));await assert.rejects(c.save({game:'ludo',demo:true,main:false,reason:'different'}),/PREVIOUS_SAVE/);await assert.rejects(c.retry(),/TIMEOUT/);assert.deepEqual(calls[1],calls[2])});
test('environment/account change blocks subsequent writes',async()=>{const {c,change}=setup();await c.load();change();await assert.rejects(c.save({game:'ludo',demo:false,main:false,reason:'pause'}),/CONTEXT_CHANGED/)});
