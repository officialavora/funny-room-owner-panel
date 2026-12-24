import {landingText} from './landing-locale.mjs?v=20261224-role-catalogue-languages-v6';
import {rankingLabel,rankingPeriodLabel} from './ranking-labels.mjs?v=20261224-rank-publication-v2';
import {planLabels,planCPHeaders,nextRewardPeriod,upcomingReward,familyPlanLabels,pkPlanLabels,proposedReward,targetCoinLabel} from './approved-reward-plan-labels.mjs?v=20261224-star-prize-v8';
import {verifyAgencyPolicy,getCurrentAgencyPolicy,agencyCurrentCaption,agencyPolicyPresentation} from './agency-reward-current.mjs?v=20261224-agency-target-status-v1';
const ORIGIN='https://officialavora.github.io',PATH='/funny-room-owner-panel/download/';
const RPC='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_approved_reward_plans_v1',KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
const ids={cp:'policy-reward-cp',family:'policy-reward-family',weekly_star:'policy-reward-weekly-star',invite:'policy-reward-invite',game:'policy-reward-game',svip:'policy-reward-svip',agency:'policy-reward-agency',bd:'policy-reward-bd',pk:'policy-reward-pk'};
const categories=Object.keys(ids), exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const coin=x=>typeof x==='string'&&/^[1-9][0-9]{0,14}$/.test(x), big=x=>BigInt(x), common=['status','source','period'];
const safeBands=x=>Array.isArray(x)&&x.length===10&&x.every((n,i)=>coin(n)&&(!i||big(n)>big(x[i-1])));
const known=(v,k)=>v.status==='planned_not_active'&&v.source===k;
function verifyCategory(k,x){
 if(x===null)return true;if(!x||typeof x!=='object')return false;
 if(k==='cp')return exact(x,[...common,'rank_count','thresholds','fallback_mode','pair_split','existing_score_treatment'])&&known(x,'owner_draft')&&x.period==='weekly'&&x.rank_count===10&&x.fallback_mode==='lower_qualified'&&x.pair_split==='equal'&&x.existing_score_treatment==='split_existing_score'&&Array.isArray(x.thresholds)&&x.thresholds.length===10&&x.thresholds.every((r,i)=>exact(r,['rank','target_coins','reward_coins'])&&r.rank===i+1&&coin(r.target_coins)&&coin(r.reward_coins)&&big(r.reward_coins)%2n===0n&&(!i||big(r.target_coins)<big(x.thresholds[i-1].target_coins)&&big(r.reward_coins)<=big(x.thresholds[i-1].reward_coins)));
 if(k==='family'){const base=[...common,'rank_count','qualification_levels'];const core=known(x,'owner_draft')&&x.period==='weekly'&&x.rank_count===10&&safeBands(x.qualification_levels);if(exact(x,base))return core;return exact(x,[...base,'minimum_score','pool_bps','rank_shares','role_bps'])&&core&&x.minimum_score===x.qualification_levels[0]&&Number.isInteger(x.pool_bps)&&x.pool_bps>0&&x.pool_bps<=10000&&Array.isArray(x.rank_shares)&&x.rank_shares.length===10&&x.rank_shares.every(y=>Number.isInteger(y)&&y>0)&&x.rank_shares.reduce((a,b)=>a+b,0)===10000&&Array.isArray(x.role_bps)&&x.role_bps.length===4&&x.role_bps.every(y=>Number.isInteger(y)&&y>0)&&x.role_bps.reduce((a,b)=>a+b,0)===10000;}
 if(k==='weekly_star'){const base=[...common,'rank_count','qualification_levels','grouping','score_side'];const core=x.period==='weekly'&&x.rank_count===10&&safeBands(x.qualification_levels)&&x.grouping==='separate_by_gift'&&x.score_side==='receiving';if(exact(x,base))return core&&known(x,'owner_draft');return exact(x,[...base,'reward_basis_points','prizes'])&&core&&x.source==='new_conservative_proposal'&&x.status==='proposed_not_active'&&Number.isInteger(x.reward_basis_points)&&x.reward_basis_points>0&&x.reward_basis_points<=10000&&Array.isArray(x.prizes)&&x.prizes.length===10&&x.prizes.every((r,i)=>exact(r,['rank','target_coins','reward_coins'])&&r.rank===i+1&&r.target_coins===x.qualification_levels[9-i]&&coin(r.reward_coins)&&big(r.reward_coins)<=1000000000n&&big(r.reward_coins)===big(r.target_coins)*BigInt(x.reward_basis_points)/10000n);}
 if(k==='invite'){const legacy=exact(x,[...common,'reward_coins','same_task_center_reward'])&&known(x,'approved_specification')&&x.period==='once_per_verified_invite'&&coin(x.reward_coins)&&x.same_task_center_reward===true;if(legacy)return true;return exact(x,[...common,'metric','same_task_center_reward','basis_points','earning_window','payable'])&&x.status==='proposed_not_active'&&x.source==='user_reference_pending_qualification'&&x.period==='daily'&&x.metric==='verified_non_wagering_invited_friend_score'&&x.same_task_center_reward===true&&x.payable===false&&Number.isInteger(x.basis_points)&&x.basis_points>=1&&x.basis_points<=10000&&['15_days','30_days','lifetime'].includes(x.earning_window);}
 if(k==='game')return exact(x,[...common,'metric','target_coins','reward_coins'])&&known(x,'approved_specification')&&x.period==='weekly'&&x.metric==='qualifying_total_wins'&&coin(x.target_coins)&&coin(x.reward_coins);
 if(k==='bd'||k==='pk'){const isBd=k==='bd',elig=isBd?['verified_event_time_team_assignment','exclude_refunds_reversals','separate_from_commission']:['only_server_verified_global_random','exclude_self_room','exclude_friend_room','exclude_couple_room','exclude_manual','exclude_ties'];return exact(x,['category','revision','threshold_revision','period','winner_limit','metric','selection','eligibility','source','status','activation_available','payable','bands'])&&x.category===k&&/^[1-9][0-9]{0,18}$/.test(x.revision)&&x.period==='weekly'&&x.winner_limit===10&&x.metric===(isBd?'eligible_team_gift_coins':'verified_global_random_wins')&&x.selection===(isBd?'rank_threshold':'highest_completed_only')&&(isBd?/^[1-9][0-9]{0,18}$/.test(x.threshold_revision):x.threshold_revision===null)&&x.source==='new_conservative_proposal'&&x.status==='proposed_not_active'&&x.activation_available===false&&x.payable===false&&exact(x.eligibility,elig)&&elig.every(y=>x.eligibility[y]===true)&&Array.isArray(x.bands)&&x.bands.length===10&&x.bands.every((r,i)=>exact(r,['tier','target','reward_coins'])&&r.tier===i+1&&coin(r.target)&&coin(r.reward_coins)&&big(r.reward_coins)<=1000000000n&&(!i||(isBd?big(r.target)<big(x.bands[i-1].target)&&big(r.reward_coins)<=big(x.bands[i-1].reward_coins):big(r.target)>big(x.bands[i-1].target)&&big(r.reward_coins)>=big(x.bands[i-1].reward_coins))));}
 if(k==='agency')return exact(x,[...common,'rank_count','minimum_score','rewards'])&&known(x,'owner_draft')&&x.period==='weekly'&&x.rank_count===10&&coin(x.minimum_score)&&Array.isArray(x.rewards)&&x.rewards.length===10&&x.rewards.every((r,i)=>exact(r,['rank','coins'])&&r.rank===i+1&&coin(r.coins)&&(!i||big(r.coins)<big(x.rewards[i-1].coins)));
 if(k==='svip')return exact(x,[...common,'tiers'])&&(x.source==='approved_specification'&&['planned_not_active','active'].includes(x.status))&&x.period==='daily_30_days'&&Array.isArray(x.tiers)&&x.tiers.length===10&&x.tiers.every((r,i)=>exact(r,['tier','daily_coins','days','total_coins'])&&r.tier===i+1&&r.days===30&&coin(r.daily_coins)&&coin(r.total_coins)&&big(r.total_coins)===big(r.daily_coins)*30n);
 return false;
}
export function parseApprovedPlans(v,now=Date.now()){
 if(!exact(v,['schema','environment','checked_at','visibility_revision','plans'])||v.schema!=='funnyroom.approved-reward-plans.public.v1'||v.environment!=='production'||typeof v.visibility_revision!=='string'||!(/^[1-9][0-9]{0,18}$/).test(v.visibility_revision)||!(exact(v.plans,categories)||exact(v.plans,categories.filter(k=>k!=='bd'&&k!=='pk'))||exact(v.plans,categories.filter(k=>!['agency','bd','pk'].includes(k)))))return null;
 const at=Date.parse(v.checked_at);if(!Number.isFinite(at)||at>now+3000||now-at>60000||!categories.every(k=>verifyCategory(k,v.plans[k]??null)))return null;
 // The owner revoked the previous per-registration flat amount; never render it from a stale server receipt.
 if(v.plans.invite?.period==='once_per_verified_invite')return {...v,plans:{...v.plans,invite:null}};
 return v;
}
export async function readApprovedPlans(doc,win,fetcher=win.fetch?.bind(win),now=Date.now){
 try{if(typeof fetcher!=='function')return null;const u=new URL(win.location.href);if(u.origin!==ORIGIN||![PATH,PATH+'index.html'].includes(u.pathname)||u.username||u.password)return null;
 const r=await fetcher(RPC,{method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'application/json',apikey:KEY},signal:win.AbortSignal?.timeout?.(8000)});
 if(!r.ok||r.redirected||(r.url&&r.url!==RPC)||!/^application\/json(?:\s*;|$)/i.test(r.headers?.get('content-type')??''))return null;
 const body=await r.text();if(body.length>50000)return null;return parseApprovedPlans(JSON.parse(body),now());
 }catch{return null;}
}
const fmt=v=>BigInt(v).toLocaleString('en-US'),m=v=>{const b=BigInt(v);return b%1000000n===0n?String(b/1000000n)+'M':fmt(v);};
export const formatPlanMillions=m;
export const approvedPlanStatus=l=>upcomingReward(l);
function shown(doc,id){const x=doc.getElementById(id);return !!(x&&!doc.documentElement.hasAttribute('data-site-checking')&&!x.hasAttribute('data-site-withheld'));}
const compactAgencyCoin=v=>{const n=BigInt(v),unit=n>=1000000n?1000000n:n>=1000n?1000n:1n,suffix=unit===1000000n?'M':unit===1000n?'K':'',places=unit===1000000n?6:unit===1000n?3:0,rem=places?String(n%unit).padStart(places,'0').replace(/0+$/,''):'';return String(n/unit)+(rem?'.'+rem:'')+suffix;};
export function agencyCombinedPresentation(plan,current,locale='en',now=Date.now()){
 if(!plan||!verifyCategory('agency',plan))return null;
 const live=verifyAgencyPolicy(current,now),active=live?.state==='active'?live:null;
 if(active&&(active.minimum_score!==plan.minimum_score||active.rewards.length>plan.rewards.length||!active.rewards.every((r,i)=>r.rank===plan.rewards[i].rank&&r.coins===plan.rewards[i].coins)))return {mode:'current_only'};
 const activeCount=active?.rewards.length||0,rankLabel=planCPHeaders(locale)[0],weekly=rankingPeriodLabel(locale,'weekly');
 const band=(a,b)=>a===b?String(a):String(a)+'–'+String(b);
 const status=activeCount?rankLabel+' '+band(1,activeCount)+': '+agencyCurrentCaption(locale)+(activeCount<plan.rank_count?' · '+rankLabel+' '+band(activeCount+1,plan.rank_count)+': '+upcomingReward(locale):''):upcomingReward(locale)+' · Top '+plan.rank_count;
 return {mode:active?'combined':'planned_only',title:weekly+' · '+status,rows:plan.rewards.map(r=>[String(r.rank),'≥'+compactAgencyCoin(plan.minimum_score),compactAgencyCoin(r.coins)]),lines:active?[agencyPolicyPresentation(active,locale,now).lines[0],agencyPolicyPresentation(active,locale,now).lines[2]]:[]};
}
export function renderApprovedPlans(doc,snapshot,now=Date.now(),currentAgency=getCurrentAgencyPolicy()){
 const v=parseApprovedPlans(snapshot,now),l=doc.documentElement.lang||'en',[planned,inviteLabel,gameLabel,perGift,cpNote]=planLabels(l),t=k=>landingText(k,l)||landingText(k,'en'),E=(tag,s='')=>Object.assign(doc.createElement(tag),{textContent:s});
 const weekly=rankingPeriodLabel(l,'weekly');
 function table(headers,rows){const wrap=E('div'),tbl=E('table'),thead=E('thead'),tr=E('tr'),tbody=E('tbody');wrap.className='policy-table-scroll';tbl.className='policy-catalogue policy-reward-detail';for(const h of headers){const cell=E('th',h);cell.scope='col';tr.append(cell);}thead.append(tr);tbl.append(thead);for(const r of rows){const row=E('tr');r.forEach((n,i)=>{const cell=E(i?'td':'th',n);if(!i)cell.scope='row';row.append(cell);});tbody.append(row);}tbl.append(tbody);wrap.append(tbl);return wrap;}
 function textBlock(s){const p=E('p',s);p.className='policy-copy';return p;}
 for(const k of categories.filter(k=>k!=='svip')){
  const host=doc.getElementById('approved-plan-'+k);if(!host)continue;host.replaceChildren();const x=v?.plans[k];const visible=!!(x&&shown(doc,ids[k]));const prior=doc.getElementById('current-policy-'+k);const agency=k==='agency'&&visible?agencyCombinedPresentation(x,currentAgency,l,now):null;if(prior)prior.hidden=visible&&(k!=='agency'||agency?.mode==='combined');if(!visible||agency?.mode==='current_only')continue;
  const head=E('h5',k==='agency'?agency.title:k==='pk'?weekly+' · Top '+x.winner_limit+' · '+proposedReward(l):(x.period==='weekly'?weekly:'')+(x.rank_count?' · Top '+x.rank_count:'')||upcomingReward(l));head.hidden=k!=='agency'&&k!=='pk';host.append(head);
  if(k==='cp'){host.append(table(planCPHeaders(l),x.thresholds.map(r=>[String(r.rank),fmt(r.target_coins),fmt(r.reward_coins),fmt((big(r.reward_coins)/2n).toString())])),textBlock(cpNote));}
  else if(k==='family'&&x.rank_shares){const w=familyPlanLabels(l),pct=b=>String(b/100)+'%',pool=100000000n;host.append(table([planCPHeaders(l)[0]+' (≥'+m(x.minimum_score)+')',w[2]+' · '+pct(x.pool_bps),t('catalogue.room.reward')+' ('+w[4]+': 100M)'],x.rank_shares.map((b,i)=>[String(i+1),pct(b),m(String(pool*BigInt(b)/10000n))])),textBlock(w[3]+' × '+pct(x.pool_bps)+' · '+m(x.qualification_levels[0])+'–'+m(x.qualification_levels.at(-1))),textBlock(w[5]+' '+pct(x.role_bps[0])+' · '+x.role_bps.slice(1).map((b,i)=>w[6]+' '+(i+1)+': '+pct(b)).join(' / ')));}
 else if(k==='weekly_star'&&x.prizes){host.append(table([planCPHeaders(l)[0],targetCoinLabel(l),t('catalogue.room.reward')+' ('+String(x.reward_basis_points/100)+'%)'],x.prizes.map(r=>[String(r.rank),m(r.target_coins),m(r.reward_coins)])),textBlock(rankingLabel(l,'charm')+' · '+perGift));}
 else if(k==='family'||k==='weekly_star'){if(k==='weekly_star')host.append(textBlock(rankingLabel(l,'charm')+' · '+perGift));host.append(table([t('catalogue.room.target')],x.qualification_levels.map(n=>[fmt(n)])));}
  else if(k==='invite'){host.append(textBlock(rankingPeriodLabel(l,'daily')+' · '+(x.earning_window==='lifetime'?'Lifetime':x.earning_window==='15_days'?'15 days':'30 days')+' · Banner = Task Center'),table([t('catalogue.room.reward')],[[String(x.basis_points/100)+'%']]));}
  else if(k==='bd'){const rate=x.bands.every(r=>big(r.reward_coins)*1000n===big(r.target));host.append(table([planCPHeaders(l)[0],targetCoinLabel(l),t('catalogue.room.reward')+(rate?' (0.1%)':'')],x.bands.map(r=>[String(r.tier),m(r.target),m(r.reward_coins)])));}
  else if(k==='pk'){const w=pkPlanLabels(l);host.append(table([w[0],t('catalogue.room.reward')],x.bands.map(r=>[r.target,m(r.reward_coins)])),textBlock(w[1]));}
  else if(k==='agency'){host.append(table([planCPHeaders(l)[0],targetCoinLabel(l),t('catalogue.room.reward')],agency.rows));for(const line of agency.lines)host.append(textBlock(line));}
  else if(k==='game')host.append(table([gameLabel,t('catalogue.room.reward')],[[fmt(x.target_coins),fmt(x.reward_coins)+(big(x.reward_coins)*100n===big(x.target_coins)?' (1%)':'')]]));
  if(k!=='agency'&&k!=='pk'){const note=E('small',x.status==='proposed_not_active'?proposedReward(l):upcomingReward(l));note.className='policy-copy';host.append(note);}
 }
}
export function mountApprovedPlans(doc,win,{read=readApprovedPlans,now=Date.now}={}){
 let snapshot=null,serial=0,timer=null,expiry=null;
 const relevant=()=>doc.visibilityState!=='hidden'&&(win.location.hash==='#policy-all'||categories.filter(k=>k!=='svip').some(k=>win.location.hash==='#'+ids[k]));
 const render=()=>renderApprovedPlans(doc,snapshot,now());
 function clear(){if(timer!==null)win.clearTimeout(timer);if(expiry!==null)win.clearTimeout(expiry);timer=expiry=null;}
 async function refresh(){clear();const n=++serial;if(!relevant()){snapshot=null;render();return;}const r=await read(doc,win,undefined,now);if(n!==serial||!relevant())return;snapshot=parseApprovedPlans(r,now());render();if(snapshot)expiry=win.setTimeout(()=>{snapshot=null;render();},Math.max(0,Date.parse(snapshot.checked_at)+60005-now()));timer=win.setTimeout(refresh,30000);}
 if(win.MutationObserver){const mo=new win.MutationObserver(render);mo.observe(doc.documentElement,{attributes:true,attributeFilter:['lang','data-site-checking']});for(const id of Object.values(ids)){const el=doc.getElementById(id);if(el)mo.observe(el,{attributes:true,attributeFilter:['data-site-withheld']});}}
 doc.getElementById('policy-language')?.addEventListener('change',render);win.addEventListener('funnyroom-agency-current-policy',render);win.addEventListener('hashchange',refresh);doc.addEventListener('visibilitychange',refresh);win.addEventListener('pagehide',()=>{serial++;clear();snapshot=null;render();});void refresh();return true;
}
if(typeof document!=='undefined')mountApprovedPlans(document,window);
