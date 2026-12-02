import assert from 'node:assert/strict';
import {test} from 'node:test';
import {entryDraftFromGift, giftDraftFromEntry, findEntryUsingVideo, findGiftUsingVideo} from './catalogue-video-reuse.mjs';

const video = 'https://example.test/storage/v1/object/public/owner-catalog/effect.mp4';
const poster = 'https://example.test/poster.jpg';
const sound = 'https://example.test/sound.mp3';
const source = {id:'245a3a1f-4f0c-4449-916d-41424522d313', slug:'test-gift', name:'Test gift',
 effect_asset_url:video, asset_key:poster, sound_url:sound, effect_duration_ms:9000, active:true, coin_price:600000};
const entry = {code:'test_entry', name:'Test entry', kind:'entry', asset_url:video, sound_url:sound,
 visual:{poster_url:poster,duration_ms:9000}, active:true, purchasable:true, price_coins:700000};
test('drafts reuse media but require a separate availability and price decision', () => {
 const draft=entryDraftFromGift(source);
 assert.equal(draft.code,'gift_entry_245a3a1f4f0c4449916d41424522d313');
 assert.equal(draft.asset_url,video);
 assert.equal(draft.sound_url,sound);
 assert.deepEqual(draft.visual,{poster_url:poster,duration_ms:9000});
 assert.equal(draft.active,false);
 assert.equal(draft.purchasable,false);
 assert.equal(draft.price_exact,'');
 const gift=giftDraftFromEntry(entry);
 assert.equal(gift.effect_asset_url,video);
 assert.equal(gift.asset_key,poster);
 assert.equal(gift.sound_url,sound);
 assert.equal(gift.effect_duration_ms,9000);
 assert.equal(gift.coin_price,'');
 assert.ok(!('id' in gift) && !('active' in gift));
 assert.equal(giftDraftFromEntry({...entry,visual:{duration_ms:31000}}).effect_duration_ms,'');
});
test('private or incompatible media cannot be reused', () => {
 assert.equal(giftDraftFromEntry({...entry,visual:{preview_owner_user_id:source.id}}),null);
 assert.equal(giftDraftFromEntry({...entry,asset_url:video.replace('/public/','/authenticated/')}),null);
 assert.equal(entryDraftFromGift({...source,effect_asset_url:video+'?token=private'}),null);
 assert.equal(entryDraftFromGift({...source,effect_asset_url:'https://example.test/image.jpg'}),null);
});
function fakeClient(response) {
 const calls=[];
 const chain={select(...x){calls.push(x);return this},eq(...x){calls.push(x);return this},
 order(){return this},limit(){return this},then(ok,bad){return Promise.resolve(response).then(ok,bad)}};
 return {calls,from(name){calls.push(name);return chain}};
}
test('existing target records are returned, including an archived linked Room Entry',async () => {
 const giftClient=fakeClient({data:[{id:source.id,active:false}]});
 assert.equal((await findGiftUsingVideo(giftClient,video)).id,source.id);
 assert.deepEqual(giftClient.calls.at(-1),['effect_asset_url',video]);
 const draft=entryDraftFromGift(source);
 const archived={code:draft.code,active:false};
 const unused=fakeClient({data:[]});
 assert.deepEqual(await findEntryUsingVideo(unused,async()=>({items:[archived]}),draft),archived);
 assert.deepEqual(unused.calls,[]);
 const entryClient=fakeClient({data:[{code:entry.code}]});
 const actual=await findEntryUsingVideo(entryClient,async(_,q)=>({items:q.p_search===entry.code?[entry]:[]}),draft);
 assert.deepEqual(actual,entry);
 assert.deepEqual(entryClient.calls.at(-1),['asset_url',video]);
});
test('lookup failure prevents creating a duplicate draft',async () => {
 await assert.rejects(findGiftUsingVideo(fakeClient({error:Error('unavailable')}),video),/unavailable/);
 const draft=entryDraftFromGift(source);
 const client=fakeClient({data:[{code:entry.code}]});
 await assert.rejects(findEntryUsingVideo(client,async()=>({items:[]}),draft),/already uses this video/);
});
