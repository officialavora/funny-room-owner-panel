const date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?Date.parse(v):NaN;
const stub=Date.parse('2026-12-31T21:00:00Z'),week=Date.parse('2027-01-03T21:00:00Z');
const rev=v=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<9223372036854775805n;
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
const exact=(r,k)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===k.length&&k.every(x=>Object.hasOwn(r,x));
const keys=['schema','environment','state','latest_revision','stub_from','stub_end','weekly_from','reserved','qualified','admitted','posted'];
export function verifyFamilyChain(r,lane){
 const reserved=r?.reserved===true;
 if(!exact(r,reserved?[...keys,'stub_revision','weekly_revision']:keys)||r.schema!==1||!['staging','production'].includes(lane)||r.environment!==lane||!rev(r.latest_revision)||date(r.stub_from)!==stub||date(r.stub_end)!==week||date(r.weekly_from)!==week||typeof r.reserved!=='boolean'||typeof r.qualified!=='boolean'||typeof r.admitted!=='boolean'||r.posted!==false||r.qualified!==r.admitted||r.admitted&&lane==='staging')throw Error('Exact Family chain unavailable');
 if(reserved){if(!['held_reserved_chain','admitted_chain'].includes(r.state)||r.admitted!==(r.state==='admitted_chain')||!rev(r.stub_revision)||!rev(r.weekly_revision)||BigInt(r.weekly_revision)!==BigInt(r.stub_revision)+1n||BigInt(r.latest_revision)<BigInt(r.weekly_revision))throw Error('Family chain revision unavailable');}
 else if(r.state!=='not_reserved'||r.qualified||r.admitted)throw Error('Unexpected Family chain state');
 return r;
}
const bands=Array.from({length:10},(_,i)=>String((i+1)*100000000)),shares=[3000,2000,1500,1000,700,500,400,300,300,300],roles=['leader','contributor_1','contributor_2','contributor_3'],split=[3000,3500,2100,1400];
export function verifyFamilyHeldTerms(t,r,lane){
 if(!t||t.schema!==1||t.environment!==lane||t.state!=='held_future_terms'||date(t.stub_from)!==stub||date(t.stub_end)!==week||date(t.weekly_from)!==week||t.legacy_minimum_score!=='10000000'||t.minimum_score!=='100000000'||t.threshold_draft_revision!=='1'||JSON.stringify(t.threshold_bands)!==JSON.stringify(bands)||t.qualification_mode!=='min_first_band_then_rank_shared_pool'||t.threshold_bands_are_rank_awards!==false||t.pool_bps!==1000||!Array.isArray(t.rank_shares)||t.rank_shares.length!==10||!t.rank_shares.every((x,i)=>exact(x,['rank','bps'])&&x.rank===i+1&&x.bps===shares[i])||!Array.isArray(t.role_split)||t.role_split.length!==4||!t.role_split.every((x,i)=>exact(x,['role','bps'])&&x.role===roles[i]&&x.bps===split[i])||t.stub_schedule_saved!==r.reserved||t.weekly_schedule_saved!==r.reserved||t.qualified!==r.qualified||t.admitted!==r.admitted||t.published!==false||t.posted!==false)throw Error('Exact held Family financial terms unavailable');
 return t;
}
export function verifyFamilyCurrentPolicy(v,chain,lane,now=Date.now()){
 const p=v?.programs?.family_monthly,observed=date(v?.observed_at);
 if(v?.schema!==1||v.environment!==lane||!Number.isFinite(observed)||Math.abs(now-observed)>60000||!p||p.state!=='active'||p.winner_limit!==10||!Array.isArray(p.tiers)||p.tiers.length!==1||p.tiers[0].bps!==1000||!Array.isArray(p.rank_shares)||p.rank_shares.length!==10)throw Error('Current Family policy unavailable');
 const future=chain.admitted&&['custom','weekly'].includes(p.mode),expected=shares.slice();if(!future&&lane==='production')expected[5]=300;
 if(!future&&p.mode!=='monthly'||p.min_score!==(future?'100000000':'10000000')||p.tiers[0].threshold!==p.min_score||p.base_bps!==(future||lane==='staging'?1000:0)||!p.rank_shares.every((x,i)=>x.rank===i+1&&x.bps===expected[i]))throw Error('Current Family rule changed; do not reserve against stale terms');
 return {mode:p.mode,minimum:p.min_score,base:p.base_bps,pool:p.tiers[0].bps,total:p.rank_shares.reduce((a,x)=>a+x.bps,0),rank6:p.rank_shares[5].bps};
}
const sig=r=>JSON.stringify(keys.concat(['stub_revision','weekly_revision']).map(k=>r[k]??null));
export function prepareFamilyChainAction(r,lane,kind,reason,id,now=Date.now()){
 verifyFamilyChain(r,lane);if(now>=stub||r.admitted||!['reserve','cancel'].includes(kind)||r.reserved!==(kind==='cancel')||typeof reason!=='string'||reason.trim().length<8||reason.trim().length>200||!uuid(id))throw Error('Only an intact future held chain may be reserved or cancelled with an audit reason.');
 return kind==='reserve'?{p_expected_revision:r.latest_revision,p_reason:reason.trim(),p_request_id:id}:{p_expected_weekly_revision:r.weekly_revision,p_reason:reason.trim(),p_request_id:id};
}
export function verifyFamilyChainWrite(before,kind,receipt,after,lane){
 verifyFamilyChain(receipt,lane);verifyFamilyChain(after,lane);
 if(sig(receipt)!==sig(after)||after.admitted||after.qualified||after.reserved!==(kind==='reserve'))throw Error('Exact Family held chain readback unavailable');
 if(kind==='reserve'&&(after.stub_revision!==(BigInt(before.latest_revision)+1n).toString()||after.weekly_revision!==(BigInt(before.latest_revision)+2n).toString()||after.latest_revision!==after.weekly_revision))throw Error('Unexpected Family chain revision');
 if(kind==='cancel'&&after.latest_revision!==before.latest_revision)throw Error('Unexpected Family cancellation revision');
 return after;
}
export async function renderFamilyChainReserve({root,call,lane,isCurrent,canAct,lock,confirmAction,requestId,clock=Date.now}){
 const alive=()=>root.isConnected&&isCurrent(),d=root.ownerDocument,E=(t,v)=>{const x=d.createElement(t);if(v!==undefined)x.textContent=v;return x;};
 if(!alive()||!['production','staging'].includes(lane))return false;
 const host=E('section');host.className='card section';host.dataset.familyJointChain='';const status=E('p');status.setAttribute('role','status');const body=E('div'),reason=E('input');reason.placeholder='Audit reason (8–200 characters)';reason.maxLength=200;
 const button=(label,fn)=>{const x=E('button',label);x.type='button';x.onclick=()=>void fn();return x;};const reload=button('Reload verified Family chain',load),action=button('Reserve both future periods (held)',write);let snap=null,working=false;
 host.append(E('h4','Family · contiguous January transition'),E('p','December monthly stays unchanged (10M minimum). Future transition: 1–4 Jan Riyadh custom period, then weekly Monday 00:00 from 4 Jan. Future terms remain 100M–1B qualification bands, 10% combined eligible pool; rank shares and payouts are not activated by this reservation.'),reload,status,body,reason,action);root.append(host);
 function disabled(){reload.disabled=working;reason.disabled=action.disabled=working||!snap||snap.admitted||clock()>=stub;}
 const read=async()=>{const r=verifyFamilyChain(await call('owner_load_family_weekly_chain_held_v1'),lane),t=verifyFamilyHeldTerms(await call('owner_load_family_reward_weekly_terms_held_v1'),r,lane),current=verifyFamilyCurrentPolicy(await call('read_public_room_family_rewards_v1'),r,lane,clock());return {r,t,current};};
 function show(x){snap=x.r;body.replaceChildren(E('p','Current verified '+x.current.mode+' · minimum '+BigInt(x.current.minimum).toLocaleString('en-IN')+' Coins · pool '+x.current.pool/100+'% · rank-share total '+x.current.total/100+'% · rank 6 '+x.current.rank6/100+'% · base '+x.current.base/100+'% (active tier applies).'),E('p',snap.state==='admitted_chain'?'Chain already admitted by separate protected qualification; no change here.':snap.reserved?'Both exact future periods saved together (held, not active).':'No joint Family chain reserved.'),E('p','Current schedule revision '+snap.latest_revision+(snap.reserved?' · stub '+snap.stub_revision+' · weekly '+snap.weekly_revision:'')),E('p','Future pool: 10%; total rank shares 100%; leader 30%, top contributors 35% / 21% / 14%.'));
 action.textContent=snap.reserved?'Cancel both held periods together':'Reserve both future periods (held)';reason.value='';status.textContent='Verified '+lane+' · '+snap.state;disabled();}
 async function load(){if(!alive()||working||!canAct())return;working=true;snap=null;body.replaceChildren();lock(true);disabled();try{const x=await read();if(alive())show(x);}catch{if(alive())status.textContent='Family chain unavailable; no action sent.';}finally{working=false;if(alive()){lock(false);disabled();}}}
 async function write(){if(!alive()||!canAct()||working||!snap)return;const before=snap,kind=before.reserved?'cancel':'reserve';let args;try{args=prepareFamilyChainAction(before,lane,kind,reason.value,requestId(),clock());}catch(e){status.textContent=e.message;return;}
 if(!confirmAction(kind==='reserve'?'Reserve 1–4 Jan and 4 Jan onward together, held only? On Stage this replaces the old held February plan; December, current rewards and all payouts stay unchanged.':'Cancel both held Family periods together? Current monthly rewards and all historical payouts stay unchanged.'))return;
 if(!alive())return;working=true;lock(true);disabled();try{const fresh=await read();if(!alive()||sig(fresh.r)!==sig(before))throw Error('Family plan changed');const receipt=await call(kind==='reserve'?'owner_reserve_family_weekly_chain_v1':'owner_cancel_family_weekly_chain_held_v1',args);const after=await read();if(!alive())return;verifyFamilyChainWrite(before,kind,receipt,after.r,lane);show(after);status.textContent=kind==='reserve'?'Both periods reserved and verified, held only. No payout.':'Both held periods cancelled. Current policy unchanged.';}catch{if(alive()){snap=null;body.replaceChildren();status.textContent='Outcome unverified. Reload before retrying.';}}finally{working=false;if(alive()){lock(false);disabled();}}}
 disabled();await load();return alive();
}
