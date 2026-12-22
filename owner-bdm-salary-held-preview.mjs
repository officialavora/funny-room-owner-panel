// Local candidate: append this read-only child to Founder BDM assigned-team section.
const REASONS={
 saudi_month_open:'Saudi calendar month is still open.',
 original_first_bdm_approval_unproven:'No verified original first BDM approval.',
 prospective_bdm_program_evidence_missing:'No approved prospective BDM program evidence.',
 outside_prospective_window:'This month is outside the approved forward period.',
 canonical_program_or_cutover_unproven:'The exact canonical program or cutover is not verified.',
 no_explicit_team_in_period:'No whole team was expressly assigned to this BDM for the period.',
 original_agency_earned_proof_missing:'One or more teams lack verified original earned Agency amounts.',
 existing_currency_or_release_overlap:'Existing currency or salary receipt overlaps this period.',
 closed_nonposting_receipt_missing:'No complete nonposting calculation receipt for this month.',
 nonposting_receipt_scope_drift:'The receipt does not match the current approved source program.',
 bdm_payable_rounding_unapproved:'Rounding for payable BDM amounts is not approved.',
 bdm_canonical_release_authority_unproven:'BDM is not authorized in the shared payroll writer.',
 bdm_independent_activation_not_enabled:'BDM activation is OFF.'
};
const micros=x=>{
 if(typeof x!=='string'||!/^(0|[1-9][0-9]{0,17})$/.test(x))return null;
 const i=BigInt(x),frac=(i%1000000n).toString().padStart(6,'0').replace(/0+$/,'');
 return '$'+(i/1000000n).toLocaleString('en-US')+(frac?'.'+frac:'');
};
export function mountBdmSalaryHeldPreview(node,{rpc,environment,isFounder}){
 if(!node||typeof rpc!=='function'||!['staging','production'].includes(environment)||isFounder!==true)throw Error('Founder role editor required');
 const d=node.ownerDocument;const e=(tag,text='')=>{const x=d.createElement(tag);x.textContent=text;return x;};
 let request=0,closed=false;
 const title=e('h4','BDM salary review'),intro=e('p','Draft review only. This does not calculate, approve or issue a payment.');
 const control=(label,type)=>{const l=e('label',label),input=e('input');input.type=type;l.append(input);node.append(l);return input;};
 node.append(title,intro);const id=control('BDM public ID','text');id.inputMode='numeric';id.maxLength=19;
 const month=control('Saudi calendar month','month'),check=e('button','Check review status'),status=e('p'),held=e('ul'),receipt=e('p');
 check.type='button';status.setAttribute('role','status');held.setAttribute('aria-label','Reasons this is held');
 node.append(check,status,held,receipt);
 const stamp=()=>id.value.trim()+'\0'+month.value;
 function clear(){request++;check.disabled=false;status.textContent='';held.replaceChildren();receipt.textContent='';}
 id.oninput=clear;month.oninput=clear;
 check.onclick=async()=>{
  const actor=id.value.trim(),period=month.value;
  if(!/^[1-9][0-9]{0,18}$/.test(actor)||BigInt(actor)>9223372036854775807n||!/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(period)){
   status.textContent='Enter the exact BDM public ID and Saudi calendar month.';return;
  }
  const serial=++request,original=stamp();check.disabled=true;status.textContent='Checking approval and source evidence…';
  held.replaceChildren();receipt.textContent='';
  try{
   const r=await rpc('owner_bdm_salary_review_status_v1',{p_environment:environment,p_bdm_public_id:actor,p_period_date:period+'-01'});
   if(closed||serial!==request||stamp()!==original)return;
   if(r?.error)throw Error('Review could not be checked');
   const s=(r&&Object.hasOwn(r,'data'))?r.data:r;
   if(s?.environment!==environment||s.bdm_public_id!==actor||s.period_date!==period+'-01'||s.role!=='bd_leader'||s.mode!=='draft_preview_only'
   ||s.paid!==false||s.payable!==false||s.release_enabled!==false||!Array.isArray(s.holds)||s.holds.length>20
   ||s.holds.some(code=>typeof code!=='string'||!/^[a-z0-9_]{1,90}$/.test(code))||new Set(s.holds).size!==s.holds.length
   ||!Number.isSafeInteger(s.teams_in_scope)||!Number.isSafeInteger(s.teams_with_earned_attestation)||s.teams_in_scope<0
   ||s.teams_with_earned_attestation<0||s.teams_with_earned_attestation>s.teams_in_scope)throw Error('Protected draft status could not be verified.');
   let receiptText='';
   if(s.receipt!==null){
    const b=s.receipt,h=micros(b?.host_gross_micros),a=micros(b?.agency_earned_micros),t=micros(b?.base_micros);
    if(b?.paid!==false||b?.payable!==false||typeof b?.first_month_waiver!=='boolean'||!h||!a||!t
      ||BigInt(b.host_gross_micros)+BigInt(b.agency_earned_micros)!==BigInt(b.base_micros))
       throw Error('Nonposting receipt could not be verified.');
    receiptText='Nonpayable receipt only: original Host '+h+' + original earned Agency '+a+' = '+t+'.'
      +(b.first_month_waiver?' First Saudi month minimum waived.':'');
   }
   status.textContent='BDM payout OFF. '+s.teams_with_earned_attestation+' of '+s.teams_in_scope+' whole teams have reviewed Agency evidence.';
   for(const code of s.holds)held.append(e('li',Object.hasOwn(REASONS,code)?REASONS[code]:'Additional source review is required.'));
   receipt.textContent=receiptText;
  }catch{if(!closed&&serial===request){status.textContent='BDM draft review unavailable or not verified. Nothing was paid.';held.replaceChildren();receipt.textContent='';}}
  finally{if(!closed&&serial===request)check.disabled=false;}
 };
 return ()=>{closed=true;request++;node.replaceChildren();};
}
