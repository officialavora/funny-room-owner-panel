import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
import {STAGE_AUTH_URL,STAGE_PUBLIC_KEY,isExistingStageOwner} from './staging-recovery-route.mjs';
const status=document.querySelector('#status'),form=document.querySelector('#recovery');
const fragment=new URLSearchParams(location.hash.slice(1)),isRecovery=fragment.get('type')==='recovery';
const client=createClient(STAGE_AUTH_URL,STAGE_PUBLIC_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:true,storageKey:'funny-room-staging-recovery-v1'}});
let verified=false,busy=false;
const setRecoveryInputs=enabled=>{for(const field of form.querySelectorAll('input,button[type=submit]'))field.disabled=!enabled;};
async function prepare(){
 try{
  if(!isRecovery)throw Error('This recovery link is missing or expired. Request another email from Staging sign-in.');
  const {error:sessionError}=await client.auth.getSession();if(sessionError)throw sessionError;
  const {data,error}=await client.auth.getUser();if(error)throw error;
  if(!isExistingStageOwner(data.user))throw Error('This link does not belong to the existing Staging Founder account.');
  history.replaceState(null,'',location.pathname);
  verified=true;setRecoveryInputs(true);form.hidden=false;status.textContent='Link verified. Choose your new Staging password below.';
 }catch{history.replaceState(null,'',location.pathname);status.textContent='The Staging recovery link could not be verified. It may have expired or already been used. Request a fresh recovery email from Staging sign-in.';}
}
form.addEventListener('submit',async event=>{
 event.preventDefault();if(!verified||busy)return;
 const password=document.querySelector('#newPassword'),confirm=document.querySelector('#confirmPassword');
 if(password.value.length<8||password.value!==confirm.value){status.textContent='Use at least 8 characters and enter the same password twice.';return;}
 busy=true;const button=form.querySelector('button');button.disabled=true;
 try{
  // Recheck the original Stage user immediately before updating their password.
  const {data,error:identityError}=await client.auth.getUser();if(identityError||!isExistingStageOwner(data.user))throw Error('Staging session expired.');
  const {error}=await client.auth.updateUser({password:password.value});if(error)throw error;
  password.value='';confirm.value='';form.hidden=true;verified=false;setRecoveryInputs(false);
  await client.auth.signOut({scope:'local'});status.textContent='Staging password saved. Return to Staging sign-in and use the new password.';
 }catch(error){status.textContent=error.message||'Could not save the Staging password. Request a fresh recovery link.';}
 finally{busy=false;button.disabled=!verified;}
});
void prepare();
