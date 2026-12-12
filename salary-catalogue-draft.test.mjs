import assert from 'node:assert/strict';import test from 'node:test';import {readFileSync} from 'node:fs';
import {showSalaryCatalogueDraft} from './salary-catalogue-draft.mjs';
const doc={createElement:tag=>({
 tag,ownerDocument:doc,children:[],value:'',checked:false,setAttribute(){},append(...x){this.children.push(...x);},replaceChildren(...x){this.children=x;},
 querySelectorAll(tags){return all(this).filter(x=>tags.split(',').includes(x.tag));}
})};
const all=node=>node.children.flatMap(x=>[x,...all(x)]);
test('web edits a confirmed draft, not the active salary or any payout',async()=>{
 const root=doc.createElement('div'),calls=[];
 const cat=JSON.parse(readFileSync(new URL('./backend/salary-catalogue/catalogue.json',import.meta.url),'utf8'));
 const prior={revision:0,draft:null,payable:false,catalogue:cat};
 await showSalaryCatalogueDraft({root,isCurrent:()=>true,rpc:async(name,args)=>{calls.push([name,args]);return args?{...prior,revision:1,draft:args.p_draft}:prior;}});
 const button=name=>all(root).find(x=>x.tag==='button'&&x.textContent===name);
 const field=prefix=>all(root).find(x=>x.tag==='label'&&x.textContent.trim()===prefix).children[0];
 await button('Open salary draft editor').onclick();
 await button('Save separate draft').onclick();
 assert.equal(calls.length,1);
 field('Country code or *').value='PK';
 field('Payment cadence to propose').value='every_15_days';
 field('Admin (%)').value='0.25';field('Admin minimum USD').value='10000';field('Include Admin').checked=true;
 field('Audit reason').value='Test display draft only';
 field('I reviewed these draft-only changes').checked=true;
 await button('Save separate draft').onclick();
 const [name,props]=calls[1];
 assert.equal(name,'owner_save_salary_catalogue_draft_v1');assert.equal(props.p_expected_revision,0);
 assert.equal(props.p_draft.scope,'PK');assert.equal(props.p_draft.cycle,'every_15_days');
 assert.equal(props.p_draft.tiers.length,20);assert.equal(props.p_draft.staff.find(r=>r.key==='admin').rateBps,25);
 assert.ok(!Object.hasOwn(props.p_draft,'payable'));
});
