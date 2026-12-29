import assert from 'node:assert/strict';
import {createOfficialArtController,SCOPE,verifyOfficialPng} from './stage-official-room-art.HELD.mjs';
const actor='11111111-1111-4111-8111-111111111111',req='22222222-2222-4222-8222-222222222222';
const ab=new ArrayBuffer(SCOPE.bytes),u=new Uint8Array(ab);u.set([137,80,78,71,13,10,26,10]);new DataView(ab).setUint32(16,1254);new DataView(ab).setUint32(20,1254);
const good=new Blob([ab],{type:'image/png'}),digest=Uint8Array.from(SCOPE.sha.match(/../g).map(x=>parseInt(x,16))).buffer;
const crypt={subtle:{digest:async()=>digest},randomUUID:()=>req};
function mock(opts={}){
 const state={room:{id:SCOPE.room,public_id:99999,is_service_room:true,avatar_url:null,background_url:null},fee:{enabled:false,revision:1},pending:false,uploads:[],updates:[],submits:[],calls:[],current:true,...opts};
 const ok=data=>({data,error:null});let stored=new Set(state.preexisting?[SCOPE.privatePath]:[]);
 const client={supabaseUrl:state.origin||SCOPE.stage,auth:{getUser:async()=>ok({user:{id:state.user||actor,is_anonymous:state.anon===true}})},
 rpc:async(name,args)=>{state.calls.push(name);if(name==='current_authority_contexts')return ok({is_founder:state.founder!==false});if(name==='load_customer_service_lobby_v1')return ok({roomId:state.lobby||SCOPE.room,serviceIdentity:'customer-service-ai'});
 if(name==='read_my_room_background_review_v1')return ok({contract:'room-background-review-v1',room_id:SCOPE.room,state:state.pending?'pending':'none',request_id:state.pending?(state.pendingMismatch?'33333333-3333-4333-8333-333333333333':req):null,fee_coins:state.pending?0:null});
 if(name==='read_room_background_fee_v1')return ok(state.fee);
 if(name==='submit_room_background_review_v1'){state.submits.push(args);if(state.submitUnknown)return {data:null,error:{message:'unknown'}};if(state.requirePreexisting&&!stored.has(args.p_private_path))return {data:null,error:{message:'PRIVATE_UPLOAD_UNVERIFIED'}};state.pending=true;return ok({contract:'room-background-review-v1',room_id:SCOPE.room,request_id:req,state:'pending',fee_coins:0})}throw Error(name);},
 storage:{from:bucket=>({upload:async(key,file,options)=>{state.uploads.push({bucket,key,options});if(state.unknown||stored.has(key)||state.exists)return {error:{message:'unknown or exists'}};stored.add(key);if(state.afterUpload)state.afterUpload(state);return ok({path:key})},download:async(key)=>{state.calls.push('download:'+key);if(state.requirePendingRead&&!state.pending||state.readFail)return {error:{message:'missing or denied'}};return stored.has(key)?ok(state.badBytes?new Blob([ab.slice(0,100)],{type:'image/png'}):good):{error:{message:'missing'}}}})},
 from:()=>{let update=null,filters={};let q={select:()=>q,eq:(k,v)=>{filters[k]=v;return q},is:(k,v)=>{filters[k]=v;return q},update:v=>{update=v;return q},single:async()=>{if(update){state.updates.push({update,filters});if(state.casUnknown)return {error:{message:'unknown'}};if(Object.entries(filters).some(([k,v])=>state.room[k]!==v))return {error:{message:'cas mismatch'}};Object.assign(state.room,update);}return ok({...state.room})}};return q;}
 };
 return {state,controller:createOfficialArtController({client,actor,isCurrent:()=>state.current,cryptoImpl:crypt})};
}
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++};const rejects=async(fn)=>{await assert.rejects(fn);n++};
const select=async m=>{await m.controller.select(good);return m};
await verifyOfficialPng(good,crypt);n++;
await rejects(()=>verifyOfficialPng(new Blob([ab],{type:'image/jpeg'}),crypt));
await rejects(()=>verifyOfficialPng(new Blob([ab.slice(0,100)],{type:'image/png'}),crypt));
await rejects(()=>verifyOfficialPng(good,{subtle:{digest:async()=>new ArrayBuffer(32)}}));
let m=await select(mock());await m.controller.run('avatar');eq(m.state.uploads[0],{bucket:'room-media',key:SCOPE.avatarPath,options:{contentType:'image/png',upsert:false}});eq(Object.keys(m.state.updates[0].update),['avatar_url']);eq(m.state.updates[0].filters,{id:SCOPE.room,public_id:99999,is_service_room:true,avatar_url:null,background_url:null});eq(m.state.room.background_url,null);eq(m.state.submits.length,0);await rejects(()=>m.controller.run('avatar'));eq(m.state.uploads.length,1);
await m.controller.run('background');eq(m.state.uploads[1],{bucket:'room-background-review',key:SCOPE.privatePath,options:{contentType:'image/png',upsert:false}});eq(m.state.submits[0],{p_room:SCOPE.room,p_request_id:req,p_private_path:SCOPE.privatePath,p_prior_background_url:null,p_fee_revision:1,p_accepted_coins:0});eq(m.state.room.background_url,null);eq(m.state.updates.length,1);await rejects(()=>m.controller.run('background'));
m=mock({origin:'https://zspcgyhchaqpiyujyxqp.supabase.co'});await rejects(()=>m.controller.select(good));eq(m.state.uploads.length,0);
for(const o of [{founder:false},{user:'33333333-3333-4333-8333-333333333333'},{anon:true},{lobby:'other'},{room:{id:'other',public_id:99999,is_service_room:true,avatar_url:null,background_url:null}},{room:{id:SCOPE.room,public_id:99999,is_service_room:true,avatar_url:'changed',background_url:null}}]){m=await select(mock(o));await rejects(()=>m.controller.run('avatar'));eq(m.state.uploads.length,0);}
m=await select(mock());m.state.current=false;await rejects(()=>m.controller.run('avatar'));eq(m.state.uploads.length,0);
m=await select(mock({fee:{enabled:true,revision:1}}));await rejects(()=>m.controller.run('background'));eq(m.state.uploads.length,0);
m=await select(mock({pending:true}));await rejects(()=>m.controller.run('background'));eq(m.state.uploads.length,0);
for(const o of [{unknown:true},{exists:true}]){m=await select(mock(o));await rejects(()=>m.controller.run('avatar'));eq(m.controller.state().blocked,true);await rejects(()=>m.controller.run('avatar'));eq(m.state.uploads.length,1);eq(m.state.updates.length,0);}
m=await select(mock({afterUpload:s=>{s.room.avatar_url='changed';}}));await rejects(()=>m.controller.run('avatar'));eq(m.state.updates.length,0);eq(m.controller.state().blocked,true);
m=await select(mock({afterUpload:s=>{s.fee={enabled:true,revision:2};}}));await rejects(()=>m.controller.run('background'));eq(m.state.submits.length,0);eq(m.controller.state().blocked,true);
m=await select(mock({submitUnknown:true}));await rejects(()=>m.controller.run('background'));eq(m.controller.state().blocked,true);await rejects(()=>m.controller.run('background'));eq(m.state.submits.length,1);
m=await select(mock({casUnknown:true}));await rejects(()=>m.controller.run('avatar'));eq(m.controller.state().blocked,true);await rejects(()=>m.controller.run('avatar'));eq(m.state.updates.length,1);
console.log(n+' synthetic Stage-only exact-image, Founder, CAS, zero-fee, unknown/duplicate checks PASS; no network or real writes.');

const avatarUrl=SCOPE.stage+'/storage/v1/object/public/room-media/'+SCOPE.avatarPath;
const recovery=(extra={})=>mock({preexisting:true,requirePreexisting:true,requirePendingRead:true,room:{id:SCOPE.room,public_id:99999,is_service_room:true,avatar_url:avatarUrl,background_url:null},...extra});
m=await select(recovery());await m.controller.run('recover-background');
eq(m.state.uploads.length,0);eq(m.state.updates.length,0);eq(m.state.submits.length,1);eq(m.state.submits[0],{p_room:SCOPE.room,p_request_id:req,p_private_path:SCOPE.privatePath,p_prior_background_url:null,p_fee_revision:1,p_accepted_coins:0});
eq(m.state.calls.filter(x=>x.startsWith('download:')),['download:'+SCOPE.privatePath]);eq(m.state.calls.indexOf('submit_room_background_review_v1')<m.state.calls.indexOf('download:'+SCOPE.privatePath),true);eq(m.controller.state().backgroundDone,true);await rejects(()=>m.controller.run('recover-background'));eq(m.state.submits.length,1);
for(const extra of [{founder:false},{anon:true},{user:'33333333-3333-4333-8333-333333333333'},{lobby:'other'},{fee:{enabled:true,revision:1}},{pending:true},{room:{id:SCOPE.room,public_id:99999,is_service_room:true,avatar_url:null,background_url:null}},{room:{id:SCOPE.room,public_id:99999,is_service_room:true,avatar_url:avatarUrl,background_url:'other'}}]){
 m=await select(recovery(extra));await rejects(()=>m.controller.run('recover-background'));eq(m.state.uploads.length,0);eq(m.state.submits.length,0);
}
for(const extra of [{submitUnknown:true},{preexisting:false},{badBytes:true},{readFail:true},{pendingMismatch:true}]){
 m=await select(recovery(extra));await rejects(()=>m.controller.run('recover-background'));eq(m.controller.state().blocked,true);await rejects(()=>m.controller.run('recover-background'));eq(m.state.uploads.length,0);eq(m.state.submits.length,1);eq(m.controller.state().backgroundDone,false);
}
m=await select(recovery());m.state.current=false;await rejects(()=>m.controller.run('recover-background'));eq(m.state.submits.length,0);
console.log(n+' synthetic Stage-only recovery and retained prior tests PASS; no network or real writes.');
