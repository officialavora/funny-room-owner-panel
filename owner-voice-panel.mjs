import {providers} from './provider-registry.mjs';
const supported=k=>typeof k==='string'&&Object.hasOwn(providers,k);
export function createVoiceProviderPanel({environment,readOwnerState,saveDesiredProvider}){
 let stamp=0,current=null,saving=null;
 const availability=r=>r?.registered!==true?'Not configured':
   r.parityVerified!==true?'Android voice checks pending':
   r.entitlementVerified!==true?'Plan or quota unverified':'Prepared, not active';
 function model(){
  if(!current)return {available:false,voiceConnected:false,choices:[]};
  return {available:true,environment,voiceConnected:current.voiceConnected,mediaTestOnly:current.mediaTestOnly,
    prepareRevision:current.revision,canPrepare:current.canPrepare,activeProvider:current.activeProvider,desiredProvider:current.desiredProvider,
    choices:Object.keys(providers).map(value=>({value,label:providers[value].label,status:availability(current.profiles?.[value])}))};
 }
 function clean(r){
  if(r?.environment!==environment||r.ownerRole!=='founder'||!Number.isSafeInteger(r.revision)||r.revision<1||
     typeof r.voiceConnected!=='boolean'||typeof r.mediaTestOnly!=='boolean'||
     (r.mediaTestOnly&&r.voiceConnected)||
     (r.voiceConnected?!supported(r.activeProvider):r.activeProvider!==null)||
     (r.desiredProvider!==null&&!supported(r.desiredProvider)))return null;
  return Object.freeze({revision:r.revision,voiceConnected:r.voiceConnected,mediaTestOnly:r.mediaTestOnly,canPrepare:r.canPrepare===true,
    activeProvider:r.activeProvider,desiredProvider:r.desiredProvider,profiles:r.profiles});
 }
 async function load(){
  const k=++stamp;current=null;
  try {
   const r=clean(await readOwnerState({environment}));
   if(k===stamp)current=r;
  }catch{}
  return model();
 }
 async function prepare(provider){
  const base=current,k=stamp;
  if(!base?.canPrepare||!supported(provider)||saving)return {ok:false};
  if(base.desiredProvider===provider)return {ok:true,applied:false,unchanged:true};
  const attempt=Symbol();saving=attempt;
  try{
   // Endpoint must pin founder and CAS. This call saves only pending preference, never activates.
   const r=clean(await saveDesiredProvider({environment,provider,expectedRevision:base.revision,mode:'prepare_only'}));
   if(k!==stamp||base!==current)return {ok:false};
   if(!r||r.revision!==base.revision+1||r.desiredProvider!==provider||
      r.voiceConnected!==base.voiceConnected||r.activeProvider!==base.activeProvider||r.mediaTestOnly!==base.mediaTestOnly){
     current=null;return {ok:false};
   }
   current=r;return {ok:true,applied:false};
  }catch{return {ok:false};}
  finally{if(saving===attempt)saving=null;}
 }
 return {load,model,prepare,close(){++stamp;current=null;}};
}
