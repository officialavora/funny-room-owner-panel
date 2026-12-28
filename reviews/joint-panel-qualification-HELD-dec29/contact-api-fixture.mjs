import assert from 'node:assert/strict';
const m=await import('../../official-inbox-targets.mjs');
let n=0;const eq=(...x)=>{assert.deepEqual(...x);n++},reject=async(f,re)=>{await assert.rejects(f,re);n++},throws=(f,re)=>{assert.throws(f,re);n++};
const actor='11111111-1111-4111-8111-111111111111', entries=[{public_id:'1001',label:'Owner',active:true}];
eq(m.normalizeInboxTargets([{public_id:' 1001 ',label:' Name '}]),[{public_id:'1001',label:'Name'}]);
for(const rows of [[{public_id:'01',label:''}],[{public_id:'0',label:''}],[{public_id:'9223372036854775808',label:''}],[{public_id:'1',label:'\n'}],[{public_id:'1',label:''},{public_id:'1',label:'x'}]])throws(()=>m.normalizeInboxTargets(rows),/valid unique/);
for(const v of [{schema:1,configured:false,revision:'1',entries:[]},{schema:1,configured:true,revision:'0',entries:[]},{schema:1,configured:true,revision:'1',entries:[{public_id:'1',label:'x'}]}])throws(()=>m.parseInboxTargetReceipt(v),/verify/);
for(const [environment,origin] of [['staging','https://supaxsiylqysvzutwjrw.supabase.co'],['production','https://zspcgyhchaqpiyujyxqp.supabase.co']]){
 let current=true,uid=actor,fail=false,afterChange=false,calls=[],value={schema:1,configured:true,revision:'1',entries:structuredClone(entries)};
 const client={supabaseUrl:origin,auth:{getUser:async()=>({data:{user:{id:uid}}})},rpc:async(name,args)=>{calls.push(name);if(name==='owner_load_official_inbox_targets_v1')return {data:structuredClone(value)};assert.equal(name,'owner_save_official_inbox_targets_v1');assert.equal(args.p_expected_revision,value.revision);assert.equal(args.p_reason,'Synthetic reason');if(fail)return {error:Error('save unknown')};value={schema:1,configured:true,revision:String(BigInt(value.revision)+1n),entries:args.p_entries.map(x=>({...x,active:true}))};if(afterChange)uid='other';return {data:structuredClone(value)}}};
 const api=m.createInboxTargetsApi({client,actorId:actor,origin,environment,isCurrent:()=>current});
 throws(()=>m.createInboxTargetsApi({client,actorId:actor,origin:'https://evil.invalid',environment,isCurrent:()=>true}),/environment/);
 await reject(()=>api.save({expected:null,entries,reason:'Synthetic reason',confirmed:true}),/Reload/);
 let s=await api.read();eq(s.revision,'1');eq(calls.length,1);eq(Object.isFrozen(s),true);
 await reject(()=>api.save({expected:structuredClone(s),entries:[],reason:'Synthetic reason',confirmed:true}),/Reload/);
 await reject(()=>api.save({expected:s,entries:[],reason:'Synthetic reason',confirmed:false}),/Reload/);
 await reject(()=>api.save({expected:s,entries:[],reason:'bad',confirmed:true}),/reason/);
 eq(calls.length,1);eq(await api.save({expected:s,entries,reason:'Synthetic reason',confirmed:true}),s);eq(calls.length,1);
 s=await api.save({expected:s,entries:[],reason:'Synthetic reason',confirmed:true});eq(s.revision,'2');eq(s.entries,[]);eq(calls.slice(-2),['owner_save_official_inbox_targets_v1','owner_load_official_inbox_targets_v1']);
 fail=true;await reject(()=>api.save({expected:s,entries,reason:'Synthetic reason',confirmed:true}),/save unknown/);eq(api.isLocked(),true);
 await reject(()=>api.save({expected:s,entries,reason:'Synthetic reason',confirmed:true}),/Reload/);fail=false;s=await api.read();eq(api.isLocked(),false);
 current=false;await reject(()=>api.read(),/scope changed/);current=true;uid='other';await reject(()=>api.read(),/session changed/);uid=actor;
 afterChange=true;await reject(()=>api.save({expected:s,entries,reason:'Synthetic reason',confirmed:true}),/session changed/);eq(api.isLocked(),true);
}
console.log('PASS '+n+' exact Contact plural synthetic API assertions');