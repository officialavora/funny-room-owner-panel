import test from 'node:test';
import assert from 'node:assert/strict';
import {validateFundingReadiness,fundingRowStatus} from '../owner-funding-readiness.mjs';
const row={game:'greedy',adapter_ready:true,demo_enabled:false,main_enabled:false,revision:'2'};
const prod=()=>({production_demo_gate:false,typed_play_api:true,policy_count:1,adapter_ready_count:1,demo_enabled_count:0,main_enabled_count:0,rows:[{...row}]});
test('Production and Staging response must match selected project',()=>{assert.deepEqual(validateFundingReadiness(prod(),'Production'),prod());assert.throws(()=>validateFundingReadiness(prod(),'Staging'));assert.doesNotThrow(()=>validateFundingReadiness({...prod(),production_demo_gate:null},'Staging'));});
test('readiness counts and field types are checked',()=>{for(const patch of [{policy_count:2},{adapter_ready_count:0},{demo_enabled_count:1},{main_enabled_count:1},{rows:[{...row,revision:2}]},{rows:[{...row,main_enabled:'false'}]}])assert.throws(()=>validateFundingReadiness({...prod(),...patch},'Production'));});
test('duplicate keys fail closed',()=>{assert.throws(()=>validateFundingReadiness({...prod(),policy_count:2,adapter_ready_count:2,rows:[row,row]},'Production'));});
test('server-ready never implies production released',()=>{assert.equal(fundingRowStatus(row,'Production',false),'Server adapter ready · new release held');assert.equal(fundingRowStatus({...row,demo_enabled:true},'Production',false),'Existing demo policy ON · new release held');assert.equal(fundingRowStatus({...row,adapter_ready:false},'Staging',null),'Adapter pending');});
