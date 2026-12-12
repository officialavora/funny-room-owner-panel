import {showOwnerVoiceProviderPage} from './owner-voice-provider-page.mjs';
const URL='https://supaxsiylqysvzutwjrw.supabase.co';
const allowed=new Set(['owner_load_voice_provider_prepare_v1','owner_save_voice_provider_prepare_v1',
  'owner_load_voice_activation_v1','owner_set_voice_activation_v1']);
export function createStagePanelVoiceRpc({client,config,rpc,isCurrent,isFounder}){
 if(client?.supabaseUrl!==URL||config?.url!==URL||config?.environment!=='staging')throw Error('Staging owner client required');
 return async (name,args)=>{
  if(!isCurrent()||!isFounder()||!allowed.has(name)||args?.p_environment!=='staging')throw Error('Current Staging Founder required');
  const reply=await rpc(name,args);
  if(!isCurrent()||!isFounder())throw Error('Staging owner context changed');
  return reply;
 };
}
export async function mountStageOwnerRuntime({root,client,stageVoiceConfig,rpc,isCurrent,isFounder,back,showRuntimeSwitches,toast,
 showVoice=showOwnerVoiceProviderPage}){
 if(!isCurrent()||!isFounder())throw Error('Founder access required');
 const voiceRpc=createStagePanelVoiceRpc({client,config:stageVoiceConfig,rpc,isCurrent,isFounder});
 const d=root.ownerDocument;
 const stage=d.createElement('p'), controls=d.createElement('section'),voice=d.createElement('section');
 stage.textContent='Staging • no Production controls';
 root.replaceChildren(stage,voice,controls);
 await Promise.all([
   showRuntimeSwitches({root:controls,rpc,isCurrent,back}),
   showVoice({root:voice,rpc:voiceRpc,isCurrent,environment:'staging',toast})
 ]);
}
