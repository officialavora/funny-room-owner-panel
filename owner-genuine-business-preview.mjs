const official=new Map([['https://supaxsiylqysvzutwjrw.supabase.co','staging'],['https://zspcgyhchaqpiyujyxqp.supabase.co','production']]);
const additionalBaseline=["public.conversations","public.conversation_members","public.direct_messages","private.direct_chat_state","private.direct_message_state","public.gift_transactions","public.contribution_events","public.ranking_reward_settlements","private.ranking_period_finalizations_v1","private.ranking_reversal_adjustments_v1","private.gift_transaction_reversal_markers_v1","private.activity_credit_reversal_v1","private.google_play_reversal_review_v1","private.lucky_gift_reversal_blockers_v1","private.lucky_gift_reversal_ledger_v1","private.lucky_gift_reversal_operations_v1","private.lucky_gift_reversal_previews_v1","private.lucky_gift_reversals_v1","private.merchant_usd_reversal_v2","private.owner_operation_reversals","private.usd_company_withdrawal_debit_reversal_v1","private.economy_audit_v1","private.owner_operations"];
const catalogBaseline=Object.freeze({
 staging:{count:713,fingerprint:'a44dbba1c2343c607e7fbdaf232166d3'},
 production:{count:613,fingerprint:'b84e91bf15b516ce97170b106b7bb212'}
});
const protectedPolicy=[
 'every banner and its asset, media, placement, metadata, dates, redirection, visibility and history',
 'identity and IDs, profile and contact settings, roles, grants, permissions and appointments',
 'agency, family and room membership, rooms and owner rights, audio/MP3, entry and visuals',
 'relation dates and history, follows and friends, Moments and media',
 'all existing balances, accounting, salary, withdrawal, merchant, receipts and other financial history',
 'all existing content and settings, external content and backups',
 'all existing function definitions, policies, triggers, constraints, indexes, views, feature switches and controls',
 'all event, ranking, family, festival, recharge, gift, task, game, PK, voice and BABY reward configurations, schedules, grants, mappings, approvals and history'
];
const definitionKeys=['columns','constraints','functions','indexes','policies','relations','triggers','views'];
const validDefinitions=d=>d&&JSON.stringify(Object.keys(d).sort())===JSON.stringify(definitionKeys)&&definitionKeys.every(k=>Number.isSafeInteger(d[k]?.count)&&d[k].count>=0&&/^[a-f0-9]{32}$/.test(d[k]?.fingerprint));
export function verifyBusinessCatalogPreview(d,lane){
 const expected=catalogBaseline[lane];
 if(!expected||d?.catalog_baseline_version!=='20261223-all-existing-lane-relations-v2'||d.catalog_lane!==lane||d.catalog_baseline_count!==expected.count||d.catalog_baseline_fingerprint!==expected.fingerprint||d.legacy_v3_execution_hold_attested!==false||!validDefinitions(d.definition_fingerprints)||JSON.stringify(d.protected_policy)!==JSON.stringify(protectedPolicy))return null;
 if(!(d?.kind==='genuine_business_preservation_preflight_v1'&&d.state==='execution_held'&&d.execution_allowed===false&&d.operation_created===false&&d.reset_requested===false&&d.backup_created===false&&d.target_scope===null&&Array.isArray(d.selected_reset_categories)&&d.selected_reset_categories.length===0&&d.metadata_only===true&&d.preserved_data_attested===false&&d.historical_refund_counter_isolation_attested===false&&typeof d.legacy_generic_reset_hold_attested==='boolean'&&[lane,'unknown_or_mixed'].includes(d.entry_catalog_lane)&&/^[a-f0-9]{32}$/.test(d.metadata_catalog_fingerprint)))return null;
 if(!Array.isArray(d.metadata_manifest)||d.metadata_manifest.length>1000||!Array.isArray(d.baseline_catalog_missing)||!Array.isArray(d.remaining_gates)||d.remaining_gates.length<5||d.remaining_gates.length>20||!d.remaining_gates.every(s=>typeof s==='string'&&s.length>0&&s.length<240))return null;
 const rows=new Map();
 for(const r of d.metadata_manifest){if(!r||!/^\w+\.\w+$/.test(r.relation)||typeof r.area!=='string'||typeof r.present!=='boolean'||typeof r.baseline!=='boolean'||(r.relation_kind!==null&&!['r','p','v','m'].includes(r.relation_kind))||(r.baseline?!['r','p','v','m'].includes(r.required_kind)||r.present!==(r.relation_kind===r.required_kind):r.required_kind!==null||!r.present||r.relation_kind===null)||rows.has(r.relation))return null;rows.set(r.relation,r);}
 if([...rows.values()].filter(r=>r.baseline).length!==expected.count||[...rows.values()].filter(r=>r.relation_kind!==null).length!==d.definition_fingerprints.relations.count||!additionalBaseline.every(name=>rows.get(name)?.baseline===true))return null;
 const requiredEntry=lane==='staging'?['private.stage_room_entry_events_v1']:['private.production_room_entry_events_v1','private.production_room_entry_visits_v1'];
 if(!requiredEntry.every(name=>rows.get(name)?.baseline===true)||d.entry_catalog_lane===lane&&!requiredEntry.every(name=>rows.get(name)?.present===true))return null;
 const computed=[...rows.values()].filter(r=>r.baseline&&!r.present).map(r=>r.relation).sort();
 if(JSON.stringify(d.baseline_catalog_missing.slice().sort())!==JSON.stringify(computed))return null;
 return {missing:computed.length,required:expected.count,discovered:rows.size-expected.count,laneKnown:d.entry_catalog_lane===lane,legacyHeld:d.legacy_generic_reset_hold_attested,policies:d.protected_policy,gates:d.remaining_gates};
}

const resetScopeCategories=Object.freeze(["account_restriction","agency_membership","charm","charm_freeze","coins","cosmetics","diamonds","dp_restriction","emoji_restriction","family_membership","main","main_freeze","message_restriction","permission_overrides","relationships","reward_grants","roles","room_join_restriction","room_membership","room_rewards","seller_balance","seller_status","svip","typing_restriction","vip","vip_freeze","wallet_freeze","wealth","wealth_freeze"]);
const resetScopeStatusKeys=Object.freeze(['company_withdrawals','merchant_settlements','purchase_intents','salary_work_queue']);
const scopeKeys=Object.freeze(['actor_id','auth_users','auth_without_profile','backup_verified','candidate_nonprotected_profiles','categories','environment','execution_allowed','identity_closure','obligation_status_counts','operation_created','owner_count','owner_protected_currently','owner_public_id','profile_without_auth','profiles','profiles_without_public_id','project_ref','protected_profiles','reset_requested','restore_drill_verified','schema','scope','scope_selected','selected_categories','track_provenance'].sort());
const safeCount=n=>Number.isSafeInteger(n)&&n>=0;
export function verifyResetScopeInventory(d,lane,actor,origin){
 if(!d||JSON.stringify(Object.keys(d).sort())!==JSON.stringify(scopeKeys)||official.get(origin)!==lane||d.schema!==1||d.actor_id!==actor||d.environment!==lane||origin!=='https://'+d.project_ref+'.supabase.co'||d.scope!=='all_project_identities'||d.track_provenance!=='not_attested_by_project_identity')return null;
 if(d.scope_selected!==false||d.operation_created!==false||d.execution_allowed!==false||d.reset_requested!==false||d.backup_verified!==false||d.restore_drill_verified!==false||d.owner_public_id!==100000||!Array.isArray(d.selected_categories)||d.selected_categories.length||JSON.stringify(d.categories)!==JSON.stringify(resetScopeCategories))return null;
 const counts=['auth_users','auth_without_profile','candidate_nonprotected_profiles','owner_count','profile_without_auth','profiles','profiles_without_public_id','protected_profiles'];
 if(!counts.every(k=>safeCount(d[k]))||d.protected_profiles+d.candidate_nonprotected_profiles!==d.profiles||d.auth_without_profile>d.auth_users||d.profile_without_auth>d.profiles||d.profiles_without_public_id>d.profiles||d.owner_count>d.profiles||typeof d.owner_protected_currently!=='boolean'||typeof d.identity_closure!=='boolean')return null;
 if(d.identity_closure!==(d.auth_users===d.profiles&&!d.auth_without_profile&&!d.profile_without_auth&&!d.profiles_without_public_id&&d.owner_count===1&&d.owner_protected_currently))return null;
 const o=d.obligation_status_counts;if(!o||JSON.stringify(Object.keys(o).sort())!==JSON.stringify(resetScopeStatusKeys))return null;
 if(!Object.values(o).every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([k,v])=>/^[a-z_]{1,40}$/.test(k)&&safeCount(v))))return null;
 return d;
}
export function mountResetScopeInventory(root,{client,actor,isCurrent}){
 if(!root||!actor||!isCurrent())return;
 const origin=client?.supabaseUrl,lane=official.get(origin),doc=root.ownerDocument;
 const make=(tag,t)=>{const e=doc.createElement(tag);e.textContent=t;return e;};
 const title=make('h4','All-identity scope inventory (read only)'),
 detail=make('p','No identity, category, preserved data or reset is selected. APK and Play tracks may share one project; per-track identity origin is not verified. Staging and Production are separate.'),
 read=make('button','Read current scope counts'),status=make('output',lane?'No scope selected.':'Environment unverified.'),list=doc.createElement('div'),choiceStatus=make('p','No category decided.');
 read.type='button';read.disabled=!lane;status.setAttribute('aria-live','polite');root.replaceChildren(title,detail,read,status,list,choiceStatus);
 const current=()=>root.isConnected&&isCurrent()&&client?.supabaseUrl===origin;
 const session=async()=>{const {data,error}=await client.auth.getSession(),s=data?.session;if(error||s?.user?.id!==actor||typeof s.access_token!=='string'||!s.access_token)throw Error('Founder sign-in changed.');return s.access_token;};
 let busy=false;
 read.onclick=async()=>{
  if(!lane||busy||!current())return;
  busy=true;read.disabled=true;list.replaceChildren();choiceStatus.textContent='No category decided.';status.textContent='Reading aggregate counts…';
  try{
   const token=await session();if(!current())return;
   const {data,error}=await client.rpc('owner_read_reset_scope_inventory_v1').setHeader('Authorization','Bearer '+token);
   if(!current())return;const again=await session();if(!current())return;
   const d=verifyResetScopeInventory(data,lane,actor,origin);
   if(error||again!==token||!d)throw Error('Scope inventory could not be verified.');
   status.textContent='Execution held. '+d.auth_users+' Auth users, '+d.profiles+' profiles, '+d.protected_profiles+' protected, '+d.candidate_nonprotected_profiles+' nonprotected profile candidates. This is not a selected target set.';
   list.append(make('p',d.identity_closure?'Current Auth/profile reconciliation and protected Owner ID100000 verified.':'Identity/Owner reconciliation incomplete. No reset may proceed.'));
   list.append(make('p','Backup, isolated restore, financial writer and legal-retention checks remain unverified. Current obligation history (counts only):'));
   const obligations=doc.createElement('ul');for(const key of resetScopeStatusKeys){const rows=Object.entries(d.obligation_status_counts[key]);obligations.append(make('li',key.replaceAll('_',' ')+': '+(rows.length?rows.map(([k,v])=>k+' '+v).join(', '):'0')));}list.append(obligations);
   list.append(make('h4','Future review choices (local only)'),make('p','No Save, approval or reset action. Reload clears every choice. All data remains unchanged.'));
   const choices=new Map();for(const category of resetScopeCategories){const label=make('label',category.replaceAll('_',' ')),select=doc.createElement('select');select.setAttribute('aria-label',category);for(const [value,name] of [['undecided','Not decided'],['preserve','Preserve'],['reset_candidate','Reset candidate (review only)']]){const o=make('option',name);o.value=value;select.append(o);}select.value='undecided';choices.set(category,'undecided');select.onchange=()=>{if(!current())return;const value=select.value;if(!['undecided','preserve','reset_candidate'].includes(value))return;choices.set(category,value);const vals=[...choices.values()];choiceStatus.textContent=vals.filter(x=>x==='preserve').length+' preserve choices, '+vals.filter(x=>x==='reset_candidate').length+' reset candidates, '+vals.filter(x=>x==='undecided').length+' undecided. Local review only; nothing saved or requested.';};label.append(select);list.append(label,doc.createElement('br'));}
  }catch(e){if(current())status.textContent=(e.message||'Scope inventory unavailable.')+' No reset requested.';}
  finally{busy=false;if(current())read.disabled=false;}
 };
}

export function mountGenuineBusinessPreview(root,{client,actor,isCurrent}){
 if(!root||!actor||!isCurrent())return;
 const origin=client?.supabaseUrl,lane=official.get(origin);
 const doc=root.ownerDocument,make=(tag,s)=>{const e=doc.createElement(tag);e.textContent=s;return e;};
 const title=make('h3','Business Start Preview');
 const detail=make('p','Execution held. This checks catalog metadata only. All existing features, configurations, reward programs, banners, roles, identities, history, balances and media remain protected; no target or counter is selected, and no reset or backup is requested.');
 const go=make('button','Check preservation');go.type='button';go.disabled=!lane;
 const status=make('output',lane?'No target or counter selected.':'This Panel environment could not be verified.');status.setAttribute('aria-live','polite');
 const preserveTitle=make('h4','Must be preserved in any future reviewed reset');
 const preserve=doc.createElement('ul');
 const gateTitle=make('h4','Outstanding safety checks');
 const gates=doc.createElement('ul'),scopeRoot=doc.createElement('section');root.replaceChildren(title,detail,go,status,preserveTitle,preserve,gateTitle,gates,scopeRoot);
 let busy=false;
 const current=()=>root.isConnected&&isCurrent()&&client?.supabaseUrl===origin;
 const session=async()=>{const {data,error}=await client.auth.getSession(),s=data?.session;if(error||s?.user?.id!==actor||typeof s.access_token!=='string'||!s.access_token)throw Error('Founder sign-in changed.');return s.access_token;};
 go.onclick=async()=>{
  if(!lane||busy||!current())return;
  busy=true;go.disabled=true;status.textContent='Checking catalog coverage…';preserve.replaceChildren();gates.replaceChildren();
  try{
   const token=await session();if(!current())return;
   const {data:d,error}=await client.rpc('owner_genuine_business_preflight_v1').setHeader('Authorization','Bearer '+token);
   if(!current())return;const again=await session();if(!current())return;
   if(again!==token)throw Error('Founder session changed. Reload and check again.');
   const receipt=verifyBusinessCatalogPreview(d,lane);
   if(error||!receipt)throw Error('Expanded metadata receipt could not be verified.');
   status.textContent=receipt.missing||!receipt.laneKnown?'Execution held. Required catalog coverage is incomplete. No reset was requested.':('Execution held. '+receipt.required+' required catalog names verified; '+receipt.discovered+' additional metadata entries found. No contents, backups, restore or refund isolation verified.');
   for(const rule of receipt.policies)preserve.append(make('li',rule));
   for(const reason of receipt.gates)gates.append(make('li',reason));
   if(!receipt.legacyHeld)gates.append(make('li','Legacy generic reset protection is not verified. Do not use it.'));
  }catch(error){if(current())status.textContent=(error.message||'Preview is unavailable.')+' No reset was requested.';}
  finally{busy=false;if(current())go.disabled=false;}
 };
 mountResetScopeInventory(scopeRoot,{client,actor,isCurrent:current});
}
