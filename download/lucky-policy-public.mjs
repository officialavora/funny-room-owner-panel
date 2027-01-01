import {landingText,landingLocale} from './landing-locale.mjs?v=20261224-role-catalogue-languages-v6';
import {currentPolicyStatusCopy} from './core-reward-public.mjs?v=20270101-reward-origin-fix';
const ENDPOINT='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_lucky_policy_v1',KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
const exact=(x,ks)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k));const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
export function validateLuckyPublic(x,now=Date.now()){
 if(!exact(x,['schema','environment','observed_at','revision','enabled','win_bps','loss_bps','salary_lucky_percent','salary_normal_percent','diamond_exchange_bps'])||x.schema!==1||x.environment!=='production'||!/^([0-9a-f]{32})$/.test(x.revision)||typeof x.enabled!=='boolean'||!int(x.win_bps,0,10000)||x.loss_bps!==10000-x.win_bps||!int(x.salary_lucky_percent,0,100)||!int(x.salary_normal_percent,0,100)||!int(x.diamond_exchange_bps,1,10000))return null;
 const ts=Date.parse(x.observed_at);if(!Number.isFinite(ts)||ts>now+3000||now-ts>60000)return null;return {...x,validUntil:ts+60000};
}
const swap=(s,values)=>String(s??'').replace(/\b(?:100|90|10)\b/g,m=>Object.hasOwn(values,m)?String(values[m]):m);
export function luckyPublicCopy(snapshot,locale,now=Date.now()){
 const l=landingLocale(locale),status=currentPolicyStatusCopy(l),v=snapshot?.validUntil>now?snapshot:null;if(!v)return {chance:status.missing,count:'',hostNormal:status.missing,hostLucky:'',hostDiamond:''};
 return {chance:v.enabled?swap(landingText('rewards.luckyGiftCopy',l),{10:v.win_bps/100,90:v.loss_bps/100}):status.off,count:swap(landingText('rewards.luckyGiftCount',l),{10:v.salary_lucky_percent,100:v.salary_normal_percent}),hostNormal:swap(landingText('role.hostCounting1',l),{100:v.salary_normal_percent}),hostLucky:swap(landingText('role.hostCounting2',l),{10:v.salary_lucky_percent}),hostDiamond:swap(landingText('role.hostCounting3',l),{10:v.diamond_exchange_bps/100})};
}
export async function readLuckyPublic(win,doc,now=Date.now){
 try{const here=new URL(win.location.href),u=here.protocol==='about:'?new URL(doc.baseURI):here;if(!['https://officialavora.github.io','https://funnyroom.aquazal.com','https://funnyroom-aquazal-public.pages.dev','https://funnyroom-public-preview.pages.dev'].includes(u.origin)||!['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html'].includes(u.pathname)||u.username||u.password)return null;
 const o={method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'application/json',apikey:KEY}};if(typeof win.AbortSignal?.timeout==='function')o.signal=win.AbortSignal.timeout(8000);
 const r=await win.fetch(ENDPOINT,o);if(!r.ok||r.redirected||(r.url&&r.url!==ENDPOINT)||!/^application\/json(?:\s*;|$)/i.test(r.headers.get('content-type')??''))return null;const raw=await r.text();return raw.length<4096?validateLuckyPublic(JSON.parse(raw),now()):null;
 }catch{return null;}
}
export function mountLuckyPublic(doc,win,{read=readLuckyPublic,now=Date.now}={}){
 const keys={chance:'lucky-gift-current',count:'lucky-gift-salary-current',hostNormal:'host-normal-count-current',hostLucky:'host-lucky-count-current',hostDiamond:'host-diamond-current'};const nodes=Object.fromEntries(Object.entries(keys).map(([k,id])=>[k,doc.getElementById(id)]));if(Object.values(nodes).some(x=>!x))return false;
 let snapshot=null,serial=0,timer=null,expiry=null,loading=false;const active=()=>doc.visibilityState!=='hidden'&&['#policy-all','#policy-host','#policy-reward-lucky-gift'].includes(win.location.hash);
 const render=()=>{const l=landingLocale(doc.documentElement.lang),v=luckyPublicCopy(snapshot,l,now());if(loading&&!snapshot){v.chance=currentPolicyStatusCopy(l).checking;v.hostNormal=v.chance;}for(const [k,n] of Object.entries(nodes)){n.textContent=v[k];n.hidden=!v[k];}};
 function stop(){if(timer!==null)win.clearTimeout(timer);if(expiry!==null)win.clearTimeout(expiry);timer=expiry=null;}
 async function visit(){stop();const id=++serial;if(!active()){snapshot=null;loading=false;render();return;}loading=true;render();const v=await read(win,doc,now);if(id!==serial||!active())return;snapshot=v;loading=false;render();if(v)expiry=win.setTimeout(render,Math.max(0,v.validUntil-now()+1));timer=win.setTimeout(visit,30000);}
 doc.getElementById('policy-language')?.addEventListener('change',()=>win.setTimeout(render,0));win.addEventListener('hashchange',visit);doc.addEventListener('visibilitychange',visit);visit();return true;
}
if(typeof document!=='undefined')mountLuckyPublic(document,window);
