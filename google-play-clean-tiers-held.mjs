import {scopedOwnerDialog,exactUuid} from './scoped-owner-dialog.mjs';
const origins={'https://supaxsiylqysvzutwjrw.supabase.co':'staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'production'};
const old=Object.freeze([763000,1463000,2793000,5593000,11193000,22393000,45493000]);
const proposed=Object.freeze([700000,1400000,2800000,5600000,11200000,22400000,45500000]);
const exact=(r,k)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===k.length&&k.every(x=>Object.hasOwn(r,x));
const num=v=>typeof v==='number'&&Number.isSafeInteger(v)?v:typeof v==='string'&&/^(0|[1-9][0-9]*)$/.test(v)&&Number.isSafeInteger(Number(v))?Number(v):null;
const rowFields=['id','internal_code','product_id','coin_amount','version','active','display_order','created_at'];
const summary=r=>({id:r.id,internal_code:r.internal_code,product_id:r.product_id,coin_amount:num(r.coin_amount),version:num(r.version),active:r.active,display_order:num(r.display_order),created_at:r.created_at});
export function verifyCleanGooglePlayCatalogue(v,lane){
 if(!['staging','production'].includes(lane)||!v||typeof v.online_purchase_enabled!=='boolean'||!Array.isArray(v.packages)||v.packages.length>21)throw Error('Exact Google Play catalogue unavailable');
 const rows=v.packages.map(r=>{if(!exact(r,rowFields)||!exactUuid(r.id)||typeof r.product_id!=='string'||!r.product_id.trim()||typeof r.active!=='boolean'||!Number.isFinite(Date.parse(r.created_at)))throw Error('Catalogue row malformed');const x=summary(r);if(![1,2,3].includes(x.version)||x.display_order<1||x.display_order>7||x.internal_code!=='tier_'+String(x.display_order).padStart(2,'0')||!(x.coin_amount>0))throw Error('Catalogue row outside approved scope');return x;});
 if(new Set(rows.map(r=>r.id)).size!==rows.length||new Set(rows.map(r=>r.version+':'+r.display_order)).size!==rows.length)throw Error('Duplicate catalogue row');
 const v2=rows.filter(r=>r.version===2).sort((a,b)=>a.display_order-b.display_order),v3=rows.filter(r=>r.version===3).sort((a,b)=>a.display_order-b.display_order);
 if(v2.length!==7||new Set(v2.map(r=>r.product_id)).size!==7||v2.some((r,i)=>r.coin_amount!==old[i]||r.display_order!==i+1||r.active!==(lane==='production'))||rows.some(r=>r.version!==2&&r.active))throw Error('Current catalogue changed; no draft action');
 if(![0,7].includes(v3.length)||v3.some((r,i)=>r.coin_amount!==proposed[i]||r.display_order!==i+1||r.product_id!==v2[i].product_id||r.internal_code!==v2[i].internal_code||r.active))throw Error('Held catalogue mismatch');
 const legacy=rows.filter(r=>r.version<3).sort((a,b)=>a.version-b.version||a.display_order-b.display_order);
 return {lane,enabled:v.online_purchase_enabled,v2,v3,legacy,held:v3.length===7};
}
const signature=v=>JSON.stringify([v.lane,v.enabled,v.legacy,v.v3]);
export function verifyCleanGooglePlayPrepare(before,receipt,after,lane){
 if(before.held||!exact(receipt,['environment','version','state','active','count','coins','price_changed','activation_available'])||receipt.environment!==lane||receipt.version!==3||receipt.state!=='held'||receipt.active!==false||receipt.count!==7||JSON.stringify(receipt.coins)!==JSON.stringify(proposed)||receipt.price_changed!==false||receipt.activation_available!==false||!after.held||after.enabled!==before.enabled||JSON.stringify(after.legacy)!==JSON.stringify(before.legacy))throw Error('Held package preparation outcome unverified');
 return after;
}
export async function showCleanGooglePlayTiersHeld({client,document,origin,actor,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true}){
 const lane=origins[origin],current=()=>isCurrent()&&client.supabaseUrl===origin;
 if(!lane||!exactUuid(actor)||!current())throw Error('Exact Founder context required');
 const d=scopedOwnerDialog({client,document,isCurrent:current,title:'Google Play · clean coin amounts (held)',allowed:['owner_load_payment_controls','owner_prepare_clean_google_play_tiers_v3']});
 const E=d.E,body=E('div'),status=E('p'),reason=E('textarea');reason.maxLength=500;reason.setAttribute('aria-label','Preparation audit reason');
 const refresh=d.button('Refresh verified catalogue',()=>void load()),prepare=d.button('Prepare inactive v3 packages',()=>void write());
 let snap=null,working=false;
 const live=()=>d.current()&&d.actor===actor&&current();
 const lock=()=>{refresh.disabled=d.busy||working;prepare.disabled=reason.disabled=d.busy||working||!snap||snap.held||!live();};
 function show(v){snap=v;const table=E('table'),head=E('thead'),row=E('tr'),rows=E('tbody');['Package','Current coins','Approved clean coins'].forEach(x=>row.append(E('th',x)));head.append(row);table.append(head,rows);for(let i=0;i<7;i++){const r=E('tr');r.append(E('td',String(i+1)),E('td',v.v2[i].coin_amount.toLocaleString('en-IN')),E('td',proposed[i].toLocaleString('en-IN')));rows.append(r);}body.replaceChildren(E('p','Online purchase master: '+(v.enabled?'ON':'OFF')+' · '+lane+' · current v2 package visibility unchanged.'),table,E('p',v.held?'All seven inactive v3 packages verified. No activation action is available.':'Approved amounts ready for inactive preparation only.'),E('p','Google Play local prices, product IDs, past and pending purchase amounts remain unchanged. No credit or purchase is created.'));status.textContent='Verified '+lane+' catalogue';lock();}
 async function load(){if(!current()||working||d.busy)return;working=true;snap=null;body.replaceChildren();lock();try{const v=verifyCleanGooglePlayCatalogue(await d.run('owner_load_payment_controls'),lane);if(live())show(v);}catch{if(d.current())status.textContent='Verified catalogue unavailable; preparation blocked.';}finally{working=false;lock();}}
 async function write(){if(!live()||working||d.busy||!snap||snap.held)return;const before=snap,why=reason.value.trim();if(why.length<12||why.length>500){status.textContent='Enter an audit reason of 12–500 characters.';return;}if(!confirmAction('Prepare all seven inactive clean coin packages only? No change to current packages, price, or purchases.'))return;if(!live())return;working=true;lock();try{const fresh=verifyCleanGooglePlayCatalogue(await d.run('owner_load_payment_controls'),lane);if(!live()||signature(fresh)!==signature(before))throw Error('Catalogue changed');const receipt=await d.run('owner_prepare_clean_google_play_tiers_v3',{p_expected_version:2,p_reason:why},true);if(!live())return;const after=verifyCleanGooglePlayCatalogue(await d.run('owner_load_payment_controls'),lane);if(!live())return;show(verifyCleanGooglePlayPrepare(before,receipt,after,lane));status.textContent='Seven inactive v3 packages verified; current packages, price and purchases unchanged.';reason.value='';}catch{if(d.current()){snap=null;body.replaceChildren();status.textContent='Outcome unverified. Refresh before any retry.';}}finally{working=false;lock();}}
 d.shell.append(E('p','Founder-only prospective catalogue preparation. No activation or payment control.'),refresh,status,body,d.field('Audit reason',reason),prepare);d.onBusy=lock;d.finish();lock();await load();
}
