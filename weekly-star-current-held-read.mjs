// Read only the authenticated lane's immutable currently held rule envelope.
const max=9000000000000000n, dec=v=>typeof v==='string'&&/^[1-9][0-9]{0,15}$/.test(v)&&BigInt(v)<=max;
const exact=(v,keys)=>v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const base=['schema','environment','server_at','week_start','available','payout_authorized'];
const detail=['starts_at','ends_at','draft_revision','state','timezone','weekly_reset','score_scope','self_gifts_counted','reversed_gifts_counted','proposed_basis_points','gifts','ranks','qualification_available','activation_available'];
export function parseCurrentHeldStar(v,lane,now=Date.now()){
 if(!['production','staging'].includes(lane)||!v||v.environment!==lane||!['fr.weekly-star.current-rules.v1','fr.weekly-star.current-rules.v2'].includes(v.schema)||v.payout_authorized!==false||!Number.isFinite(now))return null;
 const server=Date.parse(v.server_at),week=Date.parse(v.week_start+'T00:00:00Z');if(!Number.isFinite(server)||!Number.isFinite(week)||Math.abs(server-now)>120000||new Date(week).getUTCDay()!==1||new Date(week).toISOString().slice(0,10)!==v.week_start||server<week-10800000||server>=week-10800000+604800000)return null;
 if(v.available===false)return exact(v,base)?v:null;
 const v2=v.schema.endsWith('.v2'),extra=v2?['proposal_revision','gift_count','rank_count']:[];
 if(v.available!==true||!exact(v,[...base,...detail,...extra])||v.state!=='score_only_held'||v.timezone!=='Asia/Riyadh'||v.weekly_reset!=='Monday 00:00'||v.score_scope!=='selected_ledger_verified_received_coins_per_gift'||v.self_gifts_counted!==true||v.reversed_gifts_counted!==false||v.qualification_available!==false||v.activation_available!==false||!dec(v.draft_revision)||Date.parse(v.starts_at)!==week-10800000||Date.parse(v.ends_at)!==week-10800000+604800000)return null;
 if(!Array.isArray(v.gifts)||!Array.isArray(v.ranks)||v.gifts.length<1||v.gifts.length>20||v.ranks.length<1||v.ranks.length>10||new Set(v.gifts.map(g=>g?.slug)).size!==v.gifts.length||!v.gifts.every(g=>exact(g,['slug','name','configured_price'])&&typeof g.slug==='string'&&/^[a-z0-9][a-z0-9-]{0,99}$/.test(g.slug)&&typeof g.name==='string'&&g.name.length>=1&&g.name.length<=100&&dec(g.configured_price)))return null;
 const b=v.proposed_basis_points;if(!Number.isInteger(b)||b<1||b>10000)return null;
 if(v2?(!dec(v.proposal_revision)||v.gift_count!==v.gifts.length||v.rank_count!==v.ranks.length):v.week_start!=='2026-12-28'||b!==100||v.gifts.map(g=>g.slug).sort().join(',')!=='funny-donkey,ghost-boo,laugh-bomb,thunder-hammer'||v.ranks.length!==10)return null;
 if(!v.ranks.every((r,i)=>exact(r,['rank','minimum_score','proposed_coins'])&&r.rank===i+1&&dec(r.minimum_score)&&dec(r.proposed_coins)&&BigInt(r.proposed_coins)<=1000000000n&&BigInt(r.proposed_coins)===BigInt(r.minimum_score)*BigInt(b)/10000n&&(!i||BigInt(r.minimum_score)<BigInt(v.ranks[i-1].minimum_score))&&(v2||BigInt(r.minimum_score)===BigInt(10-i)*100000000n)))return null;
 return v;
}
export function mountCurrentHeldStar({d,lane,actor}){
 const {E}=d,card=E('section'),status=E('p'),body=E('div');status.setAttribute('role','status');card.className='card section';
 const load=d.button('Read current score-only rules',()=>void refresh());card.append(E('h4','Current immutable score-only rules'),E('p','Read-only, separate from editable drafts. No qualification, activation or payout.'),load,status,body);d.shell.append(card);
 async function refresh(){if(!d.current()||d.busy)return;body.replaceChildren();status.textContent='Reading current lane…';const raw=await d.run('read_weekly_star_public_rules_v1',{});if(!d.current())return;const v=d.actor===actor?parseCurrentHeldStar(raw,lane):null;if(!v?.available){status.textContent='No verified current held rule is available.';return;}status.textContent='Verified at '+v.server_at+' · '+lane+' · '+v.week_start+' · Monday 00:00 Riyadh reset · Self Gift counts; reversals excluded · payout OFF.';
 const fmt=n=>BigInt(n).toLocaleString('en-US');body.append(E('p','Immutable configured gift prices (Coins; not a new quote or price edit)'));for(const g of v.gifts)body.append(E('p',g.name+' · '+fmt(g.configured_price)));body.append(E('p','Proposed prizes '+(v.proposed_basis_points/100)+'% — not payable'));for(const r of v.ranks)body.append(E('p','Rank '+r.rank+' · '+fmt(r.minimum_score)+' → '+fmt(r.proposed_coins)+' proposed Coins'));
 }
 return {refresh};
}
