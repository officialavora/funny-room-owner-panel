// Read-only probe; it never invokes a provider/save/activation RPC.
export function mountStageGuestReadiness({page,el,client,isCurrent,environment}){
 const section=el('section');const button=el('button','Check Staging Guest Mic configuration');button.type='button';button.className='btn';
 const status=el('p',environment==='staging'?'Configuration has not been checked.':'This configuration probe is available only in Staging.');status.setAttribute('role','status');
 section.append(el('h4','Guest Mic configuration'),button,status);page.append(section);
 button.disabled=environment!=='staging'||typeof client?.functions?.invoke!=='function';
 button.onclick=async()=>{
  if(button.disabled||!isCurrent()||!page.contains(section))return;button.disabled=true;status.textContent='Checking configured prerequisites…';
  try{
   const{data,error}=await client.functions.invoke('stage-guest-mic-readiness',{body:{action:'readiness'}});
   if(!isCurrent()||!page.contains(section))return;
   const flags=['independentAppConfigured','independentCertificateConfigured','cohostAuthConfigured'];
   if(error||data?.schemaVersion!==1||data.environment!=='staging'||data.project!=='supaxsiylqysvzutwjrw'||!flags.every(k=>typeof data[k]==='boolean')||data.guestMicActivated!==false||data.providerAdmissionVerified!==false||data.connectedObserverVerified!==false)throw Error('unverified');
   status.textContent=`Independent app: ${data.independentAppConfigured?'configured':'missing or invalid'}. Certificate: ${data.independentCertificateConfigured?'configured':'missing or invalid'}. Co-host authorization: ${data.cohostAuthConfigured?'configured':'off'}. Provider connectivity and Guest Mic admission remain unverified; this check activates nothing.`;
  }catch{if(isCurrent()&&page.contains(section))status.textContent='Configuration could not be verified. Nothing was activated.'}
  finally{if(isCurrent()&&page.contains(section))button.disabled=false}
 };
 return section;
}
