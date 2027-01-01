import {parseRankPublication,currentRankPublication,publishedRankPeriods} from './rank-publication-contract.mjs?v=20261224-rank-publication-v2';
import {rankingLabel,rankingPeriodLabel,rankingDetailSafetyCopy} from './ranking-labels.mjs?v=20261224-rank-publication-v2';
import {landingText} from './landing-locale.mjs?v=20261224-role-catalogue-languages-v6';
import {currentPolicyStatusCopy} from './core-reward-public.mjs?v=20270101-reward-origin-fix';
const RPC='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_rank_publication_v1',KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
const linked={wealth:'policy-reward-cashback',charm:'policy-reward-gifts',lucky:'policy-reward-lucky-gift',recharge:'policy-reward-ranking',games:'policy-reward-game',pk:'policy-reward-pk'};
async function read(win){const u=new URL(win.location.href);if(!['https://officialavora.github.io','https://funnyroom.aquazal.com','https://funnyroom-aquazal-public.pages.dev','https://funnyroom-public-preview.pages.dev'].includes(u.origin)||!['/funny-room-owner-panel/download/','/funny-room-owner-panel/download/index.html'].includes(u.pathname))return null;const r=await win.fetch(RPC,{method:'GET',headers:{Accept:'application/json',apikey:KEY},credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:win.AbortSignal?.timeout?.(8000)});if(!r.ok||r.redirected||(r.url&&r.url!==RPC))return null;return await r.json()}
export function mountRankPublication(doc,win,{readCurrent=read,now=Date.now}={}){
 const details={pk:doc.getElementById('pk-ranking-publication-status'),games:doc.getElementById('game-ranking-publication-status')};
 const root=doc.getElementById('rank-publication-current'),bd=doc.getElementById('bd-ranking-publication-status');if(!root||!bd)return false;let current=null,timer=null,serial=0,loading=false;
 const label=()=>doc.documentElement.lang||'en';const translate=k=>landingText(k,label())??landingText(k,'en');
 const shown=id=>{const x=doc.getElementById(id);return Boolean(x&&!doc.documentElement.hasAttribute('data-site-checking')&&!x.hasAttribute('data-site-withheld'))};
 const copy=(state,k,at)=>state==='unknown'?currentPolicyStatusCopy(label()).missing:state==='off'?currentPolicyStatusCopy(label()).off:state==='published'?(k==='bd'?translate('rewardCard.reward-bd'):translate('rewardCard.reward-birthday'))+' · '+publishedRankPeriods(current,k,at).map(p=>rankingPeriodLabel(label(),p)).join(' / '):translate('rewardCard.reward-pk');
 const status=(state,k,at)=>loading?currentPolicyStatusCopy(label()).checking:copy(state,k,at);
 function render(){
  const lang=label(),at=now();root.replaceChildren();
  if(shown('policy-reward-gifts')){
   const title=doc.createElement('h5');title.textContent=translate('rewards.rankingRelatedLabel');root.append(title);
   for(const k of Object.keys(linked)){
    const state=currentRankPublication(current,k,at);if(!shown(linked[k])||state==='withheld')continue;
    const p=doc.createElement('p');p.className='policy-copy';p.textContent=rankingLabel(lang,k)+' · '+status(state,k,at);root.append(p);
   }
  }
  const bdState=currentRankPublication(current,'bd',at);bd.textContent=shown('policy-reward-bd')&&bdState!=='withheld'?status(bdState,'bd',at):'';
  for(const [k,el] of Object.entries(details)){
   if(!el)continue;const state=currentRankPublication(current,k,at);
   el.textContent=shown(linked[k])&&state!=='withheld'?status(state,k,at):'';
   const safety=doc.getElementById(k==='pk'?'pk-ranking-safety':'game-ranking-safety');
   if(safety)safety.textContent=rankingDetailSafetyCopy(lang,k==='pk'?'pk':'game');
  }
 }
 const relevant=()=>['#policy-reward-gifts','#policy-reward-bd','#policy-reward-pk','#policy-reward-game','#policy-all'].includes(win.location.hash);
 async function refresh(){const id=++serial;clearTimeout(timer);current=null;loading=relevant();render();if(!loading)return;try{const v=await readCurrent(win);if(id!==serial)return;current=parseRankPublication(v,now());}catch{}if(id!==serial)return;loading=false;render();timer=win.setTimeout(refresh,30000)}
 win.addEventListener('hashchange',refresh);doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState!=='hidden')void refresh();});
 if(win.MutationObserver){const locale=new win.MutationObserver(render);locale.observe(doc.documentElement,{attributes:true,attributeFilter:['lang','data-site-checking']});const visibility=new win.MutationObserver(render);for(const id of [...new Set([...Object.values(linked),'policy-reward-bd'])]){const x=doc.getElementById(id);if(x)visibility.observe(x,{attributes:true,attributeFilter:['data-site-withheld']});}}void refresh();return true;
}
if(typeof document!=='undefined')mountRankPublication(document,window);
