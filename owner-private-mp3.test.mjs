import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPrivateMp3Control, validMp3State} from './owner-private-mp3.mjs';
const snapshot = {environment:'staging',panel_enabled:false,server_ready:true,revision:3};
test('accepts only the exact supported server state', () => {
  assert(validMp3State(snapshot));
  for (const patch of [{environment:'production'},{panel_enabled:1},{server_ready:null},{revision:0},{revision:1.5}])
    assert(!validMp3State({...snapshot,...patch}));
});
test('load reads actual status without saving the current preference', async () => {
  const calls=[];const c=createPrivateMp3Control({isCurrent:()=>true,rpc:async(...args)=>{calls.push(args);return snapshot;}});
  assert(await c.load());assert(c.model().canEnable);assert.equal(calls.length,1);
  assert.deepEqual(calls[0],['owner_stage_mp3_status_v1',{}]);
});
test('OFF and unready cannot be activated',async()=>{
 const calls=[];const c=createPrivateMp3Control({isCurrent:()=>true,rpc:async(...args)=>{calls.push(args);return {...snapshot,server_ready:false};}});
 assert(await c.load());assert.equal(await c.setEnabled(true),false);assert.equal(calls.length,1);
});
test('enabled music can be switched off when readiness is lost',async()=>{
 const calls=[];const c=createPrivateMp3Control({isCurrent:()=>true,rpc:async(name,args)=>{calls.push([name,args]);return name==='owner_stage_mp3_status_v1'?{...snapshot,panel_enabled:true,server_ready:false}:{...snapshot,server_ready:false,revision:4};}});
 assert(await c.load());assert(c.model().canDisable);assert(await c.setEnabled(false));
 assert.deepEqual(calls[1],['owner_set_stage_mp3_mode_v1',{p_enabled:false,p_expected_revision:3}]);
});
test('stale revisions or wrong outcomes never report a successful save',async()=>{
 for(const patch of [{revision:3},{panel_enabled:false},{environment:'production'}]){
 const c=createPrivateMp3Control({isCurrent:()=>true,rpc:async name=>name==='owner_stage_mp3_status_v1'?snapshot:{...snapshot,panel_enabled:true,revision:4,...patch}});
 assert(await c.load());assert.equal(await c.setEnabled(true),false);assert.equal(c.model().snapshot,null);
 }});
test('account or navigation change discards the late read',async()=>{
 let current=true,resolve;const c=createPrivateMp3Control({isCurrent:()=>current,rpc:()=>new Promise(r=>resolve=r)});
 const pending=c.load();current=false;resolve(snapshot);assert.equal(await pending,false);assert.equal(c.model().snapshot,null);
});
test('expired reads require refresh before any save',async()=>{
 let now=100;let calls=0;const c=createPrivateMp3Control({isCurrent:()=>true,now:()=>now,rpc:async()=>{calls++;return snapshot;}});
 assert(await c.load());now+=30001;assert.equal(await c.setEnabled(true),false);assert.equal(calls,1);
});
test('a second click cannot create overlapping mutations',async()=>{
 let resolve,calls=0;const c=createPrivateMp3Control({isCurrent:()=>true,rpc:async name=>{calls++;if(name==='owner_stage_mp3_status_v1')return snapshot;return new Promise(r=>resolve=r);}});
 assert(await c.load());const first=c.setEnabled(true);assert.equal(await c.setEnabled(true),false);resolve({...snapshot,panel_enabled:true,revision:4});assert(await first);assert.equal(calls,2);
});
test('uncertain mutations require a new read, without automatic retry',async()=>{
 let calls=0;const c=createPrivateMp3Control({isCurrent:()=>true,rpc:async name=>{calls++;if(name==='owner_stage_mp3_status_v1')return snapshot;throw Error('Network outcome unknown');}});
 assert(await c.load());assert.equal(await c.setEnabled(true),false);assert.equal(await c.setEnabled(true),false);assert.equal(calls,2);
});
