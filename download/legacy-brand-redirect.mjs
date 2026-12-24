// Migration for real browser visits ONLY. Native policy readers inject <base> before scripts and must keep HTTP 200.
const legacy='https://officialavora.github.io',brand='https://funnyroom.aquazal.com',root='/funny-room-owner-panel/download/';
export const DEFAULT_PUBLIC_REWARDS_HASH='#policy-room-rewards';
const publicOrigins=new Set([legacy,brand,'https://funnyroom-aquazal-public.pages.dev','https://funnyroom-public-preview.pages.dev']);
const langs=new Set('en hi ar ur bn ru id ne tr es fr ja fil pa ml bho ta as gu te mai mr kn or fa kok sw sd zh doi pt ko it nl pl sv da nb ms th vi de fi el ro he uk cs'.split(' '));
const anchors=new Set(('#download #policies #policy-rewards #invite #policy-app-rules #policy-host #policy-agency #policy-bd #policy-bdm #policy-admin #policy-super-admin #policy-coin-seller #policy-tips #policy-all #policy-room-rewards #policy-reward-welcome #policy-reward-check-in #policy-reward-tasks #policy-reward-gifts #policy-reward-cashback #policy-reward-lucky-gift #policy-reward-svip #policy-reward-recharge #policy-reward-invite #policy-reward-birthday #policy-reward-ranking #policy-reward-spin #policy-reward-rocket #policy-reward-weekly-star #policy-reward-family #policy-reward-cp #policy-reward-agency #policy-reward-bd #policy-reward-pk #policy-reward-game #policy-reward-follow #policy-reward-festival #policy-cd #policy-cs-leader #policy-cs #policy-event-manager').split(' '));
// Exact historical public release tokens only; discard them after migration.
const historicalVersions=new Set(["20261223-core-current-v1","20261223-role-catalogue-languages-v3","20261223-role-catalogue-languages-v4","20261223-role-catalogue-urdu-v2","20261223-row-v2","20261224-agency-top10-v4","20261224-approved-plans-v1","20261224-bd-pk-svip-v6","20261224-family-shares-v5","20261224-mobile-readable-v3","20261224-rank-publication-v2","20261224-role-catalogue-languages-v5","20261224-role-catalogue-languages-v6","20261224-single-ranking-reward-v2","20261224-star-prize-v8","20261224-svip-1percent-plan-v3","20261224-svip-reward-only-v2"]);
export const safeLanguage=x=>typeof x==='string'&&langs.has(x)?x:null;
export const safePublicHash=x=>typeof x==='string'&&(x===''||anchors.has(x));
export function safePublicQuery(search='',savedLanguage){
 if(typeof search!=='string'||search.length>512||(search&&!search.startsWith('?'))||/[\s\\]/.test(search))return null;
 const p=new URLSearchParams(),seen=new Set();let invite=false;
 for(const field of (search?search.slice(1).split('&'):[])){
  const i=field.indexOf('=');if(i<0)return null;
  let key,value;try{key=decodeURIComponent(field.slice(0,i));value=decodeURIComponent(field.slice(i+1));}catch{return null;}
  if(seen.has(key))return null;seen.add(key);
  if(key==='lang'){if(!safeLanguage(value))return null;}
  else if(key==='ref'){if(invite||!(/^[a-fA-F0-9]{10}$/.test(value)))return null;invite=true;value=value.toUpperCase();}
  else if(key==='room'){if(invite||!(/^[1-9][0-9]{0,14}$/.test(value)))return null;invite=true;}
  else if(key==='v'){if(!historicalVersions.has(value))return null;continue;}
  else return null;
  p.set(key,value);
 }
 if(!p.has('lang')&&safeLanguage(savedLanguage))p.set('lang',savedLanguage);
 return {query:p.size?'?'+p.toString():'',invite};
}
export function browserBrandDestination({href,topLevel,hasBase,savedLanguage}){
 if(topLevel!==true||hasBase!==false||typeof href!=='string'||href.length>1024||/[\s\\]/.test(href))return null;
 let u;try{u=new URL(href);}catch{return null;}
 if(u.origin!==legacy||u.username||u.password||!([root,root+'index.html',root+'invite/',root+'invite/index.html'].includes(u.pathname)))return null;
 if(!safePublicHash(u.hash))return null;
 const data=safePublicQuery(u.search,savedLanguage);if(!data)return null;
 let hash=u.hash;
 if(u.pathname===root+'invite/'||u.pathname===root+'invite/index.html'||data.invite){if(hash&&hash!=='#invite')return null;hash='#invite';}
 return brand+root+data.query+(hash||DEFAULT_PUBLIC_REWARDS_HASH);
}
// Only the first direct real public-browser entry gets a default; close/reopen hashes are never overridden.
export function initialPublicRewardsHash({href,topLevel,hasBase}){
 if(topLevel!==true||hasBase!==false||typeof href!=='string'||href.length>1024||/[\s\\]/.test(href))return null;
 let u;try{u=new URL(href);}catch{return null;}
 if(!publicOrigins.has(u.origin)||u.username||u.password||![root,root+'index.html'].includes(u.pathname)||u.hash)return null;
 const data=safePublicQuery(u.search);return data&&!data.invite?DEFAULT_PUBLIC_REWARDS_HASH:null;
}
export function redirectLegacyBrowser(win,doc){
 if(!win||!doc||win.top!==win.self||typeof doc.querySelector!=='function'||doc.querySelector('base')!==null)return false;
 let savedLanguage;try{savedLanguage=win.localStorage?.getItem('funny-room.public-policy-document-language.v1');}catch{}
 const to=browserBrandDestination({href:win.location?.href,topLevel:true,hasBase:false,savedLanguage});
 if(!to||typeof win.location?.replace!=='function')return false;
 win.location.replace(to);return true;
}
export const legacyBrandRedirectStarted=typeof window!=='undefined'&&typeof document!=='undefined'?redirectLegacyBrowser(window,document):false;
