import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from './tests/operational-readiness/node_modules/jsdom/lib/api.js';
import {mountStageScopeReadiness} from './owner-stage-scope-readiness.mjs';
import * as stageModule from './owner-voice-provider-page.mjs';
let n=0;const ck=(x,msg)=>{assert.ok(x,msg);n++},sha=(s)=>createHash('sha256').update(s).digest('hex');
const source=readFileSync(new URL('./app.js',import.meta.url),'utf8'),index=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const voiceOld='20261231-voice-v2-78389cf6d4dd',voiceNew='20261231-voice-sync-18da93e00783';
const resetStart=source.indexOf("\n  if(current()&&panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co'){const trial=host.ownerDocument.createElement"),resetEnd=source.indexOf("\n  }},\n audit:",resetStart);
ck(resetStart>0&&resetEnd>resetStart);
const noReset=source.slice(0,resetStart)+'},'+source.slice(resetEnd+'\n  }},'.length);
ck(sha(noReset)==='d18f518eab8b713d6e6906c24b1e646a799c4d2465250ec06931623af588827b');
ck(sha(source.replace(voiceNew,voiceOld))==='27d8cbc2f26bb9b19d2f263ac5d1cb9504945469a9b901e0501ffd170daee272');
ck(sha(noReset.replace(voiceNew,voiceOld))==='fde5443c2985ca856ae1fa998ade920371058a98cebc201987d5440ceb6d2ed9');
ck(index.includes('app.js?v=20261230-production-opening-promo-391de8498c9c'));
ck(sha(index.replace('391de8498c9c','033843602d47'))==='a4ac55357ee311e5edfe448647028ae85e744672d62ace564a78601deafa0612');
for(const [name,digest] of Object.entries({'owner-stage-trial-reset-preview.mjs':'a629321831e199b177e5e5e7a1c9fdb6993edca2d830ff26814a4883c0a72506','owner-voice-v2-control.mjs':'8b920682b26f63b286d884bc5c51529ca8bccdcfd6422ecee27320e9f431812c','owner-voice-provider-page.mjs':'18da93e00783722be431070417a7466c1db5ef5b6047ede0604b4d75bcbc9fb8'}))ck(sha(readFileSync(new URL('./'+name,import.meta.url)))===digest);
const route=source.slice(source.indexOf(' voiceProviders:async(token)=>')+' voiceProviders:'.length,source.indexOf(' gameFunding:async(token)=>')).trim().replace(/,$/,'').replaceAll('await import(','await fakeImport(');
const request=source.slice(source.indexOf('function createVoicePageRequest('),source.indexOf('function createPrivateMp3PageRequest('));
const actor='00000000-0000-4000-8000-000000000001',sid='00000000-0000-4000-8000-000000000002',stageOrigin='https://supaxsiylqysvzutwjrw.supabase.co',prodOrigin='https://zspcgyhchaqpiyujyxqp.supabase.co';
const flush=async()=>{for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));};
async function mount(stage=true,founder=true,retire=false){
 const d=new JSDOM('<main id="content"></main>'),root=d.window.document.querySelector('main'),calls=[],state={navigationRevision:1};
 const origin=stage?stageOrigin:prodOrigin,panelTarget={stage,url:origin},authority={is_founder:founder},activeSessionUser=actor,bootRevision=1;
 const token=['x',Buffer.from(JSON.stringify({iss:origin+'/auth/v1',sub:actor,role:'authenticated',is_anonymous:false,session_id:sid})).toString('base64url'),'x'].join('.');
 const values={
 owner_load_voice_provider_prepare_v1:{environment:'staging',ownerRole:'founder',revision:2,desiredProvider:'tencent',voiceConnected:false,activeProvider:null,mediaTestOnly:true,canPrepare:true,profiles:{}},
 owner_load_voice_activation_v1:{prepareRevision:2,runtimeRevision:1,enabled:false,activeProvider:null,canActivate:false,readiness:'provider_evidence_missing'},
 owner_load_stage_voice_backend_v1:{environment:'staging',prepareRevision:2,routingEnabled:false,databaseExecutorInstalled:true,runtimeRoleMembershipObserved:false,roomMappingPresent:false,hardwareProofStorageInstalled:true,vendorConnection:'not_verified',remainingMinutes:'unknown'},
 owner_read_voice_v2_readiness:{schemaVersion:2,environment:'staging',prepareRevision:2,runtimeRevision:1,desiredProvider:'tencent',enabled:false,activeProvider:null,mode:'first',reason:'provider_admission_unverified',privateIssuerVerified:false,canRequest:false,budgetOptions:[],pendingOperationId:null,pendingPhase:null,pendingExpiresAt:null,routingChanged:false,deviceCallVerified:false,checkedAt:'2026-12-31T16:31:53Z'}};
 const supabase={supabaseUrl:origin,functions:{invoke:async(name,args)=>{calls.push({readiness:name,args});return {data:{founderVerified:true,pinnedSignerVerified:true,rpcHmacVerified:true,runtimeOff:true,scopeRoleNoLogin:true}}}},auth:{getSession:async()=>({data:{session:{user:{id:actor},access_token:token}}})},rpc:(name,args)=>({setHeader:(key,value)=>{
   const result=async()=>{calls.push({name,args,key,value});if(!Object.hasOwn(values,name))throw Error('unexpected backend call '+name);return {data:values[name]};};
   return {then:(resolve,reject)=>result().then(resolve,reject),abortSignal:()=>result()};
 }})};
 const fakeImport=async path=>{calls.push({import:path});if(retire)state.navigationRevision++;if(path.includes('owner-voice-provider-page'))return stageModule;if(path.includes('owner-stage-scope-readiness'))return{mountStageScopeReadiness};if(path.includes('owner-production-voice-capability'))return{showProductionVoiceCapability:async({root,environment})=>{ck(environment==='production');root.textContent='Existing Production Voice capability';},createProductionVoiceRpc:()=>{},createProductionZegoMappingRpc:()=>{}};throw Error('unexpected import');};
 const ctx={panelTarget,authority,activeSessionUser,bootRevision,supabase,fakeImport,$:()=>root,toast:()=>{},state,validateStagePanelSession:()=>{}};
 const run=Function('ctx','const {panelTarget,authority,activeSessionUser,bootRevision,supabase,fakeImport,$,toast,state,validateStagePanelSession}=ctx;'+request+'\nreturn ('+route.replaceAll('navigationRevision','state.navigationRevision')+');')(ctx);
 let error=null;try{await run(1);}catch(e){error=e;}await flush();return{root,calls,error,dispose:()=>d.window.close()};
}
let t=await mount();ck(!t.error);ck(t.root.textContent.includes('Current voice company: OFF'));ck(t.root.textContent.includes('Provider admission or verified build evidence is absent'));ck([...t.root.querySelectorAll('#owner-voice-provider option')].map(x=>x.value).join(',')===',agora,cloudflare,tencent,zegocloud');ck([...t.root.querySelectorAll('button')].find(x=>x.textContent==='Voice OFF — use verified switch below').disabled);ck([...t.root.querySelectorAll('button')].find(x=>x.textContent==='Activate checked provider').disabled);ck(t.calls.filter(x=>x.import).length===2&&t.calls[0].import.endsWith(voiceNew)&&t.calls[1].import.includes('owner-stage-scope-readiness'));ck(t.calls.filter(x=>x.name).length===4);ck(t.calls.filter(x=>x.readiness).length===0);ck([...t.root.querySelectorAll('button')].filter(x=>x.textContent==='Verify security readiness').length===1);ck(t.calls.filter(x=>x.name).every(x=>x.name.startsWith('owner_load_')||x.name==='owner_read_voice_v2_readiness'));ck(t.calls.filter(x=>x.name).every(x=>x.args.p_environment==='staging'&&x.key==='Authorization'));t.dispose();
t=await mount(false,true);ck(!t.error&&t.root.textContent==='Existing Production Voice capability');ck(t.calls.length===1&&t.calls[0].import.includes('owner-production-voice-capability'));t.dispose();
t=await mount(true,false);ck(!!t.error&&t.calls.length===0&&!t.root.textContent);t.dispose();
t=await mount(true,true,true);ck(!t.error&&t.calls.length===1&&!t.root.textContent);t.dispose();
console.log(n+'/'+n+' exact combined source inverse, Stage Founder mounted Voice route, Production unchanged and stale route gate assertions PASS; synthetic transport only');
