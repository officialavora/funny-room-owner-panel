import test from 'node:test';import assert from 'node:assert/strict';
import {validatePolicyNoticeControl,preparePolicyNoticeControlSave} from '../owner-policy-change-notice-control.mjs';
import {previewVisibilityChanges} from '../owner-public-site-visibility.mjs';
import {keys} from '../download/public-site-visibility.mjs';
const off={enabled:false,revision:'1',qualified:false,environment:'staging',mode:'in_app_only'};
test('OFF receipt exact, reject unmatched lane, push, private IDs and unqualified enabled',()=>{
 assert.equal(validatePolicyNoticeControl(off,'staging'),off);
 for(const x of [{...off,enabled:true},{...off,environment:'production'},{...off,mode:'push'},{...off,user_id:'wrong'}])assert.throws(()=>validatePolicyNoticeControl(x,'staging'));
});
test('unqualified activation and unchanged OFF rejected; qualified CAS only',()=>{
 assert.throws(()=>preparePolicyNoticeControlSave(off,'staging',true,'audit reason'));
 assert.throws(()=>preparePolicyNoticeControlSave(off,'staging',false,'audit reason'));
 assert.deepEqual(preparePolicyNoticeControlSave({...off,qualified:true},'staging',true,'audit reason'),{p_enabled:true,p_expected_revision:'1',p_reason:'audit reason'});
 assert.throws(()=>preparePolicyNoticeControlSave({...off,qualified:true},'staging',true,'a'));
});
test('effective visibility preview only Show/Hide, no deletion or App Rules, no-op empty',()=>{
 const before={site_enabled:true,sections:Object.fromEntries(keys.map(k=>[k,true]))},after={...before,sections:{...before.sections,'policy-rewards':false}};
 const changes=previewVisibilityChanges(before,after);
 assert.ok(changes.some(x=>x.section==='policy-reward-cp'&&x.operation==='hide'));
 assert.ok(changes.every(x=>['show','hide'].includes(x.operation)&&x.section!=='policy-app-rules'));
 assert.deepEqual(previewVisibilityChanges(before,before),[]);
});
