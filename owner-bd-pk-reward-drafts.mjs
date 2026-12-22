const lanes=new Set(['https://supaxsiylqysvzutwjrw.supabase.co','https://zspcgyhchaqpiyujyxqp.supabase.co']);
const categories=['bd','pk'],periods=['daily','weekly','monthly'];
const uint=(v,max)=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=max;
const i64=9223372036854775807n,cmax=9007199254740991n;
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
const code=v=>v===null||(typeof v==='string'&&v.length>0);
export function verifyDraft(c,actor,category,period){
 if(c?.owner!==true||c.actor_id!==actor||c.category!==category||c.period!==period||
 c.coin_policy_source!=='catalogue'||c.settlement_mode!=='manual_canonical'||typeof c.published!=='boolean'||
 !uint(c.version,i64)||!uint(c.minimum_source_score,i64)||!Array.isArray(c.rewards)||c.rewards.length>100||
 !c.rewards.every((r,i)=>r?.rank===i+1&&uint(r.coin_reward,cmax)&&Number.isInteger(r.duration_days)&&r.duration_days>=1&&r.duration_days<=3650&&code(r.frame_code??null)&&code(r.entry_code??null)))throw Error('Exact Founder catalogue unavailable');
 return c;
}
const normalized=r=>r.map(({rank,coin_reward,duration_days,frame_code,entry_code})=>({rank,coin_reward,duration_days,frame_code:frame_code??null,entry_code:entry_code??null}));
export async function attachBdPkRewardDrafts({root,client,origin,actor,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true,newRequestId=()=>globalThis.crypto.randomUUID()}){
 const live=()=>root?.isConnected&&isCurrent();
 if(!lanes.has(origin)||!uuid(actor)||!live()||client?.supabaseUrl?.replace(/\/$/,'')!==origin||root.querySelector('[data-bd-pk-catalogue]'))return false;
 async function token(){
  if(!live())return null;
  const r=await client.auth.getSession(),s=r.data?.session,k=s?.access_token;
  if(r.error||!live()||s?.user?.id!==actor||typeof k!=='string'||k.split('.').length!==3)return null;
  try{const p=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return p.iss===origin+'/auth/v1'&&p.sub===actor&&p.role==='authenticated'&&p.is_anonymous!==true&&p.is_anonymous!=='true'?k:null;}
  catch{return null;}
 }
 if(!await token()||!live())return false;
 async function request(name,args){
  const k=await token();if(!k)throw Error('Verified Founder required');
  const q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required');
  const r=await q.setHeader('Authorization','Bearer '+k);
  if(r.error||await token()!==k)throw Error('Exact outcome unavailable; reload before editing');
  return r.data;
 }
 const d=root.ownerDocument,el=(t,v)=>{const x=d.createElement(t);if(v!==undefined)x.textContent=v;return x;};
 const card=el('section');card.className='card section';card.dataset.bdPkCatalogue='';
 const choice=(label,options)=>{const s=el('select');s.setAttribute('aria-label',label);
  for(const [v,t] of [['',label],...options]){const o=el('option',t);o.value=v;s.append(o);}return s;};
 const category=choice('Category',[['bd','BD Ranking'],['pk','PK Ranking']]);
 const period=choice('Period',periods.map(p=>[p,p]));
 const button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b;};
 const reload=button('Load catalogue',()=>void load()),body=el('div'),status=el('p');status.setAttribute('role','status');
 let current=null,busy=false;
 const labelInput=(label,v)=>{const l=el('label',label),input=el('input');input.value=v??'';l.append(input);return [l,input];};
 const reset=()=>{current=null;body.replaceChildren();status.textContent='';};
 category.onchange=period.onchange=reset;
 card.append(el('h4','BD and PK ranking reward drafts'),el('p','Drafts do not activate rewards. BD commission and individual PK matches use separate rules.'),category,period,reload,status,body);
 root.append(card);
 const lock=v=>{busy=v;category.disabled=period.disabled=reload.disabled=v;
  for(const control of body.querySelectorAll('input,button'))control.disabled=v||control.dataset.held==='1';};
 const read=async(c,p)=>verifyDraft(await request('load_ranking_event_rewards_v1',{p_category:c,p_period:p}),actor,c,p);
 async function load(){
  if(busy||!live()||!categories.includes(category.value)||!periods.includes(period.value))return;
  reset();lock(true);
  try{const r=await read(category.value,period.value);if(live()){current=r;render(r);}}
  catch(e){if(live())status.textContent=e.message;}finally{if(live())lock(false);}
 }
 function render(r){
  body.replaceChildren(el('p',r.published?'Published catalogue · read only in this draft editor':r.version==='0'?'Not configured':(r.rewards.length?'Unpublished draft':'No active draft rows')+' · revision '+r.version));
  const [ml,mi]=labelInput('Minimum qualifying score',r.version==='0'?'':r.minimum_source_score);
  const rows=el('div'),inputs=[];
  const addRow=(v={})=>{
   const row=el('fieldset'),title=el('legend','Rank '+(inputs.length+1));
   const values=['coin_reward','duration_days','frame_code','entry_code'].map((k,i)=>labelInput(['Coins','Duration in days','Frame code (optional)','Room Entry code (optional)'][i],v[k]));
   row.append(title,...values.map(x=>x[0]));rows.append(row);inputs.push({row,fields:values.map(x=>x[1])});
  };
  for(const v of r.rewards)addRow(v);
  if(r.published){mi.readOnly=true;for(const f of rows.querySelectorAll('input'))f.readOnly=true;body.append(ml,rows);return;}
  body.append(ml,rows,button('Add rank',()=>{if(!busy&&inputs.length<100)addRow();}),button('Remove last rank',()=>{if(!busy)inputs.pop()?.row.remove();}),
   button('Save unpublished draft',()=>void save(false)),
   ...(r.version!=='0'&&r.rewards.length>0?[button('Archive unpublished draft',()=>void save(true))]:[]));
  async function save(archive){
   if(busy||!live()||current!==r)return;
   const minimum=archive?r.minimum_source_score:mi.value.trim();
   const rewards=archive?[]:inputs.map(({fields},i)=>({rank:i+1,coin_reward:fields[0].value.trim(),duration_days:Number(fields[1].value.trim()),frame_code:fields[2].value.trim()||null,entry_code:fields[3].value.trim()||null}));
   if(!uint(minimum,i64)||(!archive&&!rewards.length)||rewards.some((x,i)=>!uint(x.coin_reward,cmax)||!/^[1-9][0-9]{0,3}$/.test(inputs[i].fields[1].value.trim())||x.duration_days>3650)){status.textContent='Enter the approved threshold, Coin amount and duration for every rank.';return;}
   if(!confirmAction(archive?'Archive this unpublished draft? The current rows are cleared; the audit history stays.':'Save this unpublished draft without activating or paying rewards?'))return;
   if(!live())return;
   const id=newRequestId();if(!uuid(id))return;lock(true);
   try{
    const before=await read(r.category,r.period);
    if(before.published||before.version!==r.version)throw Error('Catalogue changed. Reload before editing.');
    const args={p_category:r.category,p_period:r.period,p_expected_version:r.version,p_minimum_source_score:minimum,p_published:false,p_rewards:rewards,p_request_id:id};
    const saved=verifyDraft(await request('owner_save_ranking_event_rewards_v1',args),actor,r.category,r.period);
    const after=await read(r.category,r.period),matches=x=>!x.published&&BigInt(x.version)===BigInt(r.version)+1n&&x.minimum_source_score===minimum&&JSON.stringify(normalized(x.rewards))===JSON.stringify(rewards);
    if(!matches(saved)||!matches(after))throw Error('Exact readback unavailable; reload before editing');
    if(live()){current=after;render(after);status.textContent=archive?'Draft archived. No reward was issued.':'Unpublished draft saved. No reward was issued.';}
   }catch(e){if(live()){reset();status.textContent=e.message;}}
   finally{if(live())lock(false);}
  }
 }
 return true;
}

