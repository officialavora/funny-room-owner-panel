const PROVIDERS=Object.freeze({
 cloudflare_workers_ai:'Cloudflare Workers AI',groq:'Groq',azure_ai:'Microsoft Azure Speech',ibm_watson_stt:'IBM Watson Speech to Text',speechmatics:'Speechmatics',
});
const MODES=Object.freeze({text:'Text replies',recorded_stt:'Recorded speech to text',live_stt:'Live speech to text',tts:'Provider reply speech',audio_turn:'Complete audio turn',full_duplex:'Full-duplex conversation'});
const SWITCH_MODES=new Set(['text','recorded_stt','live_stt']);
const STATES=Object.freeze({
 plan_unverified:'Free plan not verified',ambiguous_entitlement:'Conflicting entitlement evidence',
 entitlement_expired_or_revoked:'Entitlement expired or revoked',capability_unverified:'Capability not verified',
 eligible_free:'Free eligibility verified',quota_exhausted:'Verified quota exhausted',synthetic_only:'Synthetic test only',
});
const READ='owner_read_baby_ai_providers_v1',SET='owner_set_baby_ai_provider_v1';
const revision=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x)&&BigInt(x)<=9223372036854775807n;
const stamp=x=>x===null||(typeof x==='string'&&x.length<=70&&Number.isFinite(Date.parse(x)));
const validReason=x=>x.length>=8&&x.length<=250&&!/[\x00-\x1f\x7f]/.test(x);
export function decodeBabyProviderStatus(x,lane,actor){
 if(!x||x.schemaVersion!==1||x.lane!==lane||x.actorId!==actor||x.billingChanged!==false||x.autoSwitch!==false||x.autoRenew!==false||
 x.verifiedMeterNotInvoice!==true||x.humanFallback!==true||!Array.isArray(x.modes)||x.modes.length!==Object.keys(MODES).length||
 !Array.isArray(x.experimentalCandidates)||x.experimentalCandidates.length!==1||x.experimentalCandidates[0]?.id!=='google_gemini'||
 x.experimentalCandidates[0].state!=='synthetic_only'||x.experimentalCandidates[0].selectable!==false)throw Error('Provider registry response not verified');
 const seen=new Set(),modes={};
 for(const m of x.modes){
  if(!m||!Object.hasOwn(MODES,m.mode)||seen.has(m.mode)||typeof m.enabled!=='boolean'||!revision(m.revision)||
  !(m.selectedProvider===null||Object.hasOwn(PROVIDERS,m.selectedProvider))||(m.enabled&&m.selectedProvider===null)||
  !Array.isArray(m.providers)||m.providers.length!==Object.keys(PROVIDERS).length)throw Error('Provider mode contract not verified');
  seen.add(m.mode);const providers={},ids=new Set();
  for(const p of m.providers){
   if(!p||!Object.hasOwn(PROVIDERS,p.id)||ids.has(p.id)||!Object.hasOwn(STATES,p.state)||!stamp(p.until)||
   !Array.isArray(p.candidateCapabilities)||new Set(p.candidateCapabilities).size!==p.candidateCapabilities.length||
   p.candidateCapabilities.some(c=>!Object.hasOwn(MODES,c))||
   !(p.remainingVerifiedMeterUnits===null||revision(p.remainingVerifiedMeterUnits)))throw Error('Provider evidence not verified');
   const metered=p.state==='eligible_free'||p.state==='quota_exhausted';
   if(metered?(!revision(p.remainingVerifiedMeterUnits)||typeof p.meterKey!=='string'||!p.meterKey.trim()||p.until===null||!p.candidateCapabilities.includes(m.mode)):
     (p.remainingVerifiedMeterUnits!==null||p.meterKey!==null||p.until!==null))throw Error('Provider quota scope not verified');
   ids.add(p.id);
   // Names and arbitrary evidence never enter the UI. Only recognized provider IDs and typed readiness.
   providers[p.id]={id:p.id,state:p.state,until:p.until,remaining:p.remainingVerifiedMeterUnits,capabilities:p.candidateCapabilities.slice()};
  }
  modes[m.mode]={enabled:m.enabled,selected:m.selectedProvider,revision:m.revision,providers};
 }
 return modes;
}
export function createBabyProviderAdapter({rpc,lane,actor}){
 return {
  read:async()=>decodeBabyProviderStatus(await rpc(READ,{}),lane,actor),
  switch:async({mode,provider,expected,note})=>{
   if(!SWITCH_MODES.has(mode)||!Object.hasOwn(PROVIDERS,provider)||!revision(expected)||!validReason(note))throw Error('Invalid provider change');
   return decodeBabyProviderStatus(await rpc(SET,{p_mode:mode,p_provider:provider,p_enabled:true,p_expected_revision:expected,p_reason:note}),lane,actor);
  },
 };
}
export function providerSelectable(p,now=Date.now()){
 return Boolean(p?.state==='eligible_free'&&revision(p.remaining)&&BigInt(p.remaining)>0n&&p.until!==null&&Date.parse(p.until)>now);
}
export function mountBabyProviders({root,adapter,isCurrent,confirmSave=message=>globalThis.confirm?.(message)===true}){
 const live=()=>root?.isConnected&&isCurrent();
 if(!live()||root.querySelector('[data-baby-provider-choice]'))return false;
 const d=root.ownerDocument,node=(k,p)=>{const x=d.createElement(k);if(p)x.textContent=p;return x;};
 const section=node('div');section.setAttribute('data-baby-provider-choice','');
 const head=node('h4','BABY free provider routing'),desc=node('p','Manual selection only after verified free eligibility. This does not change the room, the app design, or the phone’s reply voice. Human support stays available.');
 const status=node('p');status.setAttribute('role','status');
 const controls=node('div'),rows=node('div'),mode=node('select'),select=node('select'),reason=node('input'),load=node('button','Refresh provider status'),switchBtn=node('button','Save or switch free provider');
 load.type=switchBtn.type='button';reason.type='text';reason.maxLength=250;
 mode.setAttribute('aria-label','BABY request type');select.setAttribute('aria-label','Compatible provider');reason.setAttribute('aria-label','Audit reason');
 for(const [value,label] of Object.entries(MODES)){const o=node('option',label);o.value=value;mode.append(o);}
 let snapshot=null,busy=false;
 const selectedMode=()=>snapshot?.[mode.value];
 const compatible=()=>SWITCH_MODES.has(mode.value)?Object.values(selectedMode()?.providers||{}).filter(p=>providerSelectable(p)):[];
 const canSwitch=()=>!!selectedMode()&&!busy&&compatible().some(p=>p.id===select.value)&&
  (!selectedMode().enabled||select.value!==selectedMode().selected)&&validReason(reason.value.trim());
 const sync=()=>{
  load.disabled=busy;mode.disabled=busy||!snapshot;select.disabled=busy||!snapshot||compatible().length===0;
  reason.disabled=select.disabled;switchBtn.disabled=!canSwitch();
 };
 const reset=()=>{snapshot=null;rows.replaceChildren();select.replaceChildren();sync();};
 function paint(s){
  snapshot=s;const current=s[mode.value];
  rows.replaceChildren(node('p',current.selected?
   (current.enabled?'Configured provider: ':'Routing disabled; saved provider: ')+PROVIDERS[current.selected]+'. Provider eligibility is shown below.':
   'No provider selected for '+MODES[mode.value].toLowerCase()+'.'));
  if(!SWITCH_MODES.has(mode.value))rows.append(node('p','Read-only: original BABY reply voice stays unchanged.'));
  for(const [id,label] of Object.entries(PROVIDERS)){
   const p=current.providers[id],card=node('div');card.append(node('strong',label));
   const quota=p.remaining===null?'Remaining provider quota not verified.':'Verified meter: '+p.remaining+' units remaining. Not a provider invoice.';
   const until=p.until?' Evidence valid until '+new Date(p.until).toISOString()+'.':' No expiry verified.';
   const readiness=p.state==='eligible_free'&&!providerSelectable(p)?'Eligibility held: current verified meter or evidence expiry is not usable':STATES[p.state];
   card.append(node('p',readiness+'. '+quota+until));
   card.append(node('p','Candidate capabilities: '+(p.capabilities.map(x=>MODES[x].toLowerCase()).join(', ')||'none')+'. This is not proof of active service.'));
   rows.append(card);
  }
  const previous=select.value;
  select.replaceChildren(...compatible().map(p=>{const o=node('option',PROVIDERS[p.id]);o.value=p.id;return o;}));
  if(compatible().some(x=>x.id===previous))select.value=previous;
  sync();
 }
 async function request(run){
  if(!live()||busy)return;busy=true;sync();
  try{await run();}
  catch{if(live()){reset();status.textContent='Provider status or switch outcome unverified. Refresh from this Founder session before retrying.';}}
  finally{busy=false;if(live())sync();}
 }
 load.addEventListener('click',()=>void request(async()=>{
  const s=await adapter.read();if(live()){paint(s);status.textContent='Current registry verified. No provider or billing setting changed.';}
 }));
 mode.addEventListener('change',()=>{reason.value='';if(snapshot)paint(snapshot);});select.addEventListener('change',sync);reason.addEventListener('input',sync);
 switchBtn.addEventListener('click',()=>{
  if(!live())return;
  if(!canSwitch()){sync();status.textContent='Refresh provider eligibility before switching.';return;}
  const expected=selectedMode(),requestMode=mode.value,provider=select.value,note=reason.value.trim();
  if(!confirmSave('Use '+PROVIDERS[provider]+' for future BABY '+MODES[requestMode].toLowerCase()+'? No paid service or auto-switch.'))return;
  void request(async()=>{
   const fresh=await adapter.read();if(!live())return;
   const actual=fresh[requestMode];
   if(actual.revision!==expected.revision||actual.enabled!==expected.enabled||actual.selected!==expected.selected||!providerSelectable(actual.providers[provider])){
    paint(fresh);status.textContent='Provider settings changed. Review the verified status before switching.';return;
   }
   const proposed=await adapter.switch({mode:requestMode,provider,expected:expected.revision,note});
   const current=await adapter.read(),next=current[requestMode],receipt=proposed[requestMode];
   if(!next.enabled||next.selected!==provider||next.revision!==receipt.revision||receipt.selected!==provider||!receipt.enabled||
    BigInt(next.revision)!==BigInt(expected.revision)+1n)throw Error('Provider switch readback mismatch');
   if(live()){reason.value='';paint(current);status.textContent='Verified selection for future requests. No billing changed.';}
  });
 });
 controls.append(mode,select,reason,switchBtn,load);section.append(head,desc,rows,controls,node('p','Google Gemini remains a synthetic test candidate; it cannot be selected.'),status);root.append(section);sync();
 load.click();return true;
}
