import test from 'node:test';
import assert from 'node:assert/strict';
import {showPolicyUpdates} from './policy-update-editor.mjs';

const doc={createElement:tag=>({
 tag,ownerDocument:doc,children:[],value:'',reportValidity:()=>true,setAttribute(){},
 append(...children){this.children.push(...children);},
 replaceChildren(...children){this.children=children;},
 get options(){return this.children;},
})};
const byTag=(node,tag)=>node.children.flatMap(child=>child.tag===tag?[child]:byTag(child,tag));
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test('Founder editor previews plain text, drafts separately, and publishes only on confirmation',async()=>{
 const rows=[],calls=[];
 let finishSave;
 const root=doc.createElement('div');
 await showPolicyUpdates({root,rpc:async(name,a)=>{
  if(name.includes('_list_'))return structuredClone(rows);
  calls.push([name,a]);
  if(name.includes('_save_'))return new Promise(resolve=>{finishSave=()=>{
   rows.push({key:a.p_key,title:a.p_title,body:a.p_body,revision:1,published:false});resolve(1);
  };});
  rows[0].published=true;rows[0].revision++;return 2;
 }});
 const [form]=byTag(root,'form'),[pick]=byTag(root,'select'),[key,title,confirm]=byTag(root,'input');
 const [body]=byTag(root,'textarea'),[save,publish]=byTag(root,'button'),[preview]=byTag(root,'details');
 assert.equal(publish.disabled,true);
 key.value='community-update';title.value='नया नोट';body.value='<b>plain text</b>';
 preview.open=true;preview.ontoggle();
 assert.equal(byTag(preview,'p')[0].textContent,'<b>plain text</b>');
 assert.deepEqual(byTag(preview,'b'),[]);
 form.onsubmit({preventDefault(){}});
 assert.equal(save.disabled,true);assert.equal(pick.disabled,true);assert.equal(calls.length,1);
 finishSave();await settle();
 assert.equal(save.disabled,false);assert.equal(pick.value,'community-update');assert.equal(publish.disabled,true);
 assert.equal(rows[0].published,false);
 confirm.checked=true;form.oninput();assert.equal(publish.disabled,false);
 publish.onclick();await settle();
 assert.equal(calls.length,2);assert.equal(calls[1][1].p_revision,1);assert.equal(rows[0].published,true);
 pick.value='';pick.onchange();assert.equal(key.value,'');assert.equal(publish.disabled,true);
});
