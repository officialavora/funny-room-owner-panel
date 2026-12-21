import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {POLICY_DOCUMENTS,certifiedPolicyLocales,policyDocumentHref,mountPolicyDocumentChooser} from '../../download/policy-document-locales.mjs';
import {REVIEW_ONLY_LOCALES,REVIEW_FIXTURE_MANIFEST} from './review-manifest.mjs';
const source=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const proof=JSON.parse(readFileSync(new URL('./provenance.json',import.meta.url),'utf8'));
const canonical='https://officialavora.github.io/funny-room-owner-panel/';
const policyPath=(language,slug)=>'download/policies/'+(language==='en'?'':language+'/')+slug+'/';
const blob=content=>createHash('sha1').update('blob '+Buffer.byteLength(content)+'\0').update(content).digest('hex');
const sha256=content=>createHash('sha256').update(content).digest('hex');
const originals=['en','hi','ar'];
const draftCodes=REVIEW_ONLY_LOCALES.map(x=>x.language);
const codes=[...originals,...draftCodes];
const dir=code=>['ur','ar'].includes(code)?'rtl':'ltr';
const byCode=new Map(REVIEW_FIXTURE_MANIFEST.map(row=>[row.language,row]));
const hrefs=html=>[...html.matchAll(/\bhref="([^"]+)"/g)].map(x=>x[1]);

test('only English, Hindi and Arabic are enabled in the real chooser; the 8 additions are test-only',()=>{
 assert.deepEqual(certifiedPolicyLocales().map(x=>x.language),originals);
 assert.deepEqual(certifiedPolicyLocales(REVIEW_FIXTURE_MANIFEST).map(x=>x.language),codes);
 assert.doesNotMatch(source('download/policy-hub.mjs'),/review-manifest|REVIEW_FIXTURE_MANIFEST/);
 for(const language of draftCodes){
  for(const slug of POLICY_DOCUMENTS){
   assert.equal(policyDocumentHref(language,slug),null);
   assert.equal(policyDocumentHref(language,slug,REVIEW_FIXTURE_MANIFEST),'./policies/'+language+'/'+slug+'/');
  }
 }
});
test('local review chooser alone offers the full native-name and direction set',()=>{
 let change;
 const label={hidden:true};
 const picker={replaceChildren(...items){this.options=items;},addEventListener(_event,fn){change=fn;}};
 const link={dataset:{policySlug:'privacy'},setAttribute(name,value){this[name]=value;}};
 const doc={createElement:()=>({}),querySelectorAll:()=>[link]};
 const win={localStorage:{getItem:()=>null,setItem(){}}};
 assert.deepEqual(mountPolicyDocumentChooser({doc,win,picker,label}).codes,originals);
 assert.deepEqual(mountPolicyDocumentChooser({doc,win,picker,label,manifest:REVIEW_FIXTURE_MANIFEST}).codes,codes);
 assert.deepEqual(picker.options.map(x=>[x.value,x.textContent,x.dir]),codes.map(code=>[code,byCode.get(code).nativeName,dir(code)]));
 picker.value='ur';change();assert.equal(link.href,'./policies/ur/privacy/');assert.equal(picker.dir,'rtl');
 picker.value='vi';change();assert.equal(link.href,'./policies/vi/privacy/');assert.equal(picker.dir,'ltr');
});
test('all 18 original legal pages retain exact Git content',()=>{
 assert.equal(proof.unchangedOriginals.length,18);
 for(const {path,blob:expected} of proof.unchangedOriginals)assert.equal(blob(source(path)),expected,path);
});
test('no partial draft route set or extra new slug',()=>{
 assert.equal(proof.documents.length,48);
 assert.equal(new Set(proof.documents.map(x=>x.path)).size,48);
 for(const code of draftCodes){
  assert.deepEqual(proof.documents.filter(x=>x.language===code).map(x=>x.slug),POLICY_DOCUMENTS);
 }
});
for(const {language,slug,path,bodySha256,sourceRef,sourceBlob} of proof.documents){
 test(language+'/'+slug+' keeps the original translation, language metadata and valid draft routes',()=>{
  const html=source(path), at=new URL(policyPath(language,slug),canonical);
  assert.equal(path,policyPath(language,slug)+'index.html');
  assert.match(sourceRef,/^[a-f0-9]{40}$/);assert.match(sourceBlob,/^[a-f0-9]{40}$/);
  assert.ok(html.includes('<html lang="'+language+'" dir="'+dir(language)+'">'));
  assert.match(html,/<meta name="robots" content="noindex">/);
  assert.ok(html.includes('rel="canonical" href="'+at.href+'"'));
  const body=html.match(/<main class="policy-document">[\s\S]*?<\/main>/)?.[0];assert.ok(body);
  assert.equal(sha256(body),bodySha256);
  const idList=s=>[...s.matchAll(/<section\s+id="([^"]+)"/g)].map(x=>x[1]);
  assert.deepEqual(idList(body),idList(source(policyPath('en',slug)+'index.html')));
  const policies=html.match(/<nav class="policy-links"[^>]*>[\s\S]*?<\/nav>/)?.[0];assert.ok(policies);
  assert.deepEqual(hrefs(policies).map(x=>new URL(x,at).href),POLICY_DOCUMENTS.map(x=>new URL(policyPath(language,x),canonical).href));
  const languages=html.match(/<nav class="policy-links policy-languages"[^>]*>[\s\S]*?<\/nav>/)?.[0];assert.ok(languages);
  const links=[...languages.matchAll(/<a lang="([^"]+)" hreflang="([^"]+)" dir="([^"]+)" href="([^"]+)"( aria-current="page")?>([^<]+)<\/a>/g)];
  assert.deepEqual(links.map(x=>x[1]),codes);
  for(const [,code,aka,destDir,href,selected,label] of links){
   assert.equal(aka,code);assert.equal(destDir,dir(code));
   assert.equal(new URL(href,at).href,new URL(policyPath(code,slug),canonical).href);
   assert.equal(Boolean(selected),code===language);assert.equal(label,byCode.get(code).nativeName);
  }
  assert.deepEqual(hrefs(html).filter(x=>x.endsWith('#download')).map(x=>new URL(x,at).href),Array(2).fill(new URL('download/#download',canonical).href));
  assert.equal(new URL(hrefs(html).find(x=>x.endsWith('styles.css')),at).href,new URL('download/styles.css',canonical).href);
  assert.ok(html.includes('mailto:officialavora7@gmail.com'));
  assert.match(body,/<small>\s*[^<]+(?:<time datetime="\d{4}-\d{2}-\d{2}">[^<]+<\/time>)?<\/small>/);
  if(slug==='delete-account')assert.ok(body.includes('mailto:officialavora7@gmail.com?subject=Funny%20Room%20%E2%80%94%20Delete%20account%20and%20data'));
 });
}
