// Existing Founder Settings adjunct, never a new referral system.
const states=new Set(['legacy','active','scheduled','expired','disabled']);
const allowedOrigins=new Set(["https://supaxsiylqysvzutwjrw.supabase.co","https://zspcgyhchaqpiyujyxqp.supabase.co"]);
const max=9223372036854775807n;
const uuid=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const uint=(x,zero=false)=>{if(typeof x!=="string"||!/^\d{1,19}$/.test(x)||String(BigInt(x))!==x||BigInt(x)>max||BigInt(x)<(zero?0n:1n))throw Error("Enter a valid permanent ID or revision.");return x;};
const code=x=>{if(typeof x!=="string"||! /^[A-F0-9]{10}$/.test(x))throw Error("Enter a 10-character hexadecimal invite code.");return x;};
const date=x=>{if(x===null||x==="")return null;if(typeof x!=="string"||!/^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(x)||!Number.isFinite(Date.parse(x)))throw Error("Enter a full date and time with timezone.");return new Date(x).toISOString();};
const days=x=>{if(!Number.isInteger(x)||x<0||x>3650)throw Error("Benefit duration must be 0–3650 whole days.");return x;};
export function parseReferralAlias(value,requested){
 const id=uint(requested);if(!value||value.public_id!==id||!uuid(value.profile_id)||value.activates_benefit!==false||!states.has(value.alias_state))throw Error("Referral policy result was not verified.");
 return Object.freeze({public_id:id,profile_id:value.profile_id,revision:uint(value.revision,true),alias_state:value.alias_state,code:code(value.code),expires_at:date(value.expires_at),benefit_days:value.benefit_days===null?null:days(value.benefit_days)});
}
export function buildAliasSave(s,input){
 if(!s||!uuid(s.profile_id)||!s.revision)throw Error("Load a verified member first.");
 const expiry=date(input.expires_at),d=days(input.benefit_days),c=code(input.code);
 if(expiry&&Date.parse(expiry)<=Date.now())throw Error("Choose a future expiry, or leave blank for no expiry.");
 // Existing SQL disallows newly chosen all-numeric alias; don't relax its server-side collision check.
 if(!/[A-F]/.test(c)&&c!==s.code)throw Error("New code must contain A–F.");
 if(s.alias_state==='disabled'&&c===s.code)throw Error('Enter a new unused code to re-enable invitations.');
 if(c===s.code&&expiry===s.expires_at&&d===s.benefit_days)throw Error("No change.");
 return {p_public_id:s.public_id,p_expected:s.revision,p_code:c,p_expires:expiry,p_benefit_days:d};
}
export function verifyAliasWrite(before,args,value){
 const v=parseReferralAlias(value,before.public_id);
 if(v.alias_state!=='active'||v.profile_id!==before.profile_id||BigInt(v.revision)!==BigInt(before.revision)+1n||v.code!==args.p_code||v.expires_at!==args.p_expires||v.benefit_days!==args.p_benefit_days)throw Error("Save result is not confirmed. Reload to check before trying again.");
 return v;
}
export function verifyAliasDisable(before,value){
 const v=parseReferralAlias(value,before.public_id);
 if(v.alias_state!=='disabled'||v.profile_id!==before.profile_id||v.code!==before.code||BigInt(v.revision)!==BigInt(before.revision)+1n||v.expires_at!==before.expires_at||v.benefit_days!==(before.benefit_days??0))throw Error("Disable result is not confirmed. Reload before trying again.");
 return v;
}
export async function attachReferralAliasPolicy({root,client,origin,actor,isCurrent,confirmDisable}){
 if(!root||!isCurrent()||!uuid(actor))return;
 const d=root.ownerDocument;root.replaceChildren();
 const add=(tag,text="",parent=root)=>{const e=d.createElement(tag);e.textContent=text;parent.append(e);return e;};
 add("h3","Invite code and benefit duration");
 if(!allowedOrigins.has(origin)){add("p","This control is unavailable for this environment.");return;}
 add("p","Edit or disable future invite-code use, expiry and benefit duration. Existing inviter relationships and grants are preserved. Manual permanent-ID linking remains separate. This control does not activate benefits or change amounts.");
 const form=add("div");form.className="card section";
 const field=(label,type="text")=>{const row=add("label",label,form),f=add("input","",row);f.type=type;return f;};
 const member=field("Permanent User ID"),load=add("button","Load member",form),c=field("10-character invite code"),expires=field("Expiry (ISO timezone, blank = no expiry)"),duration=field("Benefit duration days","number"),save=add("button","Save verified future policy",form),disable=add("button","Disable future invite code",form),state=add("p","",form),status=add("p","",form);
 duration.min="0";duration.max="3650";duration.step="1";status.setAttribute("role","status");
 let snapshot=null,locked=false,blocked=false,revision=0;
 const current=()=>isCurrent()&&root.isConnected;
 const fields=()=>{const disabled=locked||!snapshot||blocked;for(const e of [c,expires,duration,save])e.disabled=disabled;disable.disabled=disabled||snapshot?.alias_state==='disabled';member.disabled=locked;load.disabled=locked;save.textContent=snapshot?.alias_state==='disabled'?'Save NEW code to re-enable':'Save verified future policy';state.textContent=snapshot?'Invite code status: '+snapshot.alias_state:'Invite code status not verified';};
 const message=t=>{if(current())status.textContent=t;};
 const session=async()=>{const a=await client.auth.getSession();if(!current()||a.error||a.data?.session?.user?.id!==actor||!a.data.session.access_token)throw Error("Founder session changed.");return a.data.session.access_token;};
 const execute=async(token,name,args)=>{const before=await session();if(before!==token)throw Error("Founder session changed.");let q=client.rpc(name,args);if(typeof q.setHeader!=="function")throw Error("Authenticated request boundary unavailable.");const r=await q.setHeader("Authorization","Bearer "+token);if(await session()!==token||r.error)throw Error(r.error?.message||"Founder session changed.");return r.data;};
 member.addEventListener("input",()=>{if(locked)return;snapshot=null;blocked=false;revision++;fields();message("Load this member before editing.");});
 load.addEventListener("click",async()=>{if(locked||!current())return;let id;try{id=uint(member.value.trim());}catch(e){message(e.message);return;}const ticket=++revision;locked=true;snapshot=null;fields();try{const token=await session(),v=parseReferralAlias(await execute(token,"owner_read_referral_alias_by_public_id_v1",{p_public_id:id}),id);if(!current()||ticket!==revision)return;snapshot=v;blocked=false;c.value=v.code;expires.value=v.expires_at||"";duration.value=v.benefit_days===null?"":String(v.benefit_days);message("Verified current policy. Existing inviter links cannot be changed here.");}catch{message("Unable to verify referral policy. No change made.");}finally{locked=false;if(current())fields();}});
 save.addEventListener("click",async()=>{if(locked||blocked||!snapshot||!current())return;let args;const before=snapshot;try{if(duration.value==="")throw Error("Enter the benefit duration.");args=buildAliasSave(before,{code:c.value.trim().toUpperCase(),expires_at:expires.value.trim(),benefit_days:Number(duration.value)});}catch(e){message(e.message);return;}const ticket=++revision;locked=true;fields();try{const token=await session(),fresh=parseReferralAlias(await execute(token,"owner_read_referral_alias_by_public_id_v1",{p_public_id:before.public_id}),before.public_id);if(JSON.stringify(fresh)!==JSON.stringify(before))throw Error("Policy changed. Reload.");
   const saved=verifyAliasWrite(before,args,await execute(token,"owner_save_referral_alias_by_public_id_v1",args));
   const observed=verifyAliasWrite(before,args,await execute(token,"owner_read_referral_alias_by_public_id_v1",{p_public_id:before.public_id}));
   if(JSON.stringify(observed)!==JSON.stringify(saved)||!current()||ticket!==revision)throw Error("Policy could not be confirmed.");
   snapshot=observed;c.value=observed.code;expires.value=observed.expires_at||"";duration.value=String(observed.benefit_days);message("Saved and verified. No current reward or historical inviter changed.");
 }catch{blocked=true;message("Outcome unverified. Load member again before another change.");}finally{locked=false;if(current())fields();}});
 disable.addEventListener("click",async()=>{if(locked||blocked||!snapshot||snapshot.alias_state==='disabled'||!current())return;
 const confirm=confirmDisable??(typeof d.defaultView?.confirm==="function"?d.defaultView.confirm.bind(d.defaultView):null);
 if(!confirm||confirm("Disable this code for future invites now? Existing inviter links and benefit snapshots are unchanged. Manual permanent-ID linking remains possible.")!==true)return;
 const before=snapshot,args={p_public_id:before.public_id,p_expected:before.revision},ticket=++revision;locked=true;fields();
 try{const token=await session(),fresh=parseReferralAlias(await execute(token,"owner_read_referral_alias_by_public_id_v1",{p_public_id:before.public_id}),before.public_id);
   if(JSON.stringify(fresh)!==JSON.stringify(before))throw Error("Policy changed. Reload.");
   const saved=verifyAliasDisable(before,await execute(token,"owner_disable_referral_alias_by_public_id_v1",args));
   const observed=verifyAliasDisable(before,await execute(token,"owner_read_referral_alias_by_public_id_v1",{p_public_id:before.public_id}));
   if(JSON.stringify(observed)!==JSON.stringify(saved)||!current()||ticket!==revision)throw Error("Policy could not be confirmed.");
   snapshot=observed;c.value=observed.code;expires.value=observed.expires_at||"";duration.value=String(observed.benefit_days);message("Invite code disabled. New code required to re-enable; existing links and benefits unchanged.");
 }catch{blocked=true;message("Disable outcome unverified. Load member again before another change.");}finally{locked=false;if(current())fields();}
 });
 fields();
}
