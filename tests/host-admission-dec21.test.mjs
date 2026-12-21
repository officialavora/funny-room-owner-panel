import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {instantHostControls:controls}=await import('data:text/javascript;base64,'+readFileSync(new URL('../salary-policy.js',import.meta.url)).toString('base64'));
const worker='usd-instant-host-v1';
for(const admitted of [true,false])for(const panel_enabled of [true,false]){
 test('admitted='+admitted+' panel='+panel_enabled,()=>{
 const r=controls({worker,admitted,panel_enabled});
 assert.equal(r.checked,panel_enabled);assert.equal(r.editable,admitted||panel_enabled);
 assert.equal(r.allowOn,admitted);assert.match(r.message,admitted?/admission YES/:/admission NO/);
 });
}
test('missing, malformed and unrelated worker never enable action',()=>{
 for(const x of [null,{worker,admitted:'false',panel_enabled:true},{worker:'other',admitted:true,panel_enabled:true}]){
 const r=controls(x);assert.equal(r.editable,false);assert.equal(r.checked,false);assert.equal(r.allowOn,false);
 }
});
