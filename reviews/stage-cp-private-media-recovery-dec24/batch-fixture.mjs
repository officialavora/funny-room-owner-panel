import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {basename} from 'node:path';
const manifestPath=process.argv[2];if(!manifestPath)throw Error('Supply local authorized approved manifest; never publish originals or source URLs');
const inventory=JSON.parse(readFileSync(manifestPath,'utf8')).objects;
// HELD Stage Founder-only approved missing media recovery, explicitly mounted after backend qualification.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const CP_MISSING_APPROVED=Object.freeze([{"code":"ai142_cp_1_bubble","kind":"bubble","sha256":"25e6cd09a2bfbfb798204b291110653094e8808004c3b851c2b0074c7fb48ef0","bytes":100613,"extension":"png"},{"code":"ai142_cp_1_entry","kind":"entry","sha256":"400dad4b57684a23201713654fb4434d03e715c45426550aad1e8a9168afef20","bytes":2009365,"extension":"mp4"},{"code":"ai142_cp_1_frame","kind":"frame","sha256":"d5368c83848d349faaa789764627567dd8b5cd17ca2011634f956304a69bdf2b","bytes":1394463,"extension":"gif"},{"code":"ai142_cp_1_medal","kind":"medal","sha256":"3e7686f269db2b42d3d44f30178f1959535ba890d222bc2bdd777eeca586e9ab","bytes":105860,"extension":"png"},{"code":"ai142_cp_1_nameplate","kind":"nameplate","sha256":"6c3ff990ee4fc75489f1553c091cf502797dd50aff0a92c4493df64eb8e09ccf","bytes":83588,"extension":"png"},{"code":"ai142_cp_1_noble","kind":"noble","sha256":"6b0d334627038969006356fa09b549de1f007df9c1517167429a08fd42c2da07","bytes":256689,"extension":"png"},{"code":"ai142_cp_1_room_frame","kind":"room_frame","sha256":"dd70a9b8e4705a3bcd431f75ec34bae614f91c231693d724744394a626761a15","bytes":1099211,"extension":"gif"},{"code":"ai142_cp_1_room_theme","kind":"room_theme","sha256":"bc61cbd3c98bc0e5afbc321b3e74096ef55e9ad51eec8ec08394c489d4c75a5a","bytes":74280,"extension":"jpg"},{"code":"ai142_cp_2_badge","kind":"badge","sha256":"3e6890fbe1fa1a6aed172aff92895bb3ed51a90bbc8056ce42fff1ab081f61cf","bytes":125143,"extension":"png"},{"code":"ai142_cp_2_bubble","kind":"bubble","sha256":"56e2cf92ec27ba61a505b6914cf0fd909972f04ba94fc1e3bf622fb76f1ee33d","bytes":90037,"extension":"png"},{"code":"ai142_cp_2_entry","kind":"entry","sha256":"4d2183069b29d113606935b51009125046ee8010bc75f06658cc2de07bb26e58","bytes":2871312,"extension":"mp4"},{"code":"ai142_cp_2_frame","kind":"frame","sha256":"54cd9e2e0e2383efe79a067399e2b3bb5419e41de840b167fe11af0bb9e5fe39","bytes":1452344,"extension":"gif"},{"code":"ai142_cp_2_medal","kind":"medal","sha256":"8d67158929b69f81d31bd96c03edc7bd5513917103280b65f23d72b452dafaf9","bytes":104885,"extension":"png"},{"code":"ai142_cp_2_nameplate","kind":"nameplate","sha256":"6ef21cfc091ace88f9112b6ffbaa75926a78e8c35d7a268e2ac6f7a2c3565ccd","bytes":58155,"extension":"png"},{"code":"ai142_cp_2_noble","kind":"noble","sha256":"37c7564bab280da0eaf5e482d9e88f27b119bf3762418208fc55e7eb044341a1","bytes":208679,"extension":"png"},{"code":"ai142_cp_2_room_frame","kind":"room_frame","sha256":"149e1b6e5a8e05aa01c25748ec6ee4a87d6b159c9074c93af83abbd044f1ebd8","bytes":1059368,"extension":"gif"},{"code":"ai142_cp_2_room_theme","kind":"room_theme","sha256":"0ef6a2a79a772baabd004666c867722952a2704678262e7eeb950330ab8df0fd","bytes":74015,"extension":"jpg"}].map(Object.freeze));
const expected=new Map(CP_MISSING_APPROVED.map(x=>[x.code,x]));
// Exact known local donor filenames are matched by name digest, not exposed as source URLs.
const approvedNameDigests=Object.freeze({"ai142_cp_1_bubble":"2dd56f45071fdad0292983fbd5d43b9ff94b080016d0019546ddc3c226dd489c","ai142_cp_1_entry":"c7edc467397048a821209a0d601ab4502b317506a4192203c323cc3a594c8b77","ai142_cp_1_frame":"09712bf6bbc0cd7eda56a1a8a60622f7cd8fc26865563d9e8e2b6cc02a33a46d","ai142_cp_1_medal":"8e8df115af5ffadc18422e787073cf603982498e5dc9fd825c9ebf3ac090d2d7","ai142_cp_1_nameplate":"06d26620ba793bf2f3d52ceecab22a0d3bb2ec2fdfca199eae80b7645ec9cb66","ai142_cp_1_noble":"b2122bb45f2ca0b0a3dd5c9e258940bb50a36d9320e2f0d7df285db92cded69e","ai142_cp_1_room_frame":"c25bcec98c321fd487331e7556755d3297f8c9d68bc32514da11bcf15a310131","ai142_cp_1_room_theme":"e111479e51014c5d872c4d09d6cbdd6a97ddc55e06efe33bb6b228d69061351e","ai142_cp_2_badge":"81e8fb440de730d89246696d30d616debb9ac9fa7c779e2658624bd24a023f74","ai142_cp_2_bubble":"82cfbd894e5806694b9238b0156cde4f724ebf4378727f8ea226dd40d6e875da","ai142_cp_2_entry":"62d2ac9d2a683e817feb99a5faaf14af638fc1197021b42cbfd5b492ae67a67d","ai142_cp_2_frame":"f3433402cdb3220d56b6071235e328ae3d9c7c2986d31643c4e6a009d8061a92","ai142_cp_2_medal":"480501bd453d4f404807343e13963ebf72ee26491b8eedf32dd3952ddf692e92","ai142_cp_2_nameplate":"6fcf0dfebdee19c62a9738c3a839b0751c1450047b56f483721ea3e21d926962","ai142_cp_2_noble":"55f64175c106d8fdee15a75d993b9b8bbbc202c4eb8f42ea4e2e0fa80f6aab61","ai142_cp_2_room_frame":"f19f5338b9526b49756c88aceb89283e34d7917e4ca38707bc267309ac2a8d01","ai142_cp_2_room_theme":"71312c221578f49e5fa89cb4a0bd6b34908d0b1439a2de26f0731412ba8f6b71"});
const batchByName=new Map(Object.entries(approvedNameDigests).map(([code,hash])=>[hash,code]));
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
export async function planCPApprovedBatch(files){
 const selected=Array.from(files||[]);if(!selected.length||selected.length>CP_MISSING_APPROVED.length)throw Error('Select 1–17 exact approved original files');
 const found=new Set(),plan=[];
 for(const file of selected){
  const name=String(file?.name||''),code=batchByName.get(await digest(new TextEncoder().encode(name))),e=expected.get(code);
  if(!e||found.has(code)||file.size!==e.bytes||name.split('.').pop().toLowerCase()!==e.extension)throw Error('Unapproved, duplicate or renamed file. No upload started.');
  const b=await file.arrayBuffer();if(b.byteLength!==e.bytes||await digest(b)!==e.sha256)throw Error('Original byte hash mismatch. No upload started.');
  found.add(code);plan.push(Object.freeze({code,file,bytes:e.bytes,sha256:e.sha256}));
 }
 return Object.freeze(plan.sort((a,b)=>CP_MISSING_APPROVED.findIndex(x=>x.code===a.code)-CP_MISSING_APPROVED.findIndex(x=>x.code===b.code)));
}
const assetPath=(value,actor,ext)=>typeof value==='string'&&value.startsWith(actor+'/props/')&&uuid.test(value.slice(actor.length+7,-ext.length-1))&&value.endsWith('.'+ext);
export function createCPMissingOnlyRecovery({client,actor,isCurrent,isFounder,upload,readback}){
 const receipts=new Map(),busy=new Set(),batchToken=Symbol('confirmed batch');let batchBusy=false;
 const current=()=>client?.supabaseUrl?.replace(/\/$/,'')===STAGE&&uuid.test(actor||'')&&isCurrent()===true&&isFounder()===true;
 const assertActor=async()=>{if(!current())throw Error('Stage Founder context changed');const a=await client.auth.getUser();if(!current()||a.error||a.data?.user?.id!==actor)throw Error('Stage Founder session changed');};
 async function scope(code){const e=expected.get(code);if(!e)throw Error('Approved missing-only code required');await assertActor();const r=await client.rpc('owner_cp_media_recovery_scope_v1',{p_code:code});await assertActor();const x=r.data;if(r.error||x?.contract!=='cp-private-media-recovery-v1'||x.code!==code||x.kind!==e.kind||x.sha256!==e.sha256||Number(x.bytes)!==e.bytes||x.extension!==e.extension||typeof x.missing!=='boolean'||!/^([a-f0-9]{32})$/.test(x.revision||''))throw Error('Exact server recovery row not confirmed');return x;}
 async function recover(code,file,confirm,expectedRevision=null,token=null){
  if(batchBusy&&token!==batchToken)throw Error('Approved batch in progress');
  if(busy.has(code))throw Error('Recovery already in progress');busy.add(code);
  try{
   const e=expected.get(code);if(!e)throw Error('Approved missing-only code required');
   let state=await scope(code);if(!state.missing)return {state:'skipped_existing',code};if(expectedRevision!==null&&state.revision!==expectedRevision)throw Error('Row changed since confirmed batch; no upload');
   if(!file||file.size!==e.bytes||String(file.name||'').split('.').pop().toLowerCase()!==e.extension)throw Error('Choose the exact original file type and size');
   const b=await file.arrayBuffer();if(b.byteLength!==e.bytes||await digest(b)!==e.sha256)throw Error('Approved source byte hash mismatch');
   await assertActor();if(typeof confirm!=='function'||await confirm({code,bytes:e.bytes,sha256:e.sha256})!==true)return {state:'cancelled',code};
   const revised=await scope(code);if(!revised.missing)return {state:'skipped_existing',code};if(revised.revision!==state.revision)throw Error('Row changed; refresh without upload');
   let held=receipts.get(code);
   if(!held){const u=await upload({client,file,slot:'artwork',isCurrent:current});await assertActor();
    if(!u||u.bucket!=='owner-catalog'||!assetPath(u.path,actor,e.extension)||u.url!==STAGE+'/storage/v1/object/authenticated/owner-catalog/'+u.path)throw Error('Private immutable upload receipt not verified');
    held=Object.freeze({path:u.path,url:u.url});receipts.set(code,held);
   }
   const stored=await readback(held.url,client,current);await assertActor();
   if(!stored||stored.size!==e.bytes||await digest(await stored.arrayBuffer())!==e.sha256)throw Error('Private uploaded bytes not verified; no catalogue attachment');
   state=await scope(code);if(!state.missing)return {state:'skipped_existing',code};if(state.revision!==revised.revision)throw Error('Row changed; private upload retained but not attached');
   const result=await client.functions.invoke('stage-cp-private-media-recovery',{body:{code,revision:state.revision,path:held.path}});await assertActor();
   if(result.error||result.data?.contract!=='cp-private-media-recovery-v1'||result.data.code!==code||!['attached','already_attached'].includes(result.data.state))throw Error('Attachment not confirmed; refresh before retry. Existing artwork never replaced.');
   const after=await scope(code);if(after.missing||after.revision!==result.data.revision)throw Error('Attachment readback not confirmed');
   receipts.delete(code);return {state:result.data.state,code};
  }finally{busy.delete(code);}
 }
 async function recoverBatch(files,confirm,onProgress=()=>{}){
  if(batchBusy||busy.size)throw Error('Another recovery is running');batchBusy=true;
  const completed=[],skipped=[];let plan=[],todo=[];
  try{
   await assertActor();plan=await planCPApprovedBatch(files);await assertActor();
   for(const x of plan){const state=await scope(x.code);if(!state.missing)skipped.push(x.code);else todo.push({...x,revision:state.revision});}
   if(!todo.length)return {state:'no_missing',completed,skipped,remaining:[]};
   if(typeof confirm!=='function'||await confirm({codes:todo.map(x=>x.code),bytes:todo.reduce((n,x)=>n+x.bytes,0),skipped:[...skipped]})!==true)return {state:'cancelled',completed,skipped,remaining:todo.map(x=>x.code)};
   await assertActor();
   // No automatic retry: each receipt and row readback completes before the next item starts.
   for(let i=0;i<todo.length;i++){const x=todo[i];try{
    const r=await recover(x.code,x.file,()=>true,x.revision,batchToken);if(r.state==='skipped_existing')skipped.push(x.code);else if(['attached','already_attached'].includes(r.state))completed.push(x.code);else throw Error('Unexpected attachment result');
    if(typeof onProgress==='function')onProgress({code:x.code,state:r.state,completed:[...completed],skipped:[...skipped],remaining:todo.slice(i+1).map(y=>y.code)});
   }catch(error){return {state:'stopped',failedCode:x.code,error:String(error?.message||error),completed,skipped,remaining:todo.slice(i).map(y=>y.code)};}}
   return {state:'completed',completed,skipped,remaining:[]};
  }finally{batchBusy=false;}
 }
 return Object.freeze({scope,recover,recoverBatch});
}
export async function showCPMissingOnlyRecovery({root,client,actor,isCurrent,isFounder,toast=()=>{}}){
 if(!root?.isConnected||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||isCurrent()!==true||isFounder()!==true)return;
 const doc=root.ownerDocument,e=(tag,label)=>{const n=doc.createElement(tag);if(label)n.textContent=label;return n};
 const recovery=createCPMissingOnlyRecovery({client,actor,isCurrent,isFounder});
 const title=e('h3','CP approved private artwork recovery'),tip=e('p','17 previously approved missing originals only. CP1 Badge, generic rank aliases, prices, grants and other catalogue settings remain untouched.'),items=e('div');
 root.replaceChildren(title,tip,items);
 const batchBox=e('section'),batchInput=e('input'),batchButton=e('button','Verify and attach selected approved files'),batchStatus=e('p','Select approved original files together. One confirmation; sequential verification; stops on first error.');
 batchBox.className='card section';batchInput.type='file';batchInput.multiple=true;batchInput.accept='.png,.jpg,.gif,.mp4';batchButton.type='button';batchButton.disabled=true;batchBox.append(e('h4','Batch restore missing artwork'),batchInput,batchButton,batchStatus);root.insertBefore(batchBox,items);
 let batchRunning=false;const controls=new Map();
 batchButton.onclick=async()=>{if(batchRunning||!root.isConnected||!isCurrent()||!isFounder())return;batchRunning=true;batchButton.disabled=true;batchInput.disabled=true;for(const c of controls.values()){c.previousDisabled=c.button.disabled;c.button.disabled=true;}
  try{batchStatus.textContent='Verifying every selected original before any upload…';const result=await recovery.recoverBatch(batchInput.files,plan=>doc.defaultView.confirm('Restore '+plan.codes.length+' exact missing private originals ('+plan.bytes.toLocaleString()+' bytes)?\\n'+plan.codes.join('\\n')+(plan.skipped.length?'\\nAlready present, skipped: '+plan.skipped.length:'')),progress=>{if(root.isConnected&&isCurrent()&&isFounder()){batchStatus.textContent='Verified '+progress.completed.length+' attached · '+progress.skipped.length+' skipped · '+progress.remaining.length+' remaining';const c=controls.get(progress.code);if(c){c.state.textContent=progress.state==='skipped_existing'?'Already present · skipped':'Verified '+progress.state.replaceAll('_',' ');c.input.disabled=true;c.previousDisabled=true;}}});
   if(root.isConnected&&isCurrent()&&isFounder()){batchStatus.textContent=result.state==='stopped'?'Stopped at '+result.failedCode+': '+result.error+' · '+result.completed.length+' attached; '+result.remaining.length+' not confirmed. Refresh before any new batch.':result.state==='cancelled'?'Cancelled · no transfer':result.completed.length+' attached · '+result.skipped.length+' existing skipped.';for(const code of [...result.completed,...result.skipped]){const c=controls.get(code);if(c){c.state.textContent=result.completed.includes(code)?'Verified attached':'Already present · skipped';c.input.disabled=true;c.previousDisabled=true;}}batchInput.value='';}
  }catch(err){if(root.isConnected&&isCurrent()&&isFounder())batchStatus.textContent=err.message+' No new transfer confirmed.';}
  finally{batchRunning=false;if(root.isConnected&&isCurrent()&&isFounder()){batchButton.disabled=false;batchInput.disabled=false;for(const c of controls.values())c.button.disabled=c.previousDisabled===true||c.input.disabled;}}
 };
 for(const x of CP_MISSING_APPROVED){const row=e('div');row.className='card section';row.append(e('strong',x.code));
  const state=e('p','Checking existing row…'),input=e('input'),button=e('button','Verify and attach missing original');input.type='file';input.accept='.'+x.extension;button.type='button';button.disabled=true;row.append(state,input,button);items.append(row);controls.set(x.code,{state,input,button,previousDisabled:true});
  try{const s=await recovery.scope(x.code);if(!root.isConnected||!isCurrent()||!isFounder())return;if(!s.missing){state.textContent='Already present · skipped';input.disabled=true;continue;}state.textContent='Missing · choose exact approved '+x.extension.toUpperCase()+' ('+x.bytes.toLocaleString()+' bytes)';button.disabled=batchRunning;}catch(err){state.textContent=err.message;input.disabled=true;continue;}
  button.onclick=async()=>{if(batchRunning||!root.isConnected||!isCurrent()||!isFounder()||button.disabled)return;button.disabled=true;
   try{const result=await recovery.recover(x.code,input.files?.[0],v=>doc.defaultView.confirm('Attach exact approved private file to missing '+v.code+'? No other setting will change.'));if(!root.isConnected||!isCurrent()||!isFounder())return;state.textContent=result.state==='cancelled'?'Cancelled · no change':'Verified '+result.state.replaceAll('_',' ');if(result.state!=='cancelled'){input.disabled=true;toast(state.textContent);}else button.disabled=false;}
   catch(err){if(root.isConnected&&isCurrent()&&isFounder()){state.textContent=err.message;button.disabled=false;}}
  };
 }
 if(root.isConnected&&isCurrent()&&isFounder())batchButton.disabled=false;
}

const files=CP_MISSING_APPROVED.map(x=>{const p=inventory.find(a=>a.code===x.code).production.local_path;return new File([readFileSync(p)],basename(p))});
const actor='11111111-1111-4111-8111-111111111111';
let states,events,sourceByPath,confirmCount=0,scenario,uploads=0,founder=true,current=true;
function reset(s={}){scenario=s;states=new Map(CP_MISSING_APPROVED.map((x,i)=>[x.code,{contract:'cp-private-media-recovery-v1',...x,missing:i>1,revision:'a'.repeat(32)}]));events=[];sourceByPath=new Map();confirmCount=0;uploads=0;founder=true;current=true;}
const client={supabaseUrl:STAGE,auth:{getUser:async()=>({data:{user:{id:actor}}})},rpc:async(n,{p_code})=>{assert.equal(n,'owner_cp_media_recovery_scope_v1');events.push('scope:'+p_code);return{data:{...states.get(p_code)}}},functions:{invoke:async(n,{body})=>{assert.equal(n,'stage-cp-private-media-recovery');events.push('attach:'+body.code);if(scenario.failCode===body.code)return{error:'fixture-stop'};const state=states.get(body.code);assert.equal(body.revision,state.revision);states.set(body.code,{...state,missing:false,revision:'b'.repeat(32)});return{data:{contract:state.contract,code:body.code,state:'attached',revision:'b'.repeat(32)}}}}};
const make=()=>createCPMissingOnlyRecovery({client,actor,isCurrent:()=>current,isFounder:()=>founder,upload:async({file})=>{uploads++;const code=CP_MISSING_APPROVED[files.findIndex(f=>f===file)].code;events.push('upload:'+code);const path=actor+'/props/33333333-3333-4333-8333-'+String(uploads).padStart(12,'0')+'.'+file.name.split('.').pop(),url=STAGE+'/storage/v1/object/authenticated/owner-catalog/'+path;sourceByPath.set(url,file);return{bucket:'owner-catalog',url,path}},readback:async(url)=>sourceByPath.get(url)});
const confirmed=()=>{confirmCount++;return true};
const plan=await planCPApprovedBatch(files);assert.equal(plan.length,17);assert.equal(plan.reduce((n,x)=>n+x.bytes,0),11168007);
reset();await assert.rejects(make().recoverBatch([files[0],files[0]],confirmed),/duplicate/);assert.equal(uploads,0);assert.equal(confirmCount,0);
reset();const fake=new File([new Uint8Array(files[2].size)],files[2].name);await assert.rejects(make().recoverBatch([files[0],fake],confirmed),/hash mismatch/);assert.equal(uploads,0);
reset();const renamed=new File([files[2]],'unapproved.gif');await assert.rejects(make().recoverBatch([renamed],confirmed),/renamed/);assert.equal(uploads,0);
reset();let res=await make().recoverBatch(files,()=>false);assert.equal(res.state,'cancelled');assert.equal(uploads,0);
reset();res=await make().recoverBatch(files,plan=>{confirmCount++;assert.equal(plan.codes.length,15);assert.equal(plan.skipped.length,2);return true});assert.equal(confirmCount,1);assert.equal(res.state,'completed');assert.equal(res.completed.length,15);assert.equal(res.skipped.length,2);assert.equal(uploads,15);
const io=events.filter(x=>/^(upload|attach):/.test(x));assert.equal(io.length,30);for(let i=0;i<io.length;i+=2)assert.equal(io[i].slice(7),io[i+1].slice(7));
reset({failCode:CP_MISSING_APPROVED[3].code});res=await make().recoverBatch(files,confirmed);assert.equal(res.state,'stopped');assert.equal(res.completed.length,1);assert.equal(res.remaining.length,14);assert.equal(uploads,2);assert.equal(confirmCount,1);
reset();res=await make().recoverBatch(files,plan=>{confirmCount++;const id=plan.codes[0];states.set(id,{...states.get(id),revision:'c'.repeat(32)});return true});assert.equal(res.state,'stopped');assert.equal(uploads,0);
reset();res=await make().recoverBatch(files.slice(0,2),confirmed);assert.equal(res.state,'no_missing');assert.equal(confirmCount,0);assert.equal(uploads,0);
reset();founder=false;await assert.rejects(make().recoverBatch(files,confirmed),/Stage Founder/);assert.equal(uploads,0);
console.log('PASS exact 17-file originals, 15 sequential missing-only, 2 existing skipped, one confirmation, no retry/overwrite, stop on CAS/hash/error; no actual upload.');
