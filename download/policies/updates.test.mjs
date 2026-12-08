import test from 'node:test';
import assert from 'node:assert/strict';
import {policyUpdateRequest,renderPolicyUpdates} from './updates.mjs';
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
