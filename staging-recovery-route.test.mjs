import {test} from 'node:test';import assert from 'node:assert/strict';
import {stagingRecoveryDestination,isExistingStageOwner,STAGE_OWNER_ID,STAGE_AUTH_URL} from './staging-recovery-route.mjs';
const root='https://officialavora.github.io/funny-room-owner-panel/';
const token=iss=>'header.'+Buffer.from(JSON.stringify({iss})).toString('base64url')+'.signature';
test('explicit Stage recovery and expired links stay on the official Stage recovery page',()=>{
 for(const hash of ['#type=recovery&access_token=original','#error_code=otp_expired'])assert.equal(stagingRecoveryDestination(root+'?environment=staging'+hash),root+'staging-recovery.html'+hash);
});
test('default-site redirect can route a Stage recovery without constructing a Live client',()=>{
 const hash='#type=recovery&access_token='+token(STAGE_AUTH_URL+'/auth/v1');assert.equal(stagingRecoveryDestination(root+hash),root+'staging-recovery.html'+hash);
});
test('ordinary login and Live recovery are not rerouted',()=>{
 for(const href of [root,root+'?environment=staging',root+'#type=recovery&access_token='+token('https://zspcgyhchaqpiyujyxqp.supabase.co/auth/v1'),root+'?environment=staging&environment=live#type=recovery'])assert.equal(stagingRecoveryDestination(href),null);
});
test('untrusted origin/path cannot become a recovery redirect',()=>{
 for(const href of ['https://example.com/?environment=staging#type=recovery',root+'nested/?environment=staging#type=recovery'])assert.equal(stagingRecoveryDestination(href),null);
});
test('password form is only for the existing verified Stage Founder',()=>{
 assert(isExistingStageOwner({id:STAGE_OWNER_ID,email:'officialavora7@gmail.com'}));assert(!isExistingStageOwner({id:'other',email:'officialavora7@gmail.com'}));assert(!isExistingStageOwner({id:STAGE_OWNER_ID,email:'someone@example.com'}));
});
