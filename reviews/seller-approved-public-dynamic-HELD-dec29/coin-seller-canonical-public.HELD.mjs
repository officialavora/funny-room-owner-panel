import {resolvePublicPolicyPage} from './public-policy-origin.mjs?v=20261225-clean-public-root-v1';
// Public read only. No founder session, draft fetch, checkout, payment or write.
const ROOT='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_coin_seller_preview_v1';
const KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
const EXPECT=[['normal-500','normal',50000,1500],['merchant-1000','merchant',100000,1800],['merchant-2000','merchant',200000,2100],['merchant-3000','merchant',300000,2400],['merchant-5000','merchant',500000,2700],['merchant-10000','merchant',1000000,3000]];
const keys=(a,k)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===k.length&&k.every(x=>Object.hasOwn(a,x));
const epoch=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
export const TTL=30000;
export function validateSellerPreview(v,nonce,lane='production'){
 if(!keys(v,['schema','environment','nonce','policyRevision','visibilityRevision','checkedAt','coinsPerUsd','rows'])||v.schema!=='funnyroom.coin-seller.public-preview.v1'||v.environment!==lane||!['production','staging'].includes(lane)||!(/^[0-9a-f]{64}$/).test(nonce)||v.nonce!==nonce||typeof v.policyRevision!=='string'||!(/^[1-9]\d{0,18}$/).test(v.policyRevision)||BigInt(v.policyRevision)<2n||typeof v.visibilityRevision!=='string'||!(/^[1-9]\d{0,18}$/).test(v.visibilityRevision)||!epoch(v.checkedAt)||v.coinsPerUsd!==1000000||!Array.isArray(v.rows)||v.rows.length!==6)return null;
 const rows=[];for(let i=0;i<6;i++){const p=v.rows[i],[id,kind,usd,bps]=EXPECT[i];if(!keys(p,['id','kind','usdCents','bonusBps','totalCoins'])||p.id!==id||p.kind!==kind||!Number.isSafeInteger(p.usdCents)||p.usdCents<100||p.usdCents>100000000||!Number.isSafeInteger(p.bonusBps)||p.bonusBps<0||p.bonusBps>10000||v.policyRevision==='2'&&(p.usdCents!==usd||p.bonusBps!==bps)||i>0&&p.usdCents<=rows[i-1].usdCents)return null;const base=BigInt(p.usdCents)*10000n,bonus=base*BigInt(p.bonusBps)/10000n,total=base+bonus;if(p.totalCoins!==String(total))return null;rows.push(Object.freeze({id,kind,usdCents:p.usdCents,bonusBps:p.bonusBps,base:String(base),bonus:String(bonus),totalCoins:String(total)}));}
 return Object.freeze({policyRevision:v.policyRevision,visibilityRevision:v.visibilityRevision,checkedAt:v.checkedAt,rows:Object.freeze(rows)});
}
export function createSellerCache(now=()=>performance.now()){
 let last=null,deadline=0,lastClock=null,highPolicy=0n,highVisibility=0n;return {put(value,started){const t=now();if(!value||BigInt(value.policyRevision)<highPolicy||BigInt(value.visibilityRevision)<highVisibility||!Number.isFinite(t)||!Number.isFinite(started)||started<0||started>t||t-started>8000){last=null;deadline=0;return false;}last=value;deadline=started+TTL;lastClock=t;highPolicy=BigInt(value.policyRevision);highVisibility=BigInt(value.visibilityRevision);return true;},get(){const t=now();if(!Number.isFinite(t)||t<0||t>=deadline||lastClock!==null&&t<lastClock){last=null;deadline=0;lastClock=null;}else lastClock=t;return last;},clear(){last=null;deadline=0;lastClock=null;}};
}
export async function readSellerPreview(win,fetcher=win.fetch?.bind(win),clock=()=>win.performance.now()){
 if(!resolvePublicPolicyPage(win,win.document)||typeof fetcher!=='function'||!win.crypto?.getRandomValues||!win.AbortSignal?.timeout)return {kind:'invalid'};
 const nonce=Array.from(win.crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 const started=clock();if(!Number.isFinite(started)||started<0)return {kind:'invalid'};
 try{
  const endpoint=ROOT+'?p_nonce='+nonce,result=await fetcher(endpoint,{method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{apikey:KEY,Accept:'application/json'},signal:win.AbortSignal.timeout(8000)});
  const done=clock();if(!Number.isFinite(done)||done<started||done-started>8000||!result?.ok||result.redirected||result.url!==endpoint||!/^application\/json(?:\s*;|$)/i.test(result.headers?.get('content-type')||'')||Number(result.headers?.get('content-length')||0)>8192)return{kind:'invalid'};
  const raw=await result.text();if(new TextEncoder().encode(raw).length>8192||clock()-started>8000)return{kind:'invalid'};
  const value=validateSellerPreview(JSON.parse(raw),nonce);return value?{kind:'verified',value,started}:{kind:'invalid'};
 }catch(e){return e?.name==='SyntaxError'?{kind:'invalid'}:{kind:'transport'};}
}
const fmt=n=>BigInt(n).toLocaleString('en-US');
export function mountSellerPreview(doc,win,{read=()=>readSellerPreview(win),clock=()=>win.performance.now()}={}){
 const section=doc.getElementById('policy-coin-seller'),status=doc.getElementById('seller-canonical-status'),normal=doc.querySelector('[data-seller-canonical-normal]'),merchant=doc.querySelector('[data-seller-canonical-merchant]');if(!section||!status||!normal||!merchant)return;
 const permitted=()=>doc.visibilityState!=='hidden'&&!doc.documentElement.hasAttribute('data-site-checking')&&!section.hasAttribute('data-site-withheld');
 const cache=createSellerCache(clock);let serial=0,timer,expiry,stopped=false;
 const clear=msg=>{normal.replaceChildren();merchant.replaceChildren();status.textContent=msg;};
 const render=(value,cached)=>{if(!permitted()||!value){clear('Current approved seller rates are unavailable.');return;}normal.replaceChildren();merchant.replaceChildren();let j=0;for(const p of value.rows){let tr=doc.createElement('tr'),i=p.kind==='normal'?1:++j;for(const [n,t] of [[0,String(i)],[1,'$'+(p.usdCents/100).toLocaleString('en-US',{maximumFractionDigits:2})],[2,fmt(p.base)],[3,fmt(p.bonus)+' ('+(p.bonusBps/100)+'%)'],[4,fmt(p.totalCoins)]]){let td=doc.createElement(n===1?'th':'td');if(n===0)td.setAttribute('dir','ltr');if(n===1)td.setAttribute('scope','row');td.textContent=t;tr.append(td);} (p.kind==='normal'?normal:merchant).append(tr);}status.textContent=(cached?'Last verified, connection interrupted · ':'Current approved · ')+'Revision '+value.policyRevision+' · '+value.checkedAt+' · Not a checkout or payment quote.';};
 const guard=()=>{if(!permitted()){serial++;cache.clear();clear('Current approved seller rates are unavailable.');return false;}return true;};
 async function refresh(){if(stopped||!guard())return;const id=++serial;let r;try{r=await read();}catch{r={kind:'transport'};}if(stopped||id!==serial||!guard())return;if(r?.kind==='verified'&&cache.put(r.value,r.started)){render(cache.get(),false);return;}if(r?.kind==='transport'){render(cache.get(),true);return;}cache.clear();clear('Current approved seller rates are unavailable.');}
 clear('Checking current approved seller rates.');const observer=new win.MutationObserver(()=>{if(guard())void refresh();});observer.observe(section,{attributes:true,attributeFilter:['data-site-withheld']});observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-site-checking']});const visibility=()=>{if(guard())void refresh();};doc.addEventListener('visibilitychange',visibility);
 timer=win.setInterval(()=>void refresh(),15000);expiry=win.setInterval(()=>{if(!guard())return;if(!cache.get())clear('Current approved seller rates are unavailable.');},1000);void refresh();return()=>{stopped=true;serial++;cache.clear();observer.disconnect();win.clearInterval(timer);win.clearInterval(expiry);doc.removeEventListener('visibilitychange',visibility);clear('Current approved seller rates are unavailable.');};
}
if(typeof document!=='undefined')mountSellerPreview(document,window);
