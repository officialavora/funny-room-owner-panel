import test from 'node:test';
import assert from 'node:assert/strict';
import {showRuntimeSwitches} from './runtime-switches.mjs';
const d={createElement:tag=>({tag,ownerDocument:d,children:[],value:'',checked:false,setAttribute(){},
 append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x}})};
const find=(e,tag)=>e.children.flatMap(x=>x.tag===tag?[x]:find(x,tag));
test('existing Settings screen route uses only reviewed switches, with reason and confirmation',async()=>{
 const root=d.createElement('div'),calls=[],row={key:'room_rocket',enabled:true,revision:'2026-12-08T00:00:00Z'};
 await showRuntimeSwitches({root,isCurrent:()=>true,back:()=>{},rpc:async(name,args)=>{
  calls.push([name,args]);return args?{...row,enabled:false}:[row];
 }});
 assert.equal(calls.length,1);
 const [section]=find(root,'section'),[why,checked]=find(section,'input'),[off]=find(section,'button');
 await off.onclick();assert.equal(calls.length,1);
 why.value='Fixture change';why.oninput();assert.equal(off.disabled,true);
 checked.checked=true;checked.onchange();assert.equal(off.disabled,false);
 await off.onclick();
 assert.deepEqual(calls[1],['owner_save_web_runtime_control_v1',{p_key:'room_rocket',p_enabled:false,p_expected_updated_at:row.revision,p_reason:'Fixture change'}]);
});
