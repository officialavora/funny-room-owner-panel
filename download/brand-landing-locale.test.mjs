import test from 'node:test';import assert from 'node:assert/strict';import {mountLandingLocale,landingText} from './landing-locale.mjs';
const all='en hi ar ur bn ru id ne tr es fr ja fil pa ml bho ta as gu te mai mr kn or fa kok sw sd zh doi pt ko it nl pl sv da nb ms th vi de fi el ro he uk cs'.split(' ');
function mount(search,saved='ar'){
 let text={nodeValue:'All Policy & Rewards',parentElement:{closest:()=>null}},done=false;
 let doc={body:{dataset:{}},documentElement:{},title:'',createTreeWalker:()=>({nextNode:()=>done?null:(done=true,text)}),querySelectorAll:()=>[],getElementById:()=>null};
 let writes=[],picker={value:'en'},win={location:{search},localStorage:{getItem:()=>saved,setItem:(key,val)=>writes.push(val)}};
 assert.ok(mountLandingLocale({doc,win,picker}));return{doc,picker,text,writes};
}
for(const language of all)test('explicit carried '+language+' is applied to actual landing text and direction',()=>{const x=mount('?lang='+language);assert.equal(x.picker.value,language);assert.equal(x.doc.documentElement.lang,language);assert.equal(x.doc.documentElement.dir,['ar','ur','fa','sd','he'].includes(language)?'rtl':'ltr');assert.equal(x.text.nodeValue,landingText('policy.all',language));assert.equal(x.writes.at(-1),language);});
test('duplicate or unknown locale never overrides existing saved choice',()=>{for(const query of ['?lang=unknown','?lang=hi&lang=ar','?url=https://evil.test']){const x=mount(query,'ur');assert.equal(x.picker.value,'ur');assert.equal(x.text.nodeValue,landingText('policy.all','ur'));}});
