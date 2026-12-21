import test from 'node:test';
import assert from 'node:assert/strict';
import {POLICY_DOCUMENTS,POLICY_LOCALE_MANIFEST,certifiedPolicyLocales,policyDocumentHref,mountPolicyDocumentChooser} from './policy-document-locales.mjs';
const english=POLICY_LOCALE_MANIFEST[0], bundle=POLICY_DOCUMENTS.join(' ');
const urdu={language:'ur',nativeName:'اردو',direction:'rtl',folder:'ur',published:true,certified:bundle};
test('certified enabled manifest shows only real EN/HI/AR complete sets',()=>{
 assert.deepEqual(certifiedPolicyLocales().map(x=>x.language),['en','hi','ar']);
 assert.equal(policyDocumentHref('ur','privacy'),null);
 assert.equal(policyDocumentHref('en','privacy'),'./policies/privacy/');
 assert.equal(policyDocumentHref('ar','child-safety'),'./policies/ar/child-safety/');
});
test('an incomplete or unapproved language cannot redirect a user',()=>{
 for(const broken of [{...urdu,published:false},{...urdu,direction:'ltr'},{...urdu,folder:'../outside'},{...urdu,certified:'privacy terms'},{...urdu,certified:'privacy terms community child-safety delete-account delete-account'}]){
  assert.equal(policyDocumentHref('ur','privacy',[english,broken]),null);
 }
 assert.equal(policyDocumentHref('ur','../other',[english,urdu]),null);
 assert.equal(policyDocumentHref('ur','privacy',[english,urdu]),'./policies/ur/privacy/');
 assert.equal(certifiedPolicyLocales([english,urdu]).find(x=>x.language==='ur').direction,'rtl');
});
function fixture(saved){
 let changed, current=saved;
 const label={hidden:true}, picker={replaceChildren(...items){this.options=items},addEventListener(_k,fn){changed=fn}}, a={dataset:{policySlug:'privacy'},setAttribute(k,v){this[k]=v}};
 const doc={createElement:()=>({}),querySelectorAll:()=>[a]};
 const win={localStorage:{getItem:()=>current,setItem:(_k,v)=>{current=v}}};
 return {label,picker,a,doc,win,changed:()=>changed(),get:()=>current};
}
test('native names, accessibility direction, recovery and persistence stay constrained',()=>{
 const f=fixture('not-enabled');
 assert.deepEqual(mountPolicyDocumentChooser(f).codes,['en','hi','ar']);
 assert.deepEqual(f.picker.options.map(x=>[x.textContent,x.dir]),[['English','ltr'],['हिन्दी','ltr'],['العربية','rtl']]);
 assert.equal(f.a.href,'./policies/privacy/');assert.equal(f.label.hidden,false);
 f.picker.value='ar';f.changed();assert.equal(f.get(),'ar');assert.equal(f.picker.dir,'rtl');assert.equal(f.a.hreflang,'ar');
 assert.equal(f.a.href,'./policies/ar/privacy/');
 const g=fixture(f.get());mountPolicyDocumentChooser(g);assert.equal(g.a.href,'./policies/ar/privacy/');
 const bad=fixture('ur');Object.defineProperty(bad.win,'localStorage',{get(){throw Error('blocked')}});
 mountPolicyDocumentChooser(bad);assert.equal(bad.a.href,'./policies/privacy/');bad.changed();
});
