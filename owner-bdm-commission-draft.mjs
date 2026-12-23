const origins={staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
const validInt=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export function validateBdmDraft(r,actor){
 const d=r?.draft;
 if(r?.actor_id!==actor||r.state!=='draft_only'||r.role!=='bd_leader'||r.timezone!=='Asia/Riyadh'||r.release_enabled!==false||!d||!validInt(d.revision,1,Number.MAX_SAFE_INTEGER)||typeof d.proposed_enabled!=='boolean'||!validInt(d.rate_bps,0,2000)||!validInt(d.minimum_minor,0,900000000000000)||typeof d.first_month_waiver!=='boolean'||d.rounding!=='floor_cent'||d.cadence!=='monthly')throw Error('BDM policy draft receipt unavailable or invalid.');
 return r;
}
export function bdmDraftPayload(v,revision){
 const rate=Number(v.rate),minimum=Number(v.minimum),reason=String(v.reason??'').trim();
 if(!validInt(revision,1,Number.MAX_SAFE_INTEGER)||!['true','false'].includes(v.enabled)||!/^\d+(?:\.\d{1,2})?$/.test(String(v.rate))||!/^\d+(?:\.\d{1,2})?$/.test(String(v.minimum))||!validInt(Math.round(rate*100),0,2000)||!validInt(Math.round(minimum*100),0,900000000000000)||!['true','false'].includes(v.waiver)||reason.length<5||reason.length>300)throw Error('Enter a valid BDM rate, minimum, waiver and audit reason.');
 return {p_expected_revision:revision,p_enabled:v.enabled==='true',p_rate_bps:Math.round(rate*100),p_minimum_minor:Math.round(minimum*100),p_first_month_waiver:v.waiver==='true',p_reason:reason};
}
export function verifyBdmDraftSave(after,before,p,actor){
 const r=validateBdmDraft(after,actor),d=r.draft;if(d.revision!==before.draft.revision+1||d.proposed_enabled!==p.p_enabled||d.rate_bps!==p.p_rate_bps||d.minimum_minor!==p.p_minimum_minor||d.first_month_waiver!==p.p_first_month_waiver)throw Error('BDM saved receipt mismatch. Reload to inspect.');return r;
}
export async function mountBdmCommissionDraft(host,{client,actor,environment,isCurrent}){
 const origin=origins[environment];if(!origin||!actor||client?.supabaseUrl?.replace(/\/$/,'')!==origin)throw Error('Founder environment unavailable.');
 const safe=()=>host.isConnected&&isCurrent()&&client.supabaseUrl?.replace(/\/$/,'')===origin;
 const sessionValid=s=>{try{if(s?.user?.id!==actor)return false;const c=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return c.iss===origin+'/auth/v1'&&c.sub===actor&&c.role==='authenticated'&&c.is_anonymous!==true;}catch{return false;}};
 async function rpc(name,args={}){
  if(!safe()||!['owner_load_bdm_commission_authority_draft_v1','owner_save_bdm_commission_authority_draft_v1'].includes(name))throw Error('BDM authority page changed.');
  const before=await client.auth.getSession(),s=before.data?.session;if(before.error||!sessionValid(s)||!safe())throw Error('Founder account changed.');
  let timer;try{const result=await Promise.race([client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Request outcome unverified; reload before retrying.')),12000);})]);const after=await client.auth.getSession();if(after.error||!sessionValid(after.data?.session)||!safe())throw Error('Account changed; reload before retrying.');if(result.error)throw result.error;return result.data;}finally{clearTimeout(timer);}
 }
 host.innerHTML='<h4>BDM commission · prospective policy</h4><p>Host gross plus proven earned Agency commission from assigned teams only. Saudi calendar month; previous receipts are not changed. This edits the future proposal and never releases USD.</p><form hidden><label>Proposed BDM ON/OFF<select name="enabled"><option value="true">ON</option><option value="false">OFF</option></select></label><label>Commission rate (%)<input name="rate" type="number" min="0" max="20" step="0.01" required></label><label>Minimum combined team base (USD)<input name="minimum" type="number" min="0" max="9000000000000" step="0.01" required></label><label>First approved Saudi month minimum waiver<select name="waiver"><option value="true">ON</option><option value="false">OFF</option></select></label><label>Audit reason<textarea name="reason" minlength="5" maxlength="300" required></textarea></label><button type="submit">Save BDM future proposal</button></form><button type="button" id="bdmCommissionReload">Reload BDM proposal</button><p role="status" id="bdmCommissionStatus"></p>';
 const form=host.querySelector('form'),status=host.querySelector('#bdmCommissionStatus'),reload=host.querySelector('#bdmCommissionReload');let busy=false,current=null;
 const lock=v=>{busy=v;if(!safe())return;reload.disabled=v;for(const x of form.elements)x.disabled=v;};
 const show=r=>{current=r;const d=r.draft;for(const [k,v] of Object.entries({enabled:String(d.proposed_enabled),rate:d.rate_bps/100,minimum:d.minimum_minor/100,waiver:String(d.first_month_waiver),reason:''}))form.elements.namedItem(k).value=String(v);form.hidden=false;status.textContent='Future BDM proposal loaded. Release remains held until qualified.';};
 async function load(){if(busy||!safe())return;current=null;form.hidden=true;lock(true);try{const r=await rpc('owner_load_bdm_commission_authority_draft_v1');if(safe())show(validateBdmDraft(r,actor));}catch(e){if(safe())status.textContent='BDM proposal not available on this server. '+String(e.message||e);}finally{lock(false);}}
 reload.onclick=load;form.onsubmit=async event=>{event.preventDefault();if(busy||!safe()||!current)return;let p;try{p=bdmDraftPayload(Object.fromEntries(new FormData(form)),current.draft.revision);}catch(e){status.textContent=e.message;return;}const prior=current;lock(true);try{const r=await rpc('owner_save_bdm_commission_authority_draft_v1',p);if(safe()){show(verifyBdmDraftSave(r,prior,p,actor));status.textContent='BDM proposal saved and audited. No USD payment issued.';}}catch(e){if(safe()){form.hidden=true;current=null;status.textContent='Reload current proposal before trying again. '+String(e.message||e);}}finally{lock(false);}};
 await load();
}
