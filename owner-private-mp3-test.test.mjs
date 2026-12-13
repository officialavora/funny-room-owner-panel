import {test} from 'node:test';import assert from 'node:assert/strict';
import {verifyOwnStageMp3} from './owner-private-mp3-test.mjs';
const id=n=>'30000000-0000-4000-8000-'+String(n).padStart(12,'0');
function fixture({occupied=false,mismatch=false,uploadFail=false,identityChange=false}={}){
 const room=id(1),actor=id(2),visit=id(3),epoch=id(4),asset=id(5),calls=[];let checks=0;
 const source=new Uint8Array(5000).fill(42),file={size:source.length,arrayBuffer:async()=>source.buffer};
 const client={auth:{getSession:async()=>({data:{session:{user:{id:identityChange&&++checks>4?id(9):actor},access_token:'fixture-hidden-session'}}})},
 from:table=>{const q={select(){return q},eq(){return q},is(){return q},async limit(){return {data:table==='rooms'?[{id:room}]:occupied?[{user_id:id(8)}]:[]}}};return q},
 rpc:(name,args)=>({setHeader:async()=>{calls.push({name,args});return {data:name==='owner_set_stage_mp3_test_scope_v1'?{testEnabled:args.p_enabled}:{}};}})};
 const fetchImpl=async(url,opts)=>{
  calls.push({url,opts});let body;try{body=JSON.parse(opts.body)}catch{}
  if(url.endsWith('/join'))return Response.json({visit,epoch,generation:1});
  if(url.endsWith('/describe'))return Response.json({canShare:true,scope:{room,visit,epoch,generation:1},revision:0});
  if(url.endsWith('/reserve'))return Response.json({asset});
  if(url.includes('/upload/'+asset))return uploadFail?new Response('',{status:500}):Response.json({asset,bytes:source.length});
  if(url.endsWith('/change'))return Response.json(body.p_op==='play'?{playing:true,stopped:false,revision:1}:{stopped:true,revision:2});
  if(url.endsWith('/ticket'))return Response.json({ticket:'fmp1.'+'a'.repeat(16)+'.'+'b'.repeat(43)});
  const sample=source.slice(0,4096);if(mismatch)sample[1]=0;
  return new Response(sample,{status:206,headers:{'content-type':'audio/mpeg','content-range':'bytes 0-4095/5000','content-length':'4096'}});
 };
 return {calls,input:{client,publicKey:'fixture-public',isCurrent:()=>true,validateSession:()=>{},file,fetchImpl}};
}
test('complete authenticated transport flow compares the same bytes and cleans up without a global switch',async()=>{
 const {input,calls}=fixture();const result=await verifyOwnStageMp3(input);assert.equal(result.rangeBytes,4096);assert.equal(result.phoneTested,false);
 assert.deepEqual(calls.filter(x=>x.name).map(x=>x.name),['join_room','owner_set_stage_mp3_test_scope_v1','owner_set_stage_mp3_test_scope_v1','leave_room']);
 assert.equal(calls.filter(x=>x.name==='owner_set_stage_mp3_test_scope_v1')[1].args.p_enabled,false);
 assert(!JSON.stringify(result).includes('fixture-hidden-session'));assert(!calls.some(x=>x.name?.includes('mode')));
 assert(calls.filter(x=>x.url).every(x=>x.url.startsWith('https://supaxsiylqysvzutwjrw.supabase.co/functions/v1/')));
});
test('a room with any existing participant is never entered or changed',async()=>{
 const {input,calls}=fixture({occupied:true});await assert.rejects(verifyOwnStageMp3(input));assert.equal(calls.length,0);
});
test('a different streamed byte fails verification and still stops, revokes and leaves',async()=>{
 const {input,calls}=fixture({mismatch:true});await assert.rejects(verifyOwnStageMp3(input),/bytes differ/);
 assert.equal(calls.filter(x=>x.url?.endsWith('/change')).length,2);assert.equal(calls.at(-1).name,'leave_room');
});
test('upload failure revokes test scope and leaves without starting playback',async()=>{
 const {input,calls}=fixture({uploadFail:true});await assert.rejects(verifyOwnStageMp3(input));
 assert(!calls.some(x=>x.url?.endsWith('/change')));assert.equal(calls.at(-1).name,'leave_room');
});
test('account change halts the test before the private network flow',async()=>{
 const {input,calls}=fixture({identityChange:true});await assert.rejects(verifyOwnStageMp3(input));assert(!calls.some(x=>x.url));
});
