import {mountStageGuestReadiness} from './stage-guest-mic-readiness-panel.mjs';
import {createVoiceProviderPanel} from './owner-voice-panel.mjs';
const providerLabels=Object.freeze({agora:'Agora',cloudflare:'Cloudflare RealtimeKit',tencent:'Tencent RTC',zegocloud:'ZEGOCLOUD'});
export async function showOwnerVoiceProviderPage({root,rpc,client,isCurrent,environment,toast=()=>{},confirmChange=message=>globalThis.confirm?.(message)===true}){
 if(!isCurrent())return;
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
 async function renderReadiness(label,revision,desiredProvider,button,activeCompany){
  button.disabled=true;button.onclick=null;
  activeCompany.textContent='Current voice company: checking…';
  try {
   const r=await rpc('owner_load_voice_activation_v1',{p_environment:environment});
   if(!checkVisible(label,revision,desiredProvider))return;
   if(!validReadiness(r,revision)){
    activeCompany.textContent='Current voice company: unverified';
    label.textContent='Release status could not be verified. Refresh before making changes.';return;
   }
   label.textContent=(r.enabled?'Voice routing enabled. ':'Voice routing off. ')+messages[r.readiness];
   activeCompany.textContent='Current voice company: '+(r.enabled?providerLabels[r.activeProvider]:'OFF');
   button.textContent=r.enabled?'Turn voice OFF':'Turn voice ON';
   button.setAttribute('aria-checked',String(r.enabled));
   button.disabled=!r.enabled&&!r.canActivate;
   button.onclick=async()=>{
    if(button.disabled||!checkVisible(label,revision,desiredProvider))return;
    const enable=!r.enabled;
    if(confirmChange(enable?'Turn on the checked voice provider for this environment?':'Turn off voice for this environment?')!==true)return;
    if(!checkVisible(label,revision,desiredProvider))return;
    button.disabled=true;
    try{
     const changed=await rpc('owner_set_voice_activation_v1',{p_environment:environment,p_expected_prepare:revision,
        p_expected_runtime:r.runtimeRevision,p_enable:enable});
     if(!checkVisible(label,revision,desiredProvider))return;
     if(!validReadiness(changed,revision)||changed.enabled!==enable||changed.runtimeRevision!==r.runtimeRevision+1||
        (enable?!Object.hasOwn(providerLabels,desiredProvider)||changed.activeProvider!==desiredProvider:changed.activeProvider!==null)){
       label.textContent='Voice switch outcome unverified. Reopen before retrying.';return;
     }
     toast(enable?'Voice routing ON confirmed.':'Voice routing OFF confirmed.');
     void renderReadiness(label,revision,desiredProvider,button,activeCompany);
    }catch{
     if(checkVisible(label,revision,desiredProvider))label.textContent='Voice switch outcome unverified. Reopen before retrying.';
    }
   };
  }catch{if(checkVisible(label,revision,desiredProvider)){activeCompany.textContent='Current voice company: unverified';label.textContent='Release status unavailable; the saved company does not activate voice.';}}
 }
 const render=m=>{
  if(!isCurrent()){state.close();return;}
  const page=el('section');page.className='card';
  page.append(el('h3','Room voice provider'),el('p','Choose the next company. Saving does not activate or reconnect room voice.'));
  mountStageGuestReadiness({page,el,client,isCurrent,environment});
  if(!m.available){page.append(el('p','Provider settings could not be verified. Nothing was activated.'));root.replaceChildren(page);return;}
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
  page.append(nextCompany,activeCompany,label,list,save,voice,status);root.replaceChildren(page);
  void renderReadiness(status,m.prepareRevision,m.desiredProvider,voice,activeCompany);
 };
 render(await state.load());
}


