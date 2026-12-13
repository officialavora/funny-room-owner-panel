export const STAGE_AUTH_URL='https://supaxsiylqysvzutwjrw.supabase.co';
export const STAGE_PUBLIC_KEY='sb_publishable_Zp8KxIYoDB4UAE84dWnHEw_A_ZOpP16';
export const STAGE_OWNER_ID='63ae00f7-4c27-4b3f-918c-6231605fbde6';
export function stagingRecoveryDestination(href){
 try{
  const u=new URL(href);
  if(u.origin!=='https://officialavora.github.io'||!['/funny-room-owner-panel/','/funny-room-owner-panel/index.html'].includes(u.pathname))return null;
  const params=new URLSearchParams(u.hash.slice(1)),stage=u.searchParams.getAll('environment');
  const explicit=stage.length===1&&stage[0]==='staging';
  if(params.get('type')!=='recovery'){
   if(!explicit||!params.has('error_code'))return null;
  }else if(!explicit){
   const part=params.get('access_token')?.split('.')[1];if(!part)return null;
   const claims=JSON.parse(atob(part.replaceAll('-','+').replaceAll('_','/')));
   // This only chooses a page. That page verifies the original token at Stage Auth.
   if(claims.iss!==STAGE_AUTH_URL+'/auth/v1')return null;
  }
  return new URL('staging-recovery.html',u).href+u.hash;
 }catch{return null;}
}
export function isExistingStageOwner(user){
 return user?.id===STAGE_OWNER_ID&&String(user.email||'').toLowerCase()==='officialavora7@gmail.com';
}
