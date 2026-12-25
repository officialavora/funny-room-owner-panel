const lanes=Object.freeze({'https://supaxsiylqysvzutwjrw.supabase.co':'staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'production'});
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
const integer=v=>typeof v==='string'&&/^[1-9][0-9]{0,11}$/.test(v);
const revision=v=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
const keySet=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const rowsEqual=(a,b)=>a.length===b.length&&a.every((x,i)=>x.target_coins===b[i].target_coins&&x.rate_bps===b[i].rate_bps);
const requiredKeys=['schema','actor_id','environment','revision','state','activation_available','basis','period','score_side','selected_gifts','winner_limit','frequency','example_semantics','calendar_timezone','between_points','above_last_point','retroactive','examples'];
export function validateEventExamples(rows,receipt=false){
 if(!Array.isArray(rows)||rows.length!==10)throw Error('Exactly ten approved examples are required.');
 let prev=0n,commonRate;
 return rows.map(r=>{
  if(!keySet(r,receipt?['target_coins','rate_bps','example_reward_coins']:['target_coins','rate_bps'])||!integer(r.target_coins)||BigInt(r.target_coins)<=prev||!Number.isInteger(r.rate_bps)||r.rate_bps<0||r.rate_bps>10000)throw Error('Enter ascending whole Coin amounts and a percentage from 0 to 100.');
  if(commonRate!==undefined&&commonRate!==r.rate_bps)throw Error('Use one flat reward percentage for all examples.');commonRate=r.rate_bps;
  prev=BigInt(r.target_coins);const product=prev*BigInt(r.rate_bps);
  if(product%10000n!==0n)throw Error('The example must result in a whole Coin amount.');
  const amount=(product/10000n).toString();
  if(receipt&&r.example_reward_coins!==amount)throw Error('Event example receipt mismatch.');
  return {target_coins:r.target_coins,rate_bps:r.rate_bps,example_reward_coins:amount};
 });
}
export function verifyEventPreview(x,actor,origin){
 if(!Object.hasOwn(lanes,origin)||!uuid(actor)||!keySet(x,requiredKeys)||x.schema!=='funnyroom.weekly-event-reward.preview.v1'||x.actor_id!==actor||x.environment!==lanes[origin]||!revision(x.revision)||x.state!=='held_preview'||x.activation_available!==false||x.basis!=='eligible_event_gift_coins'||x.period!=='weekly'||x.score_side!==null||x.selected_gifts!==null||x.winner_limit!==null||x.frequency!==null||x.example_semantics!=='exact_points_only'||x.calendar_timezone!==null||x.between_points!==null||x.above_last_point!==null||x.retroactive!==false)throw Error('Exact held Event Reward preview unavailable.');
 validateEventExamples(x.examples,true);return x;
}
export function parseEventPercent(value){
 if(typeof value!=='string'||!/^(?:0|[1-9][0-9]{0,2})(?:\.[0-9]{1,2})?$/.test(value))throw Error('Enter a percentage with up to two decimal places.');
 const [a,b='']=value.split('.'),n=Number(a)*100+Number(b.padEnd(2,'0'));if(n<0||n>10000)throw Error('Enter 0 to 100%.');return n;
}
export function createEventPreviewReader({client,actor,origin,isCurrent}){
 if(!Object.hasOwn(lanes,origin)||!uuid(actor)||client?.supabaseUrl?.replace(/\/$/,'')!==origin)throw Error('Exact local Founder scope required.');
 async function token(){
  if(!isCurrent())throw Error('Session changed; reopen.');
  const r=await client.auth.getSession(),s=r.data?.session,k=s?.access_token;
  if(r.error||!isCurrent()||s?.user?.id!==actor||typeof k!=='string'||k.split('.').length!==3)throw Error('Current Founder session required.');
  let p;try{p=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{throw Error('Invalid local session.');}
  if(p.iss!==origin+'/auth/v1'||p.sub!==actor||p.role!=='authenticated'||(origin==='https://zspcgyhchaqpiyujyxqp.supabase.co'?(p.is_anonymous!==false&&p.is_anonymous!=='false'):(p.is_anonymous!==undefined&&p.is_anonymous!==false&&p.is_anonymous!=='false'))||!uuid(p.session_id))throw Error('Current local Founder session required.');
  return k;
 }
 async function rpc(name,args){
  const k=await token();if(!isCurrent())throw Error('Session changed; reopen.');
  const q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required.');
  const r=await q.setHeader('Authorization','Bearer '+k);
  if(r.error||await token()!==k||!isCurrent())throw Error('Exact outcome unavailable; reload before editing.');
  return verifyEventPreview(r.data,actor,origin);
 }
 const read=()=>rpc('owner_load_weekly_event_reward_preview_v1',{});
 async function save(previous,rows,reason){
  verifyEventPreview(previous,actor,origin);
  const examples=validateEventExamples(rows).map(({target_coins,rate_bps})=>({target_coins,rate_bps}));
  if(typeof reason!=='string'||reason.trim().length<3||reason.trim().length>300)throw Error('Enter an audit reason (3–300 characters).');
  const before=await read();
  if(before.revision!==previous.revision||!rowsEqual(before.examples,previous.examples))throw Error('Draft changed; reload.');
  const delta=rowsEqual(before.examples,examples)?0n:1n;
  const saved=await rpc('owner_save_weekly_event_reward_preview_v1',{p_expected_revision:before.revision,p_examples:examples,p_reason:reason.trim()});
  const after=await read(),expected=(BigInt(before.revision)+delta).toString();
  if(![saved,after].every(x=>x.revision===expected&&rowsEqual(x.examples,examples)))throw Error('Exact saved revision unavailable; reload before editing.');
  return after;
 }
 return {read,save};
}
export async function attachEventRewardPreview({root,client,actor,origin,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true}){
 const live=()=>root?.isConnected&&isCurrent();if(!live()||root.querySelector('[data-weekly-event-reward-preview]'))return false;
 const reader=createEventPreviewReader({client,actor,origin,isCurrent:live});
 const d=root.ownerDocument,el=(t,v)=>{const n=d.createElement(t);if(v!==undefined)n.textContent=v;return n;};
 const card=el('section');card.className='card section';card.dataset.weeklyEventRewardPreview='';
 const body=el('div'),status=el('p');status.setAttribute('role','status');
 const button=(label,fn)=>{const n=el('button',label);n.type='button';n.onclick=fn;return n;};
 const refresh=button('Reload saved draft',()=>void load());let current=null,busy=false;
 card.append(el('h4','Weekly Event Reward · held policy'),el('p','Separate weekly Event Reward held plan for eligible event gift Coins. The examples use one flat percentage and are not active or payable. Selected gifts, score direction, winner limits, calendar timing and settlement are not configured. Existing gift rank events, including New Year, are separate and unchanged.'),refresh,status,body);root.append(card);
 function lock(v){busy=v;refresh.disabled=v;for(const e of body.querySelectorAll('input,textarea,button'))e.disabled=v;}
 async function load(){if(!live()||busy)return;current=null;body.replaceChildren();lock(true);status.textContent='Checking saved Founder draft…';
  try{const r=await reader.read();if(live()){current=r;render(r);status.textContent=(lanes[origin]==='production'?'Verified Production held preview · no activation or payout · revision ':'Saved held preview · revision ')+r.revision;}}
  catch{if(live())status.textContent='Held Event Reward policy unavailable. Nothing has changed.';}
  finally{if(live())lock(false);}
 }
 function render(r){
  const fields=[],rate=el('input'),rateLabel=el('label','Flat reward percentage for all examples'),t=el('table'),head=el('thead'),h=el('tr');rate.value=String(r.examples[0].rate_bps/100);rate.inputMode='decimal';rate.setAttribute('aria-label','Flat reward percentage');rateLabel.append(rate);for(const v of ['Target Coins','Reward %','Example reward Coins'])h.append(el('th',v));head.append(h);t.append(head);const tb=el('tbody');
  for(const [i,x] of r.examples.entries()){
   const tr=el('tr'),coins=el('input'),pct=el('td',String(x.rate_bps/100)+'%'),reward=el('td',BigInt(x.example_reward_coins).toLocaleString());
   coins.value=x.target_coins;coins.inputMode='numeric';coins.setAttribute('aria-label','Example '+(i+1)+' target Coins');
   const update=()=>{try{const p=parseEventPercent(rate.value.trim());pct.textContent=String(p/100)+'%';if(!integer(coins.value.trim())||(BigInt(coins.value.trim())*BigInt(p))%10000n!==0n)throw Error();reward.textContent=(BigInt(coins.value.trim())*BigInt(p)/10000n).toLocaleString();}catch{reward.textContent='Invalid example';pct.textContent='—';}};
   coins.oninput=update;const td=el('td');td.append(coins);tr.append(td,pct,reward);tb.append(tr);fields.push({coins,update});
  }
  rate.oninput=()=>fields.forEach(f=>f.update());t.append(tb);const wrap=el('div');wrap.style.overflowX='auto';wrap.append(t);
  const reason=el('textarea'),label=el('label','Audit reason');label.append(reason);reason.maxLength=300;
  body.replaceChildren(rateLabel,wrap,label,button('Save held examples',()=>void save()));
  async function save(){
   if(busy||!live()||current!==r)return;
   let rows,why=reason.value.trim();try{const commonRate=parseEventPercent(rate.value.trim());rows=fields.map(({coins})=>({target_coins:coins.value.trim(),rate_bps:commonRate}));validateEventExamples(rows);if(why.length<3||why.length>300)throw Error('Enter an audit reason.');}
   catch(e){status.textContent=e.message;return;}
   if(!confirmAction('Save held Event Reward examples only? No activation, payout or existing gift rank event change.'))return;
   if(!live())return;lock(true);
   try{const next=await reader.save(r,rows,why);if(live()){current=next;render(next);status.textContent='Held examples saved · revision '+next.revision+'. No reward issued.';}}
   catch{if(live()){current=null;body.replaceChildren();status.textContent='Exact outcome unavailable. Reload the saved draft before editing.';}}
   finally{if(live())lock(false);}
  }
 }
 await load();return true;
}
