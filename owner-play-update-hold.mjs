const LANE_PACKAGES=Object.freeze({'https://supaxsiylqysvzutwjrw.supabase.co':'com.funnyroomdev.funnyroom.staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'com.funnyroomdev.funnyroom'});
const integer=x=>Number.isInteger(x)&&x>0&&x<=2100000000;
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
export function packageForClient(client){return LANE_PACKAGES[String(client?.supabaseUrl||'').replace(/\/$/,'')]||null}
export function decodeHold(v,pkg){
 if(!pkg||!v||v.schema!==1||v.package!==pkg||!iso(v.revision)||!iso(v.server_now)||v.device_play_availability_required!==true||v.force_update_control!==false)return null;
 if(v.hold!==null&&(!v.hold||v.hold.kind!=='play_emergency_hold_v1'||v.hold.package!==pkg||!integer(v.hold.target_build)||!iso(v.hold.expires_at)||Date.parse(v.hold.expires_at)<=Date.parse(v.server_now)||Date.parse(v.hold.expires_at)-Date.parse(v.server_now)>86400000))return null;
 return v;
}
export function buildHoldArgs(snapshot,form){
 if(!snapshot||!form?.confirmed||!['hold','clear'].includes(form.mode)||typeof form.reason!=='string'||[...form.reason.trim()].length<8||[...form.reason.trim()].length>500)return null;
 let target=null,expires=null;
 if(form.mode==='hold'){
  if(!/^[1-9][0-9]{0,9}$/.test(String(form.build))||!integer(Number(form.build))||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(?::[0-9]{2})?$/.test(form.ends))return null;
  target=Number(form.build);let when=new Date(form.ends+(form.ends.length===16?':00':'')+'Z');
  if(!Number.isFinite(when.getTime())||when.toISOString().slice(0,form.ends.length)!==form.ends||when.getTime()<=Date.parse(snapshot.server_now)||when.getTime()-Date.parse(snapshot.server_now)>86400000)return null;expires=when.toISOString();
 }
 return {p_expected_updated_at:snapshot.revision,p_target_build:target,p_expires_at:expires,p_reason:form.reason.trim()};
}
export async function showPlayUpdateHold({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Invalid deadline');
 const pkg=packageForClient(client);if(!pkg)throw Error('Unknown lane');
 document.querySelectorAll('[data-scoped-inspection]').forEach(x=>x.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const modal=E('dialog'),shell=E('div'),mode=E('select'),build=E('input'),ends=E('input'),reason=E('textarea'),confirm=E('input'),status=E('p'),reload=E('button','Read verified status'),save=E('button','Save verified emergency hold'),close=E('button','Close');
 modal.setAttribute('data-scoped-inspection','');modal.setAttribute('aria-label','Google Play update safety');shell.className='dialog-card';status.setAttribute('role','status');
 for(const [id,label] of [['hold','Temporarily pause exact available Play build'],['clear','Clear emergency pause']]){let option=E('option',label);option.value=id;mode.append(option);}
 build.type='number';build.min='1';build.max='2100000000';build.step='1';ends.type='datetime-local';ends.step='1';reason.maxLength=500;confirm.type='checkbox';for(let b of [reload,save,close])b.type='button';
 const field=(label,x)=>{const l=E('label',label);l.append(x);return l};
 shell.append(E('h3','Google Play update safety'),E('p',pkg.endsWith('.staging')?'STAGING only — private Android eligibility not assumed.':'PRODUCTION only — Google Play device eligibility required.'),E('p','Play on each device decides whether an actual newer immediate update is available. This control can only temporarily suppress that exact build for up to 24 hours. It does not publish, force an unavailable version, permit sideloads, or change launch maintenance.'),field('Action',mode),field('Exact target build',build),field('Expiry UTC (up to 24h)',ends),field('Private audit reason (8–500 characters)',reason),field('Confirm exact selected lane and action',confirm),reload,save,status,close);modal.append(shell);document.body.append(modal);
 let live=true,busy=false,actor=null,sub=null,snapshot=null,stop=null;const current=()=>live&&isCurrent();
 const disable=()=>{for(const x of [mode,build,ends,reason,confirm,save])x.disabled=busy||!snapshot;reload.disabled=busy};
 function retire(){if(!live)return;live=false;stop?.();sub?.unsubscribe?.();modal.remove();}
 modal.addEventListener('close',retire,{once:true});modal.addEventListener('cancel',retire,{once:true});close.onclick=()=>modal.close();modal.showModal();
 async function run(action,write=false){
  if(!current()||busy)return null;busy=true;disable();const ctr=new AbortController();let timer;
  const halt=new Promise((_,reject)=>{stop=()=>{ctr.abort();reject(Error('retired'))};timer=setTimeout(stop,deadlineMs)});
  const one=async(fn)=>{const q=fn();return Promise.race([typeof q?.abortSignal==='function'?q.abortSignal(ctr.signal):q,halt])};
  const auth=async()=>{const x=await one(()=>client.auth.getUser());const id=x?.data?.user?.id;if(x?.error||!id||actor&&actor!==id||!current())throw Error('actor');actor=id;if(!sub)sub=client.auth.onAuthStateChange?.((_e,s)=>{if(s?.user?.id!==actor)modal.close()})?.data?.subscription};
  try{await auth();if(!current())return null;const x=await one(action);await auth();if(x.error||!current())throw Error('rpc');return decodeHold(x.data,pkg)}
  catch{if(current())status.textContent=write?'Outcome not verified. Reload before another change.':'Update safety status unavailable on this lane.';return null}
  finally{clearTimeout(timer);ctr.abort();stop=null;busy=false;if(current())disable();}
 }
 async function read(){snapshot=null;disable();const x=await run(()=>client.rpc('owner_read_play_update_hold_v1'));if(!current()||!x)return;snapshot=x;mode.value=x.hold?'clear':'hold';build.value=x.hold?String(x.hold.target_build):'';ends.value=x.hold?new Date(x.hold.expires_at).toISOString().slice(0,19):'';confirm.checked=false;reason.value='';status.textContent=x.hold?'Verified temporary hold · exact build '+x.hold.target_build+' · expires UTC '+x.hold.expires_at:'No temporary hold. Actual Google Play eligibility remains device-specific.';disable();}
 reload.onclick=read;save.onclick=async()=>{const args=buildHoldArgs(snapshot,{mode:mode.value,build:build.value,ends:ends.value,reason:reason.value,confirmed:confirm.checked});if(!args){status.textContent='Check exact build, UTC expiry, private reason and confirmation.';return}snapshot=null;disable();const x=await run(()=>client.rpc('owner_save_play_update_hold_v1',args),true);if(!current()||!x)return;if(args.p_target_build===null?x.hold!==null:x.hold?.target_build!==args.p_target_build||Date.parse(x.hold?.expires_at)!==Date.parse(args.p_expires_at)){status.textContent='Response not verified. Reload before another change.';return}status.textContent='Verified update safety setting. Reload before another change.';};
 await read();
}
