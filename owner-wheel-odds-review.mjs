const keys=['greedy_lion','ferris_wheel','greedy','greedy_lion_2','forest_party','big_eater','harvest_wheel','speed_racing'];
const official=new Set(['https://zspcgyhchaqpiyujyxqp.supabase.co','https://supaxsiylqysvzutwjrw.supabase.co']);
export function reviewRows(rows){
 if(!Array.isArray(rows)||rows.length!==8||new Set(rows.map(r=>r.game)).size!==8||!rows.every(r=>keys.includes(r.game)&&Number.isSafeInteger(r.version)&&r.version>0&&Array.isArray(r.config?.targets)&&r.config.targets.length>=8&&r.config.targets.length<=10&&new Set(r.config.targets.map(t=>t.id)).size===r.config.targets.length&&r.config.targets.every(t=>typeof t.id==='string'&&typeof t.label==='string'&&Number.isFinite(t.weight)&&t.weight>0&&Number.isFinite(t.multiplier))&&(!r.proposal||Number.isInteger(r.proposal.revision)&&r.proposal.revision>0)))throw Error('Unverified wheel review');
 return rows;
}
export function proposalArgs(row,values,reason){
 const why=String(reason??'').trim(),targetIds=row?.config.targets.map(t=>t.id)||[];
 if(!keys.includes(row?.game)||targetIds.length===0||Object.keys(values).sort().join(',')!==[...targetIds].sort().join(',')||!Object.values(values).every(v=>Number.isInteger(v)&&v>0&&v<10000)||Object.values(values).reduce((a,b)=>a+b,0)!==10000||why.length<8||why.length>500)throw Error('Enter positive whole basis points totaling 10,000 and an audit reason.');
 return {p_game:row.game,p_version:row.version,p_revision:row.proposal?.revision??0,p_basis:values,p_reason:why};
}
const exact=(a,b)=>!!a&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>a[k]===b[k]);
export function proposalReceipt(r,a){return r?.game===a.p_game&&r.revision===a.p_revision+1&&r.source_version===a.p_version&&r.active===false&&exact(r.basis_points,a.p_basis);}
const sameArray=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const normalizedJSON=v=>Array.isArray(v)?v.map(normalizedJSON):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,normalizedJSON(v[k])])):v;
const configExceptAmounts=c=>{const {denominations,...rest}=c;return JSON.stringify(normalizedJSON(rest));};
export function denominationArgs(row,raw,reason){
 const c=row?.config,why=String(reason??'').trim();
 const parts=String(raw??'').split(',').map(v=>v.trim());
 const cap=Math.min(c?.max_bet,c?.max_round_stake);
 if(!keys.includes(row?.game)||!Number.isSafeInteger(row?.version)||row.version<1||!Number.isSafeInteger(cap)||cap<1||!Array.isArray(c?.denominations)||parts.length<1||parts.length>5||parts.some(v=>!/^\d{1,8}$/.test(v))||why.length<8||why.length>500)throw Error('Enter 1–5 positive whole coin amounts and an audit reason.');
 const amounts=parts.map(Number);
 if(amounts.some((v,i)=>v<1||v>cap||(i>0&&v<=amounts[i-1])))throw Error('Use unique ascending amounts within the displayed limit.');
 if(sameArray(amounts,c.denominations))throw Error('Amounts already match the saved policy.');
 return {p_game:row.game,p_version:row.version,p_amounts:amounts,p_reason:why};
}
export function denominationReceipt(r,a,row){
 return r?.game===a.p_game&&r.source_version===a.p_version&&Number.isSafeInteger(r.version)&&r.version>a.p_version&&r.changed===true&&r.effective==='next_round'&&sameArray(r.denominations,a.p_amounts)&&r.max_bet===row.config.max_bet&&r.max_round_stake===row.config.max_round_stake;
}
export function denominationReadback(next,prior,receipt,args){
 return next?.game===args.p_game&&next.version===receipt.version&&sameArray(next.config?.denominations,args.p_amounts)&&configExceptAmounts(next.config)===configExceptAmounts(prior.config);
}
export async function showWheelOddsReview({client,document,isCurrent=()=>true,deadlineMs=15000}){
 if(!official.has(client?.supabaseUrl)||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>15000)throw Error('Official scoped backend required');
 document.querySelectorAll('[data-scoped-inspection]').forEach(d=>d.close());
 const E=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 const dialog=E('dialog'),shell=E('div'),select=E('select'),body=E('div'),history=E('div'),status=E('p'),reload=E('button','Reload saved records'),close=E('button','Close');
 dialog.setAttribute('data-scoped-inspection','');dialog.setAttribute('aria-label','Wheel odds review');shell.className='dialog-card';status.setAttribute('role','status');reload.type=close.type='button';select.setAttribute('aria-label','Select a game');
 shell.append(E('h3','Wheel coin amounts, odds review & proposals'),E('p','Review the actual version and configured weights of each wheel. Weights are not the same as effective odds under the current adaptive engine. Propose fixed, disclosed probabilities for future free/test play; proposals never change active or settled rounds, live payout, return percentage or balances.'),select,body,status,reload,history,close);dialog.append(shell);document.body.append(dialog);
 let alive=true,busy=false,needsRead=true,actor=null,subscription=null,rows=[],controller=null;
 const current=()=>alive&&isCurrent(),retire=()=>{if(!alive)return;alive=false;controller?.abort();subscription?.unsubscribe?.();dialog.remove();};
 dialog.addEventListener('close',retire,{once:true});dialog.addEventListener('cancel',retire,{once:true});close.onclick=()=>dialog.close();
 const session=async()=>{const r=await client.auth.getSession(),s=r.data?.session;if(!current()||r.error||!s?.access_token||!s.user?.id||actor&&actor!==s.user.id)throw Error('Account changed');actor=s.user.id;if(!subscription)subscription=client.auth.onAuthStateChange((_e,s2)=>{if(s2?.user?.id!==actor)dialog.close();})?.data?.subscription;return s;};
 async function task(fn){
  if(!current()||busy)return;busy=true;reload.disabled=select.disabled=true;render();
  const ctrl=controller=new AbortController();let timer;
  const check=()=>{if(!current()||ctrl.signal.aborted)throw Error('Request retired');};
  const rpc=async(name,args={})=>{const s=await session();check();let req=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof req.abortSignal==='function')req=req.abortSignal(ctrl.signal);const out=await req;check();await session();check();if(out.error)throw Error(out.error.message||'Server rejected');return out.data;};
  try{await Promise.race([fn(rpc,check),new Promise((_,reject)=>timer=setTimeout(()=>{ctrl.abort();reject(Error('Timed out'));},deadlineMs))]);}
  catch{needsRead=true;rows=[];history.replaceChildren();if(current())status.textContent='Outcome not verified. Reload before saving again.';}
  finally{clearTimeout(timer);if(controller===ctrl)controller=null;busy=false;if(current()){reload.disabled=select.disabled=false;render();}else retire();}
 }
 const showHistory=h=>{if(!Array.isArray(h?.policy_versions)||!Array.isArray(h?.proposals)||h.policy_versions.length>50||h.proposals.length>50)throw Error('Unverified history');history.replaceChildren(E('h4','Saved versions (latest 50)'));for(const x of h.policy_versions)history.append(E('p','Live policy version '+x.version+' · '+x.created_at+' · '+String(x.reason||'')));history.append(E('h4','Proposals (never active)'));for(const x of h.proposals)history.append(E('p','Proposal '+x.revision+' based on '+x.source_version+' · '+x.created_at+' · '+String(x.reason||'')+' · '+JSON.stringify(x.basis_points)));};
 function render(){
  body.replaceChildren();
  const row=rows.find(r=>r.game===select.value);if(!row)return;
  const form=E('form'),why=E('textarea'),save=E('button','Save proposal only'),total=E('p'),inputs={};
  form.append(E('h4',row.game+' · live policy '+row.version),E('p','Current configured return: '+row.config.return_percent+'% · Current rule: '+String(row.config.odds_rule||'See game rules')));
  if(row.proposal)form.append(E('p','Saved inactive proposal '+row.proposal.revision+' based on version '+row.proposal.source_version+(row.proposal.source_version!==row.version?' · review stale source':'')));
  const chips=E('form'),amounts=E('input'),reason=E('textarea'),confirm=E('input'),label=E('label','Apply to future rounds only; existing limits and odds stay unchanged.'),apply=E('button','Save coin amounts');
  const c=row.config,valid=Array.isArray(c.denominations)&&c.denominations.length>0&&Number.isSafeInteger(c.max_bet)&&Number.isSafeInteger(c.max_round_stake);
  chips.append(E('h4','Coin buttons · '+row.game));
  if(valid){
   chips.append(E('p','Saved: '+c.denominations.join(' / ')+' · Limit per bet '+c.max_bet+' · Limit per round '+c.max_round_stake));
   amounts.type='text';amounts.inputMode='numeric';amounts.setAttribute('aria-label','Coin amounts in increasing order separated by commas');amounts.value=c.denominations.join(', ');
   reason.placeholder='Audit reason (8–500 characters)';reason.maxLength=500;reason.setAttribute('aria-label','Coin amount change reason');
   confirm.type='checkbox';confirm.required=true;label.prepend(confirm);
   apply.type='submit';amounts.disabled=reason.disabled=confirm.disabled=apply.disabled=busy||needsRead;
   chips.append(amounts,reason,label,apply);chips.onsubmit=e=>{e.preventDefault();if(busy||needsRead||!current()||!confirm.checked)return;
    let args;try{args=denominationArgs(row,amounts.value,reason.value);}catch(e){status.textContent=e.message;return;}
    needsRead=true;status.textContent='Saving coin amounts and verifying the next-round policy…';
    void task(async(rpc,check)=>{const receipt=await rpc('owner_wheel_denominations_v2',args);check();if(!denominationReceipt(receipt,args,row))throw Error('Coin amount receipt mismatch');
     const next=reviewRows(await rpc('owner_wheel_odds_review_v1'));check();if(!denominationReadback(next.find(x=>x.game===args.p_game),row,receipt,args))throw Error('Coin amount readback mismatch');
     showHistory(await rpc('owner_wheel_odds_history_v1',{p_game:args.p_game}));check();rows=next;needsRead=false;status.textContent='Saved and verified. Applies to future rounds only; limits and odds unchanged.';});
   };
  }else chips.append(E('p','No verified denomination policy; editing unavailable.'));
  body.append(chips);
  const targets=row.config.targets;
  for(const [i,t] of targets.entries()){
   const label=E('label',t.label+' · Current weight '+t.weight+' · Multiplier '+t.multiplier+' · Proposed basis points '),input=E('input');
   input.type='number';input.min='1';input.max='9999';input.step='1';input.value=String(row.proposal?.basis_points?.[t.id]??'');input.disabled=busy||needsRead;inputs[t.id]=input;label.append(input);form.append(label);
  }
  const count=()=>{total.textContent='Total '+Object.values(inputs).reduce((a,input)=>a+(Number(input.value)||0),0)+' / 10,000 basis points';};
  Object.values(inputs).forEach(x=>x.oninput=count);count();
  why.placeholder='Audit reason (8–500 characters)';why.maxLength=500;save.type='submit';why.disabled=save.disabled=busy||needsRead;
  form.append(total,why,save);form.onsubmit=e=>{e.preventDefault();if(busy||needsRead||!current())return;let args;try{args=proposalArgs(row,Object.fromEntries(Object.entries(inputs).map(([k,input])=>[k,Number(input.value)])),why.value);}catch(e){status.textContent=e.message;return;}
   needsRead=true;status.textContent='Saving inactive proposal and verifying…';void task(async(rpc,check)=>{const receipt=await rpc('owner_wheel_odds_propose_v1',args);check();if(!proposalReceipt(receipt,args))throw Error('Receipt mismatch');const next=reviewRows(await rpc('owner_wheel_odds_review_v1'));check();const proposal=next.find(r=>r.game===args.p_game)?.proposal;if(!proposalReceipt({...proposal,game:args.p_game,active:false},args))throw Error('Readback mismatch');showHistory(await rpc('owner_wheel_odds_history_v1',{p_game:args.p_game}));check();rows=next;needsRead=false;status.textContent='Saved inactive proposal verified. Live policy unchanged.';});
  };body.append(form);
 }
 const read=()=>{needsRead=true;status.textContent='Loading actual versions…';void task(async(rpc,check)=>{const next=reviewRows(await rpc('owner_wheel_odds_review_v1'));check();const selected=select.value||next[0].game;select.replaceChildren(...next.map(r=>{const o=E('option',r.game);o.value=r.game;return o;}));select.value=selected;showHistory(await rpc('owner_wheel_odds_history_v1',{p_game:select.value}));check();rows=next;needsRead=false;status.textContent='Actual records loaded. Nothing changed.';});};
 reload.onclick=read;select.onchange=read;dialog.showModal();read();
}
