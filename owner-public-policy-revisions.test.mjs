import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeBoundPolicyRpc, policyGearVisible, showFounderPolicySettings} from './owner-public-policy-revisions.mjs';
import {canonicalPolicyReader, parsePublicPolicyRows, publicPolicyRequest, mountPublishedPolicyFeed} from './download/policy-revisions.mjs';
const title='Published policy',body='Approved plain text',approved={title,body,publishedAt:'2026-12-21T13:00:00Z'};
const conf={content:'https://zspcgyhchaqpiyujyxqp.supabase.co',dataset:{publishableKey:'sb_publishable_fixture_only_here'}};
const stage='https://supaxsiylqysvzutwjrw.supabase.co';
test('canonical reader is anonymous, no fallback on previews, Staging or secret keys',()=>{
 const req=publicPolicyRequest(new URL(canonicalPolicyReader),conf);
 assert.equal(req.init.credentials,'omit');assert.equal(req.init.cache,'no-store');assert.equal(req.init.headers.Authorization,undefined);
 for(const [url,c] of [[canonicalPolicyReader,null],['https://review.invalid/download/',conf],[canonicalPolicyReader,{...conf,content:stage}],[canonicalPolicyReader,{...conf,dataset:{publishableKey:'sb_secret_for_fixture'}}]])assert.equal(publicPolicyRequest(new URL(url),c),null);
});
test('public receipt accepts only selected title, text and timestamp; denies private and URL/email fields',()=>{
 assert.deepEqual(parsePublicPolicyRows([approved]),[approved]);
 for(const extra of [{actor:'x'},{draft:'x'},{inviter:'x'},{enabled:true},{body:'email person@example.test'},{body:'Invite code: ABCDEF1234'},{body:'https://example.test/private'},{publishedAt:null}])assert.equal(parsePublicPolicyRows([{...approved,...extra}]),null);
});
const dom=()=>{
 const d={createElement:tag=>({tag,ownerDocument:d,children:[],value:'',hidden:false,setAttribute(){},reportValidity:()=>true,
  append(...x){this.children.push(...x);},replaceChildren(...x){this.children=x;},get options(){return this.children;}})};
 return d;
};
test('failed read keeps six policy links as fallback and stale content is removed',async()=>{
 const d=dom();const root=d.createElement('div'),list=d.createElement('div');d.getElementById=key=>key==='published-policy-revisions'?root:list;
 const h=new Map();d.addEventListener=(k,f)=>h.set(k,f);d.removeEventListener=k=>h.delete(k);d.visibilityState='visible';
 let good=true;const win={setInterval(){return 2},clearInterval(){},setTimeout,clearTimeout};
 const stop=mountPublishedPolicyFeed({doc:d,win,request:publicPolicyRequest(new URL(canonicalPolicyReader),conf),fetcher:async()=>({ok:good,json:async()=>[approved]})});
 await new Promise(r=>setImmediate(r));assert.equal(root.hidden,false);assert.equal(list.children[0].children[1].textContent,body);
 good=false;await h.get('visibilitychange')();assert.equal(root.hidden,true);assert.equal(list.children.length,0);stop();
});
test('only cross-checked Staging Founder session dispatches bounded owner calls',async()=>{
 const actor='a',calls=[];let session;
 const jwt=(iss,sub)=>'x.'+Buffer.from(JSON.stringify({iss,sub})).toString('base64url')+'.y';
 session={user:{id:actor},access_token:jwt(stage+'/auth/v1',actor)};
 const client={supabaseUrl:stage,auth:{getSession:async()=>({data:{session}})},rpc:(name,args)=>({
  setHeader(_k,v){calls.push([name,args,v===('Bearer '+session.access_token)]);return this;},abortSignal:async()=>({data:[]})})};
 assert.equal(policyGearVisible({staging:true,founder:true,actor}),true);
 assert.equal(policyGearVisible({staging:false,founder:true,actor}),false);
 assert.equal(policyGearVisible({staging:true,founder:false,actor}),false);
 assert.throws(()=>makeBoundPolicyRpc({client,panelUrl:'https://review.invalid',actor,isCurrent:()=>true}));
 const req=makeBoundPolicyRpc({client,panelUrl:stage,actor,isCurrent:()=>true});
 await assert.rejects(req('load_public_policy_updates_v1'));
 await req('owner_list_public_policy_updates_v1');assert.equal(calls.length,1);assert.equal(calls[0][2],true);
 session={user:{id:actor},access_token:jwt('https://wrong.invalid/auth/v1',actor)};
 await assert.rejects(req('owner_list_public_policy_updates_v1'));assert.equal(calls.length,1);
});
test('Founder must preview exact saved text; uncertain publish locks writes until reload',async()=>{
 const d=dom(),root=d.createElement('div');let rows=[{key:'first-note',title,body,revision:1,published:false}],changes=0,fail=true;
 const rpc=async(name,args)=>{
  if(name.includes('_list_'))return structuredClone(rows);
  changes++;if(fail)throw Error('Transport uncertain');
  assert.deepEqual(args,{p_key:'first-note',p_revision:1});
  rows=[{...rows[0],revision:2,published:true}];return 2;
 };
 const find=(n,tag)=>n.children.flatMap(c=>c.tag===tag?[c]:find(c,tag));
 const button=(x)=>find(root,'button').find(b=>b.textContent===x);
 const tick=()=>new Promise(r=>setImmediate(r));
 await showFounderPolicySettings({root,rpc,isCurrent:()=>true});
 const [pick]=find(root,'select');pick.value='first-note';pick.onchange();
 const [,,confirm]=find(root,'input');const preview=button('Preview exact saved text'),pub=button('Publish approved revision');
 pub.onclick();assert.equal(changes,0);
 preview.onclick();confirm.checked=true;confirm.onchange();assert.equal(pub.disabled,false);
 pub.onclick();await tick();assert.equal(changes,1);assert.equal(pub.disabled,true);assert.equal(preview.disabled,true);
 pub.onclick();assert.equal(changes,1);
 fail=false;button('Read latest').onclick();await tick();
 preview.onclick();confirm.checked=true;confirm.onchange();pub.onclick();await tick();assert.equal(changes,2);
});
test('host wiring and Production review recipe do not activate the public feed',()=>{
 const read=x=>readFileSync(new URL(x,import.meta.url),'utf8');
 const app=read('./app.js'),page=read('./download/index.html'),sql=read('./backend/policy-updates/production-review-recipe.sql');
 assert.match(app,/panelTarget.stage&&authority.is_founder===true&&activeSessionUser/);
 assert.match(app,/actor===activeSessionUser&&token===navigationRevision&&boot===bootRevision/);
 assert.doesNotMatch(page, /meta name="funny-room-public-policy-feed"/);
 assert.match(sql,/^-- REVIEW ONLY/);
 assert.match(sql,/jsonb_build_object\('title',public_title,'body',public_body,'publishedAt',published_at\)/);
 assert.doesNotMatch(sql,/insert into private\.public_policy_updates_v1[^;]+values\('[-a-z]/);
});
