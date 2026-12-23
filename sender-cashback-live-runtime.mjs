// Actual runtime display only. Never mutates a policy.
const keys=['tier_mode','tiers','max_rate','tier_runtime_revision'];
const cadence=['instant','weekly','15_day','monthly','custom'];
const revision=v=>typeof v==='string'?/^[1-9]\d{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n:Number.isSafeInteger(v)&&v>0;
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const percent=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=20&&Math.abs(v*100-Math.round(v*100))<1e-7;
const money=v=>v.toLocaleString('en-US');
export function ownerRuntimeView(d){
 if(!d||!revision(d.revision)||!['legacy','scheduled','off'].includes(d.mode)||typeof d.ready!=='boolean')return null;
 const count=keys.filter(k=>Object.hasOwn(d,k)).length;if(count!==0&&count!==keys.length)return null;
 if(d.mode==='legacy'||d.mode==='off'){
  if(count&&(d.tier_mode!=='single'||!Array.isArray(d.tiers)||d.tiers.length!==0||d.tier_runtime_revision!==null||d.max_rate!==d.rate))return null;
  return {kind:d.mode,text:d.mode==='off'?'Actual mode: Sender Cashback OFF.':'Actual mode: stored legacy Instant setting applies.',bands:[]};
 }
 if(!d.ready||!integer(d.threshold,0,9000000000000000)||!percent(d.rate)||!cadence.includes(d.cadence))return null;
 if(count===0||d.tier_mode==='single'){
  if(d.rate>10||count&&(d.max_rate!==d.rate||d.tier_runtime_revision!==null||!Array.isArray(d.tiers)||d.tiers.length!==0))return null;
  return {kind:'single',text:'Actual mode: scheduled · '+d.rate+'% after '+money(d.threshold)+' eligible Coins · '+d.cadence+' · Riyadh time.',bands:[]};
 }
 if(d.tier_mode!=='marginal'||d.cadence!=='weekly'||d.tier_runtime_revision!==String(d.revision)||d.max_rate!==d.rate||!integer(d.max_rate,0,20)||!Array.isArray(d.tiers)||d.tiers.length<1||d.tiers.length>20)return null;
 for(let i=0;i<d.tiers.length;i++){const r=d.tiers[i];if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==2||!Object.hasOwn(r,'threshold_coins')||!Object.hasOwn(r,'rate_percent')||!integer(r.threshold_coins,0,9000000000000000)||!integer(r.rate_percent,0,20)||i>0&&(r.threshold_coins<=d.tiers[i-1].threshold_coins||r.rate_percent!==d.tiers[i-1].rate_percent+1))return null;}
 if(d.tiers[0].threshold_coins!==d.threshold||d.tiers[d.tiers.length-1].rate_percent!==d.max_rate)return null;
 return {kind:'marginal',text:'Actual mode: weekly marginal tiers · '+d.tiers[0].rate_percent+'%–'+d.max_rate+'% on each eligible portion above '+money(d.threshold)+' Coins · resets Monday 00:00 Riyadh. Final cap '+d.max_rate+'% (not a flat rate).',bands:d.tiers.map((r,i)=>({portion:i+1<d.tiers.length?money(r.threshold_coins)+'–'+money(d.tiers[i+1].threshold_coins):'Above '+money(r.threshold_coins),rate:r.rate_percent+'%'}))};
}
export function renderOwnerRuntime(status,host,d){
 const v=ownerRuntimeView(d);host.replaceChildren();
 if(!v){status.textContent='Actual cashback mode unavailable or unverified.';return null;}
 status.textContent=v.text;
 if(v.bands.length){const doc=host.ownerDocument,E=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text}),table=E('table'),head=E('thead'),tr=E('tr'),body=E('tbody');table.className='policy-catalogue';tr.append(E('th','Weekly eligible sending portion (Coins)'),E('th','Cashback rate'));head.append(tr);for(const band of v.bands){const row=E('tr');row.append(E('th',band.portion),E('td',band.rate));body.append(row)}table.append(head,body);host.append(table);}
 return v;
}
