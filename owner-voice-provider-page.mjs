import {mountStageGuestReadiness} from './stage-guest-mic-readiness-panel.mjs';
import {createVoiceProviderPanel} from './owner-voice-panel.mjs';
import {mountStageVoiceV2,createStageVoiceV2Rpc} from './owner-voice-v2-control.mjs?v=20261231-voice-sync-8b920682b26f';
export {createStageVoiceV2Rpc};
const providerLabels=Object.freeze({agora:'Agora',cloudflare:'Cloudflare RealtimeKit',tencent:'Tencent RTC',zegocloud:'ZEGOCLOUD'});
export async function showOwnerVoiceProviderPage({root,rpc,v2Rpc,client,isCurrent,environment,mountScopeReadiness=()=>{},toast=()=>{},confirmChange=message=>globalThis.confirm?.(message)===true}){
 if(!isCurrent())return;
 const v2Control=!!v2Rpc&&environment==='staging';
 const state=createVoiceProviderPanel({environment,
   readOwnerState:({environment})=>rpc('owner_load_voice_provider_prepare_v1',{p_environment:environment}),
   saveDesiredProvider:({environment,provider,expectedRevision,mode})=>rpc('owner_save_voice_provider_prepare_v1',
      {p_environment:environment,p_provider:provider,p_expected_revision:expectedRevision,p_mode:mode})});
 const el=(tag,text)=>{const n=root.ownerDocument.createElement(tag);if(text)n.textContent=text;return n;};
 const messages=Object.freeze({
  choose_provider:'Choose and save the next company first.',
  provider_evidence_missing:'Release evidence for this company is still missing.',
  provider_evidence_expired:'The release evidence has expired and must be rechecked.',
  media_voice_off_test_pending:'Entry video, Entry sound and shared MP3 must pass with voice off.',
  android_voice_test_pending:'Android voice, Bluetooth, mic and reconnect checks are pending.',
  plan_or_quota_pending:'The voice plan or allowance is not verified.',
  ready_for_separate_approval:'Checks recorded. Saving a company still does not turn voice on.'
 });
 const validReadiness=(r,revision)=>
  r?.prepareRevision===revision&&Number.isSafeInteger(r?.runtimeRevision)&&r.runtimeRevision>=1&&
  typeof r.enabled==='boolean'&&typeof r.canActivate==='boolean'&&
  (r.enabled?Object.hasOwn(providerLabels,r.activeProvider):r.activeProvider===null)&&
  Object.hasOwn(messages,r.readiness)&&r.canActivate===(r.readiness==='ready_for_separate_approval');
 const checkVisible=(label,revision,desiredProvider)=>isCurrent()&&state.model().prepareRevision===revision&&state.model().desiredProvider===desiredProvider&&root.contains(label);
 let backendStamp=0,readinessStamp=0;
 async function renderBackendEvidence(label,revision,desiredProvider,routing){
  const stamp=++backendStamp,current=()=>stamp===backendStamp&&checkVisible(label,revision,desiredProvider);
  label.textContent='Backend and provider allowance: checking…';
  try{
   const b=await rpc('owner_load_stage_voice_backend_v1',{p_environment:environment});
   if(!current())return;
   const verified=b?.environment==='staging'&&b.prepareRevision===revision&&b.routingEnabled===routing.enabled&&b.databaseExecutorInstalled===true&&typeof b.runtimeRoleMembershipObserved==='boolean'&&typeof b.roomMappingPresent==='boolean'&&typeof b.hardwareProofStorageInstalled==='boolean'&&b.vendorConnection==='not_verified'&&b.remainingMinutes==='unknown';
   if(!verified){label.textContent='Backend evidence could not be verified. Vendor connection and allowance remain unknown.';return;}
   const details='Backend executor installed; scoped runtime roles '+(b.runtimeRoleMembershipObserved?'observed':'not observed')+'; room mapping '+(b.roomMappingPresent?'present':'not present')+'; hardware proof storage '+(b.hardwareProofStorageInstalled?'installed':'not verified')+'. Vendor connection and remaining provider minutes are unverified.';
   label.textContent=details;
   if(routing.enabled&&routing.activeProvider!==desiredProvider&&Object.hasOwn(providerLabels,desiredProvider)){
    const args={p_environment:environment,p_provider:desiredProvider,p_prepared_revision:revision,p_runtime_revision:routing.runtimeRevision};
    const pre=await rpc('owner_preflight_voice_switch_v1',args);
    if(!current())return;
    if(pre?.provider!==desiredProvider||pre.preparedRevision!==revision||pre.runtimeRevision!==routing.runtimeRevision||pre.routingChanged!==false||!['ready','blocked'].includes(pre.status)){label.textContent=details+' Provider handoff could not be verified.';return;}
    label.textContent=details+(pre.status==='ready'?' Legacy handoff preflight returned ready; separate verified v2 admission is still required. No switch was requested.':' Provider handoff blocked. This preflight made no routing change; reopen to verify current routing.');
   }
  }catch{if(current())label.textContent='Backend or handoff evidence could not be verified. Vendor connection and allowance remain unknown.';}
 }
 function invalidateRouting(label,button,activeCompany,backendEvidence){
  ++readinessStamp;++backendStamp;backendEvidence.textContent='Backend and provider allowance: waiting for verified routing…';
  button.disabled=true;button.onclick=null;activeCompany.textContent='Current voice company: checking…';
  if(v2Control){button.textContent='Checking voice routing…';button.removeAttribute?.('role');button.removeAttribute?.('aria-checked');label.textContent='Routing state being rechecked; no new action available.';}
 }
 async function renderReadiness(label,revision,desiredProvider,button,activeCompany,backendEvidence,v2Snapshot=null,v2Root=null){
  invalidateRouting(label,button,activeCompany,backendEvidence);
  const stamp=readinessStamp,visible=()=>stamp===readinessStamp&&checkVisible(label,revision,desiredProvider);
  try {
   const r=await rpc('owner_load_voice_activation_v1',{p_environment:environment});
   if(!visible())return false;
   if(!validReadiness(r,revision)){
    activeCompany.textContent='Current voice company: unverified';
    label.textContent='Release status could not be verified. Refresh before making changes.';return false;
   }
   const matches=!v2Snapshot||(v2Snapshot.prepareRevision===revision&&v2Snapshot.desiredProvider===desiredProvider&&v2Snapshot.runtimeRevision===r.runtimeRevision&&v2Snapshot.enabled===r.enabled&&v2Snapshot.activeProvider===r.activeProvider);
   label.textContent=(r.enabled?'Voice routing enabled. ':'Voice routing off. ')+(v2Control?'Legacy release evidence: ':'')+messages[r.readiness]+(!matches?' Switch snapshot differs; refresh verified switch.':v2Control?' Verified switch below has separate activation checks.':'');
   void renderBackendEvidence(backendEvidence,revision,desiredProvider,r);
   activeCompany.textContent='Current voice company: '+(r.enabled?providerLabels[r.activeProvider]:'OFF');
   button.textContent=r.enabled?'Turn voice OFF':v2Control?'Voice OFF — use verified switch below':'Turn voice ON';
   button.setAttribute('role','switch');button.setAttribute('aria-checked',String(r.enabled));
   button.disabled=!r.enabled&&(v2Control||!r.canActivate);
   button.onclick=async()=>{
    if(button.disabled||!visible())return;
    const enable=!r.enabled;
    if(enable&&v2Control)return;
    if(confirmChange(enable?'Turn on the checked voice provider for this environment?':'Turn off voice for this environment?')!==true)return;
    if(!visible())return;
    button.disabled=true;
    if(v2Control){v2Root?.replaceChildren();invalidateRouting(label,button,activeCompany,backendEvidence);}
    try{
     const changed=await rpc('owner_set_voice_activation_v1',{p_environment:environment,p_expected_prepare:revision,
        p_expected_runtime:r.runtimeRevision,p_enable:enable});
     if(!checkVisible(label,revision,desiredProvider))return;
     if(!validReadiness(changed,revision)||changed.enabled!==enable||changed.runtimeRevision!==r.runtimeRevision+1||
        (enable?!Object.hasOwn(providerLabels,desiredProvider)||changed.activeProvider!==desiredProvider:changed.activeProvider!==null)){
       label.textContent='Voice switch outcome unverified. Reopen before retrying.';if(v2Control){toast('Voice OFF outcome unverified. Rechecking routing.',true);render(state.model());}return;
     }
     toast(enable?'Voice routing ON confirmed.':'Voice routing OFF confirmed.');
     if(v2Control)render(state.model());else void renderReadiness(label,revision,desiredProvider,button,activeCompany,backendEvidence);
    }catch{
     if(checkVisible(label,revision,desiredProvider)){label.textContent='Voice switch outcome unverified. Reopen before retrying.';if(v2Control){toast('Voice OFF outcome unverified. Rechecking routing.',true);render(state.model());}}
    }
   };
   return matches;
  }catch{if(visible()){activeCompany.textContent='Current voice company: unverified';label.textContent='Release status unavailable; the saved company does not activate voice.';}return false;}
 }
 const render=m=>{
  if(!isCurrent()){state.close();return;}
  const page=el('section');page.className='card';
  page.append(el('h3','Room voice provider'),el('p','Choose the next company. Saving does not activate or reconnect room voice.'));
  mountStageGuestReadiness({page,el,client,isCurrent,environment});
  if(!m.available){page.append(el('p','Provider settings could not be verified. Nothing was activated.'));root.replaceChildren(page);if(v2Control)try{mountScopeReadiness()}catch{}return;}
  const nextCompany=el('p','Next selected company: '+(providerLabels[m.desiredProvider]??'Not selected'));
  const activeCompany=el('p','Current voice company: checking…');activeCompany.setAttribute('role','status');
  const label=el('label','Next voice provider');label.htmlFor='owner-voice-provider';const list=el('select');list.id=label.htmlFor;
  const empty=el('option','Select a provider');empty.value='';empty.disabled=true;list.append(empty);
  for(const p of m.choices){const option=el('option',p.label+' · '+p.status);option.value=p.value;list.append(option);}
  list.value=m.desiredProvider??'';list.disabled=!m.canPrepare;
  const save=el('button','Save next provider');save.type='button';save.disabled=!m.canPrepare||!list.value||list.value===m.desiredProvider;save.className='btn';
  list.onchange=()=>{save.disabled=!m.canPrepare||!list.value||list.value===m.desiredProvider;};
  save.onclick=async()=>{
   if(!isCurrent()||save.disabled)return;
   save.disabled=true;list.disabled=true;
   const r=await state.prepare(list.value);
   if(!isCurrent()){state.close();return;}
   if(r.ok){toast('Next provider saved. Voice not activated.');render(state.model());}
   else{toast('Save was not verified. Reopen the page before retrying.',true);page.append(el('p','Reopen to check the saved selection.')); }
  };
  const status=el('p','Checking release status…');status.setAttribute('role','status');
  const voice=el('button','Turn voice ON');voice.type='button';voice.setAttribute('role','switch');voice.setAttribute('aria-checked','false');voice.disabled=true;voice.className='btn';
  const backendEvidence=el('p','Backend and provider allowance: waiting for verified routing…');backendEvidence.setAttribute('role','status');
  page.append(nextCompany,activeCompany,label,list,save,voice,status,backendEvidence);
  const v2Root=v2Control?el('div'):null;if(v2Root)page.append(v2Root);
  root.replaceChildren(page);
  if(v2Control)try{mountScopeReadiness()}catch{}
  if(v2Root)mountStageVoiceV2({root:v2Root,rpc:v2Rpc,isCurrent:()=>isCurrent()&&root.contains(v2Root),confirm:confirmChange,onRoutingInvalidated:()=>invalidateRouting(status,voice,activeCompany,backendEvidence),onRoutingRead:snapshot=>renderReadiness(status,m.prepareRevision,m.desiredProvider,voice,activeCompany,backendEvidence,snapshot,v2Root)});
  else void renderReadiness(status,m.prepareRevision,m.desiredProvider,voice,activeCompany,backendEvidence);
 };
 render(await state.load());
}


