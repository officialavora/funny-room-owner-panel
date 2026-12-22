const official=new Map([['https://supaxsiylqysvzutwjrw.supabase.co','staging'],['https://zspcgyhchaqpiyujyxqp.supabase.co','production']]);
const additionalBaseline=["public.conversations","public.conversation_members","public.direct_messages","private.direct_chat_state","private.direct_message_state","public.gift_transactions","public.contribution_events","public.ranking_reward_settlements","private.ranking_period_finalizations_v1","private.ranking_reversal_adjustments_v1","private.gift_transaction_reversal_markers_v1","private.activity_credit_reversal_v1","private.google_play_reversal_review_v1","private.lucky_gift_reversal_blockers_v1","private.lucky_gift_reversal_ledger_v1","private.lucky_gift_reversal_operations_v1","private.lucky_gift_reversal_previews_v1","private.lucky_gift_reversals_v1","private.merchant_usd_reversal_v2","private.owner_operation_reversals","private.usd_company_withdrawal_debit_reversal_v1","private.economy_audit_v1","private.owner_operations"];
export function verifyBusinessCatalogPreview(d,lane){
 if(!(d?.kind==='genuine_business_preservation_preflight_v1'&&d.state==='execution_held'&&d.execution_allowed===false&&d.operation_created===false&&d.reset_requested===false&&d.backup_created===false&&d.target_scope===null&&Array.isArray(d.selected_reset_categories)&&d.selected_reset_categories.length===0&&d.metadata_only===true&&d.preserved_data_attested===false&&d.historical_refund_counter_isolation_attested===false&&typeof d.legacy_generic_reset_hold_attested==='boolean'&&[lane,'unknown_or_mixed'].includes(d.entry_catalog_lane)&&/^[a-f0-9]{32}$/.test(d.metadata_catalog_fingerprint)))return null;
 if(!Array.isArray(d.metadata_manifest)||d.metadata_manifest.length>1000||!Array.isArray(d.baseline_catalog_missing)||!Array.isArray(d.remaining_gates)||d.remaining_gates.length<5||d.remaining_gates.length>20||!d.remaining_gates.every(s=>typeof s==='string'&&s.length>0&&s.length<240))return null;
 const rows=new Map();
 for(const r of d.metadata_manifest){if(!r||!/^\w+\.\w+$/.test(r.relation)||typeof r.area!=='string'||typeof r.present!=='boolean'||typeof r.baseline!=='boolean'||rows.has(r.relation))return null;rows.set(r.relation,r);}
 if(!additionalBaseline.every(name=>rows.get(name)?.baseline===true))return null;
 const requiredEntry=lane==='staging'?['private.stage_room_entry_events_v1']:['private.production_room_entry_events_v1','private.production_room_entry_visits_v1'];
 if(d.entry_catalog_lane===lane&&!requiredEntry.every(name=>rows.get(name)?.baseline===true&&rows.get(name)?.present===true))return null;
 const computed=[...rows.values()].filter(r=>r.baseline&&!r.present).map(r=>r.relation).sort();
 if(JSON.stringify(d.baseline_catalog_missing.slice().sort())!==JSON.stringify(computed))return null;
 return {missing:computed.length,laneKnown:d.entry_catalog_lane===lane,legacyHeld:d.legacy_generic_reset_hold_attested,gates:d.remaining_gates};
}
export function mountGenuineBusinessPreview(root,{client,actor,isCurrent}){
 if(!root||!actor||!isCurrent())return;
 const origin=client?.supabaseUrl,lane=official.get(origin);
 const doc=root.ownerDocument,make=(tag,s)=>{const e=doc.createElement(tag);e.textContent=s;return e;};
 const title=make('h3','Business Start Preview');
 const detail=make('p','Metadata only. No target selected, no counter selected, and no reset or backup execution. Banner/media content, identities, permissions, relationships and all accounting remain outside this check.');
 const go=make('button','Check preservation');go.type='button';go.disabled=!lane;
 const status=make('output',lane?'No target or counter selected.':'This Panel environment could not be verified.');status.setAttribute('aria-live','polite');
 const gates=doc.createElement('ul');root.replaceChildren(title,detail,go,status,gates);
 let busy=false;
 const current=()=>root.isConnected&&isCurrent()&&client?.supabaseUrl===origin;
 const session=async()=>{const {data,error}=await client.auth.getSession(),s=data?.session;if(error||s?.user?.id!==actor||typeof s.access_token!=='string'||!s.access_token)throw Error('Founder sign-in changed.');return s.access_token;};
 go.onclick=async()=>{
  if(!lane||busy||!current())return;
  busy=true;go.disabled=true;status.textContent='Checking catalog coverage…';gates.replaceChildren();
  try{
   const token=await session();if(!current())return;
   const {data:d,error}=await client.rpc('owner_genuine_business_preflight_v1').setHeader('Authorization','Bearer '+token);
   if(!current())return;const again=await session();if(!current())return;
   if(again!==token)throw Error('Founder session changed. Reload and check again.');
   const receipt=verifyBusinessCatalogPreview(d,lane);
   if(error||!receipt)throw Error('Expanded metadata receipt could not be verified.');
   status.textContent=receipt.missing||!receipt.laneKnown?'Required catalog coverage is incomplete. No reset was requested.':'Required database catalog entries were found. This does not verify their contents, backups, or isolation of old refunds from new counters.';
   for(const reason of receipt.gates)gates.append(make('li',reason));
   if(!receipt.legacyHeld)gates.append(make('li','Legacy generic reset protection is not verified. Do not use it.'));
  }catch(error){if(current())status.textContent=(error.message||'Preview is unavailable.')+' No reset was requested.';}
  finally{busy=false;if(current())go.disabled=false;}
 };
}
