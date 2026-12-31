import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from './tests/operational-readiness/node_modules/jsdom/lib/api.js';
import {STAGE_ORIGIN,PREVIEW_RPC,MODES,validatePreview,createStagePreviewReader,mountStageTrialResetPreview} from './owner-stage-trial-reset-preview.mjs';
let n=0;const ck=(condition,msg)=>{assert.ok(condition,msg);n++;},rej=async(fn)=>{await assert.rejects(fn);n++;};
const actor='00000000-0000-4000-8000-000000000001',sid='00000000-0000-4000-8000-000000000002',other='00000000-0000-4000-8000-000000000003';
const preserved=['auth_accounts','profile_identity','owner_ids','baby_ai_rooms','rooms_and_media','families_and_memberships','moment_posts','social_connections','inbox','role_assignments','role_permissions','banners','catalogs_gift_vip_svip_entry_frame_emoji','store','work_center','financial_audit','payment_history','all_rules_and_feature_switches'];
const blockers=['preview_only','exact_final_scope_not_selected','financial_provenance_and_mirror_reconciliation','restoration_and_fresh_admission_required','no_legacy_reset_execution'];
const makeData=(mode='financial_only')=>({mode,environment:'staging',preview_only:true,execution_allowed:false,target_scope:'all_nonprotected_existing_accounts',cutoff_review:'2027-01-01T00:00:00+03:00',checked_at:'2026-12-31T14:25:08.123456+00:00',wallets:{targets:1,wallets:1,coin_nonzero:1,diamond_nonzero:1,coin_total:'9007199254740999',diamond_total:'5'},coin_mirrors:{missing:0,differing:1},usd:{nonzero:1,total_minor:'3'},progress:{profile_count:1,nonzero_level_or_points:1},protected_profiles:2,all_profiles:3,null_public_ids:0,financial_evidence:{payment_orders:0,paid_coin_lots:0,purchase_intents_open:1,pending_or_inflight_settlements:1,salary_records:1,reward_grants:1,reward_payout_records:1,cross_cutoff_cashback_periods:1},content_preserved:[...preserved],blockers:[...blockers]});
for(const [mode] of MODES)ck(validatePreview(makeData(mode),mode)!==null);
const data=()=>makeData();
for(const patch of [{mode:'execute'},{mode:'progress_only'},{environment:'production'},{preview_only:false},{execution_allowed:true},{target_scope:'all_accounts'},{cutoff_review:'2026-12-31T00:00:00Z'},{checked_at:'bad'},{checked_at:1},{content_preserved:['auth_accounts']},{blockers:[]},{unknown:'private'},{protected_profiles:3},{protected_profiles:1.5},{all_profiles:1},{null_public_ids:4},{wallets:{...data().wallets,coin_total:9007199254740999}},{wallets:{...data().wallets,coin_nonzero:2}},{wallets:{...data().wallets,targets:0}},{wallets:{...data().wallets,diamond_total:'1e6'}},{wallets:{...data().wallets,coin_total:'<script>'}},{coin_mirrors:{...data().coin_mirrors,missing:2}},{coin_mirrors:{...data().coin_mirrors,unknown:0}},{usd:{...data().usd,nonzero:2}},{usd:{...data().usd,total_minor:3}},{progress:{...data().progress,profile_count:2}},{progress:{...data().progress,nonzero_level_or_points:2}},{financial_evidence:{...data().financial_evidence,paid_coin_lots:-1}},{financial_evidence:{...data().financial_evidence,unknown:0}}])ck(validatePreview({...data(),...patch},'financial_only')===null,JSON.stringify(patch));
ck(validatePreview(null,'financial_only')===null);ck(validatePreview(data(),'unknown')===null);
const payload=(patch={})=>['x',Buffer.from(JSON.stringify({iss:STAGE_ORIGIN+'/auth/v1',sub:actor,role:'authenticated',is_anonymous:false,session_id:sid,...patch})).toString('base64url'),'x'].join('.');
const session=(patch={})=>({user:{id:actor},access_token:payload(),...patch});
function backend({url=STAGE_ORIGIN,first=session(),last=first,response,err=false,initialErr=false,finalErr=false,queryHook,postHook}={}){
 let gets=0,calls=[];return {calls,client:{supabaseUrl:url,auth:{getSession:async()=>{gets++;return {data:{session:gets%2===1?first:last},error:gets%2===1&&initialErr||gets%2===0&&finalErr?Error('private error'):null};}},rpc:(name,args)=>{calls.push({name,args});return {setHeader:(key,value)=>{calls.at(-1).key=key;calls.at(-1).value=value;return {abortSignal:async signal=>{calls.at(-1).signal=signal;await queryHook?.(signal);postHook?.();return err?{error:{message:'private token'}}:{data:response??makeData(args.p_mode)};}}}}}}};
}
let b=backend(),current=true;let reader=createStagePreviewReader({client:b.client,actor,origin:STAGE_ORIGIN,isCurrent:()=>current});
for(const [mode] of MODES){ck((await reader(mode)).mode===mode);let call=b.calls.at(-1);ck(call.name===PREVIEW_RPC&&Object.keys(call.args).join()==='p_mode'&&call.args.p_mode===mode&&call.key==='Authorization'&&call.value==='Bearer '+payload());ck(call.signal instanceof AbortSignal);}
await rej(()=>reader('execute'));ck(b.calls.length===4);
current=false;await rej(()=>reader('financial_only'));ck(b.calls.length===4);
for(const config of [{url:'https://zspcgyhchaqpiyujyxqp.supabase.co'},{first:session({user:{id:other}})},{first:session({access_token:payload({iss:'https://zspcgyhchaqpiyujyxqp.supabase.co/auth/v1'})})},{first:session({access_token:payload({role:'anon'})})},{first:session({access_token:payload({is_anonymous:true})})},{first:session({access_token:payload({session_id:'not-a-uuid'})})},{first:session({access_token:payload({sub:other})})},{initialErr:true}]){
 b=backend(config);reader=createStagePreviewReader({client:b.client,actor,origin:STAGE_ORIGIN,isCurrent:()=>true});await rej(()=>reader('financial_only'));ck(b.calls.length===0);
}
for(const config of [{last:session({access_token:payload({session_id:other})})},{last:session({access_token:payload({exp:123})})},{last:session({user:{id:other}})},{last:null},{finalErr:true},{err:true},{response:{...data(),execution_allowed:true}}]){
 b=backend(config);reader=createStagePreviewReader({client:b.client,actor,origin:STAGE_ORIGIN,isCurrent:()=>true});await rej(()=>reader('financial_only'));ck(b.calls.length===1);
}
b=backend();reader=createStagePreviewReader({client:b.client,actor,origin:'https://zspcgyhchaqpiyujyxqp.supabase.co',isCurrent:()=>true});await rej(()=>reader('financial_only'));ck(b.calls.length===0);
b=backend({queryHook:()=>new Promise(r=>setTimeout(r,20))});reader=createStagePreviewReader({client:b.client,actor,origin:STAGE_ORIGIN,isCurrent:()=>true,timeoutMs:2});await rej(()=>reader('financial_only'));ck(b.calls.length===1&&b.calls[0].signal.aborted);
const dom=()=>new JSDOM('<main><section id="root"></section></main>');
function mounted(cfg={}){const d=dom(),root=d.window.document.querySelector('#root');let isCurrent=true;const be=backend(cfg);mountStageTrialResetPreview({root,client:be.client,actor,origin:STAGE_ORIGIN,isCurrent:()=>isCurrent});return{d,root,calls:be.calls,select:root.querySelector('select'),button:root.querySelector('button'),retire:()=>{isCurrent=false},dispose:()=>d.window.close()};}
let x=mounted();ck(x.calls.length===0&&x.button.disabled);ck(x.select.options.length===5);ck(x.root.querySelectorAll('button').length===1&&x.button.textContent==='Read preview'&&x.button.type==='button');
for(const [mode] of MODES){x.select.value=mode;x.select.onchange();ck(!x.button.disabled);await x.button.onclick();ck(x.root.textContent.includes('Verified read-only preview')&&x.root.textContent.includes('Execution remains blocked'));ck(x.calls.at(-1).args.p_mode===mode);if(mode==='public_id_review')ck(x.root.textContent.includes('No ID mapping')&&!x.root.textContent.includes('Coin total'));else if(mode==='progress_only')ck(x.root.textContent.includes('nonzero level or points')&&!x.root.textContent.includes('Coin total'));else{ck(x.root.textContent.includes('9007199254740999'));ck(!x.root.textContent.includes('9.007199e+15'));}}
ck(x.calls.length===4);x.dispose();
x=mounted({err:true});x.select.value='financial_only';x.select.onchange();await x.button.onclick();ck(x.root.textContent.includes('unavailable or unverified')&&!x.root.textContent.includes('private token')&&!x.root.textContent.includes('9007199254740999'));ck(!x.button.disabled);x.dispose();
let release;const delay=new Promise(resolve=>release=resolve);x=mounted({queryHook:()=>delay});x.select.value='financial_only';x.select.onchange();const pending=x.button.onclick();await new Promise(r=>setImmediate(r));await x.button.onclick();ck(x.calls.length===1&&x.button.disabled);x.retire();release();await pending;ck(!x.root.textContent.includes('Verified read-only preview'));x.dispose();
// Actual narrow integration: execute exact recovery route only inside a fake DOM+dependency context.
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const insertionStart=app.indexOf("\n  if(current()&&panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co'){const trial=host.ownerDocument.createElement");
const insertionEnd=app.indexOf("\n  }},\n audit:",insertionStart);
ck(insertionStart>0&&insertionEnd>insertionStart);
const base=app.slice(0,insertionStart)+'},'+app.slice(insertionEnd+'\n  }},'.length);
ck((base.match(/20261231-voice-sync-18da93e00783/g)||[]).length===1);
ck(createHash('sha256').update(base.replace('20261231-voice-sync-18da93e00783','20261231-voice-v2-78389cf6d4dd')).digest('hex')==='fde5443c2985ca856ae1fa998ade920371058a98cebc201987d5440ceb6d2ed9');
const start=app.indexOf(' recovery:async(token)=>'),end=app.indexOf(' audit:async(token)=>',start),oldStart=base.indexOf(' recovery:async(token)=>'),oldEnd=base.indexOf(' audit:async(token)=>',oldStart);
ck(app.slice(0,start)===base.slice(0,oldStart)&&app.slice(end)===base.slice(oldEnd));
const rec=app.slice(start+' recovery:'.length,end).trim().replace(/,$/,'').replaceAll('await import(','await fakeImport(');
async function route(stage=true,founder=true,{failExisting=false,retireBefore=false}={}){
 const d=new JSDOM('<main id="content"></main>'),doc=d.window.document,content=doc.querySelector('#content'),calls=[],actorRef=actor;
 let navigationRevision=1; const mountedBackend=backend({url:stage?STAGE_ORIGIN:"https://zspcgyhchaqpiyujyxqp.supabase.co"});
 const c={panelTarget:{stage,url:stage?STAGE_ORIGIN:'https://zspcgyhchaqpiyujyxqp.supabase.co'},authority:{is_founder:founder},activeSessionUser:actorRef,bootRevision:1,page:'recovery',supabase:mountedBackend.client,
 renderPage:(token,html)=>{content.innerHTML=html;return true;},hero:()=>'<div id="hero"></div>',module:(emoji,title)=>''};
 c.module=(emoji,title)=>'<button>'+title+'</button>';c.wire=()=>calls.push('wire');c.$=s=>doc.querySelector(s);
 c.fakeImport=async(path)=>{calls.push(path);if(path.includes('owner-genuine-business-preview')){if(retireBefore)navigationRevision++;if(failExisting)throw Error('old unavailable');return {mountGenuineBusinessPreview:(host)=>{host.textContent='Existing business preview';}};}if(path.includes('owner-stage-trial-reset-preview'))return {mountStageTrialResetPreview};throw Error('unexpected import');};
 const run=Function('c','getNav','const {panelTarget,authority,activeSessionUser,bootRevision,page,supabase,renderPage,hero,module,wire,$,fakeImport}=c;return ('+rec.replaceAll('navigationRevision','getNav()')+');')(c,()=>navigationRevision);
 await run(1);return {doc,calls,backendCalls:mountedBackend.calls,dispose:()=>d.window.close()};
}
for(const args of [[false,true],[true,false],[false,false],[true,true,{retireBefore:true}]]){
 const t=await route(...args);ck(!t.doc.querySelector('#stage-trial-reset-preview')&&t.calls.every(path=>!path.includes('owner-stage-trial-reset-preview')));t.dispose();
}
let t=await route(true,true);ck(!!t.doc.querySelector('#stage-trial-reset-preview'));ck(t.doc.querySelector('#owner-genuine-business-preview').textContent==='Existing business preview');ck(t.doc.querySelector('#content').textContent.includes('Wallet / progression freeze')&&t.doc.querySelector('#content').textContent.includes('Entity lifecycle'));t.dispose();
t=await route(true,true,{failExisting:true});ck(t.doc.querySelector('#owner-genuine-business-preview').textContent.includes('unavailable')&&!!t.doc.querySelector('#stage-trial-reset-preview'));t.dispose();

// Actual complete route mount to interaction, synthetic backend. No real transport.
t=await route(true,true); const card=t.doc.querySelector('#stage-trial-reset-preview'),selector=card.querySelector('select'),readButton=card.querySelector('button');
ck(t.backendCalls.length===0 && readButton.disabled && card.querySelectorAll('button').length===1);
for(const [mode] of MODES){
 selector.value=mode;selector.dispatchEvent(new t.doc.defaultView.Event('change'));
 ck(card.textContent.includes('Read a fresh preview')&&!card.textContent.includes('Verified read-only preview'));
 await readButton.onclick();
 ck(card.textContent.includes('Protected profiles')&&card.textContent.includes('Owner IDs')&&card.textContent.includes('BABY AI rooms')&&card.textContent.includes('Execution remains blocked'));
 ck(card.textContent.includes('Gift / VIP / SVIP / Entry / Frame / Emoji catalogues')&&card.textContent.includes('All rules and feature switches'));
 ck(t.backendCalls.at(-1).name===PREVIEW_RPC&&Object.keys(t.backendCalls.at(-1).args).join()==='p_mode'&&t.backendCalls.at(-1).args.p_mode===mode);
 ck(card.textContent.includes('Coin total (units)')===['financial_only','financial_and_progress'].includes(mode));
 ck(card.textContent.includes('Profiles with nonzero level or points')===['progress_only','financial_and_progress'].includes(mode));
 ck(card.textContent.includes('No ID mapping')===(mode==='public_id_review'));
 ck(card.querySelectorAll('button').length===1&&card.querySelector('button').textContent==='Read preview');
}
ck(t.backendCalls.length===4&&card.querySelectorAll('form').length===0);t.dispose();
const index=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const sha=(type,buf)=>createHash(type).update(buf).digest('hex'),appBytes=Buffer.from(app),git=sha('sha1',Buffer.concat([Buffer.from('blob '+appBytes.length+'\0'),appBytes]));
ck(sha('sha256',Buffer.from(index.replace('20261230-production-opening-promo-'+git.slice(0,12),'20261230-production-opening-promo-033843602d47')))==='a4ac55357ee311e5edfe448647028ae85e744672d62ace564a78601deafa0612');
const moduleBytes=readFileSync(new URL('./owner-stage-trial-reset-preview.mjs',import.meta.url));ck(app.includes('owner-stage-trial-reset-preview.mjs?v=20261231-stage-preview-'+sha('sha256',moduleBytes).slice(0,12)));
console.log(n+'/'+n+' read-only preview contract, identity, stale-result, mounted old route/Stage-only integration and cache tests PASS; synthetic only');
