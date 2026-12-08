import test from 'node:test';
import assert from 'node:assert/strict';
import {policyUpdateRequest,renderPolicyUpdates,publicPagePolicyUpdateRequest,loadAndRenderPolicyUpdates} from './updates.mjs';
test('uses only the approved server, anonymous publishable key, and no browser credentials',()=>{
 for (const remote of ['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co']){
  const request=policyUpdateRequest(remote,'sb_publishable_test');
  assert.equal(request.url,remote+'/rest/v1/rpc/load_public_policy_updates_v1');
  assert.equal(request.init.credentials,'omit');
 }
 assert.equal(policyUpdateRequest('https://example.test','sb_publishable_test'),null);
 assert.equal(policyUpdateRequest('https://supaxsiylqysvzutwjrw.supabase.co','sb_secret_never'),null);
});
test('anonymous policy text rendered literally, not as HTML',()=>{
 const box={hidden:true},list={replaceChildren(...children){this.children=children;}};
 const d={getElementById:id=>id==='policy-updates'?box:list,createElement:tag=>({tag,append(...children){this.children=children;}})};
 renderPolicyUpdates(d,[{title:'Notice',body:'<script>example</script>'}]);
 assert.equal(list.children[0].children[1].textContent,'<script>example</script>');assert.equal(box.hidden,false);
 renderPolicyUpdates(d,[]);assert.equal(box.hidden,true);
});

test('official Policy Center cannot automatically read a Staging backend, child page, or preview',()=>{
 const origin='https://officialavora.github.io',pathname='/funny-room-owner-panel/download/policies/';
 const config={content:'https://zspcgyhchaqpiyujyxqp.supabase.co',dataset:{publishableKey:'sb_publishable_test'}};
 assert.ok(publicPagePolicyUpdateRequest({origin,pathname},config));
 assert.ok(publicPagePolicyUpdateRequest({origin,pathname:pathname+'index.html'},config));
 assert.equal(publicPagePolicyUpdateRequest({origin,pathname},{...config,content:'https://supaxsiylqysvzutwjrw.supabase.co'}),null);
 assert.equal(publicPagePolicyUpdateRequest({origin,pathname:pathname+'preview/'},config),null);
 assert.equal(publicPagePolicyUpdateRequest({origin:'https://preview.example.test',pathname},config),null);
});
test('same public loader renders a published Staging response and preserves static content on failure',async()=>{
 const box={hidden:true},list={replaceChildren(...children){this.children=children;}};
 const d={getElementById:id=>id==='policy-updates'?box:list,createElement:tag=>({tag,append(...children){this.children=children;}})};
 const stage=policyUpdateRequest('https://supaxsiylqysvzutwjrw.supabase.co','sb_publishable_test');
 assert.equal(await loadAndRenderPolicyUpdates(d,stage,async(url,init)=>{
  assert.equal(url,stage.url);assert.equal(init.credentials,'omit');
  return {ok:true,json:async()=>[{title:'Fixture',body:'Published copy'}]};
 }),true);
 assert.equal(list.children[0].children[1].textContent,'Published copy');
 assert.equal(await loadAndRenderPolicyUpdates(d,stage,async()=>{throw Error('offline');}),false);
 assert.equal(list.children[0].children[1].textContent,'Published copy');
});
