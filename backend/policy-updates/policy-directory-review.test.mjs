import test from 'node:test';
import assert from 'node:assert/strict';
import {createDirectoryFixture,parsePublishedDirectory,directoryNodes} from './policy-directory-review.mjs';
const now=()=>'2026-12-21T16:02:03Z';
const founder={id:'fixture-founder',environment:'staging'};
const another={id:'fixture-founder-2',environment:'staging'};
const member={id:'fixture-member',environment:'staging'};
const foreign={...founder,environment:'production'};
const first={slug:'member-guide',title:'Member Guide',body:'Plain text only.',order:20};
const second={slug:'community-program',title:'Community Program',body:'Another wording.',order:10};
const setup=()=>createDirectoryFixture({environment:'staging',isFounder:id=>[founder.id,another.id].includes(id),now,reservedSlugs:['host','app-rules','tips']});
test('Founder and same trusted environment required for writes and private audit',()=>{
 const a=setup();for(const x of [null,member,foreign])assert.throws(()=>a.save(x,first,0),/Founder required/);
 assert.throws(()=>a.audit(member),/Founder required/);
 assert.throws(()=>a.save(founder,{...first,slug:'tips'},0),/Invalid/);
 for(const body of ['<b>unsafe</b>','foo://example.invalid','Contact x@y.test','User ID:1234'])assert.throws(()=>a.save(founder,{...first,body},0),/Invalid/);
});
test('private save and exact approved preview, CAS, no old preview replay',()=>{
 const a=setup();assert.equal(a.save(founder,first,0),1);assert.deepEqual(a.read(),[]);
 assert.throws(()=>a.publish(founder,first,true),/preview/);
 const p=a.preview(founder,first.slug,1);
 assert.throws(()=>a.publish(founder,p,false),/preview/);
 assert.throws(()=>a.publish(another,p,true),/preview/);
 assert.equal(a.publish(founder,p,true),2);
 assert.throws(()=>a.publish(founder,p,true),/preview/);
 assert.throws(()=>a.save(founder,first,1),/revision/);
 assert.equal(a.save(founder,{...first,body:'Draft replacement.'},2),3);
 assert.equal(a.read()[0].body,first.body);
});
test('public receipt excludes private data; order and hide are scoped',()=>{
 const a=setup();for(const x of [first,second]){assert.equal(a.save(founder,x,0),1);assert.equal(a.publish(founder,a.preview(founder,x.slug,1),true),2);}
 const out=a.read();assert.deepEqual(out.map(x=>x.slug),[second.slug,first.slug]);
 assert.equal(parsePublishedDirectory([{...out[0],actorId:'private'}]),null);
 assert.equal(parsePublishedDirectory([out[0],out[0]]),null);
 assert.throws(()=>a.hide(founder,first.slug,1),/revision/);
 assert.equal(a.hide(founder,first.slug,2),3);assert.deepEqual(a.read().map(x=>x.slug),[second.slug]);
 assert.equal(a.audit(founder).at(-1).operation,'hide');
 assert.equal(a.preview(founder,first.slug,3).body,first.body);
});
test('read fixture builds safe public links outside reserved static roles',()=>{
 const a=setup();a.save(founder,first,0);a.publish(founder,a.preview(founder,first.slug,1),true);
 const doc={createElement(tag){return {tag,children:[],setAttribute(k,v){this[k]=v},append(...q){this.children.push(...q)}}}};
 const [n]=directoryNodes(doc,a.read(),['host']);
 assert.equal(n.anchor.href,'#policy-member-guide');assert.equal(n.anchor.textContent,first.title);
 assert.equal(n.section.children[1].textContent,first.body);
 assert.equal(directoryNodes(doc,a.read(),[first.slug]),null);
});
