// Migration for real browser visits ONLY. Native policy readers inject <base> before scripts and must keep HTTP 200.
const legacy='https://officialavora.github.io',brand='https://funnyroom.aquazal.com',root='/funny-room-owner-panel/download/';
const langs=new Set('en hi ar ur bn ru id ne tr es fr ja fil pa ml bho ta as gu te mai mr kn or fa kok sw sd zh doi pt ko it nl pl sv da nb ms th vi de fi el ro he uk cs'.split(' '));
const anchors=new Set(('#download #policies #policy-rewards #invite #policy-app-rules #policy-host #policy-agency #policy-bd #policy-bdm #policy-admin #policy-super-admin #policy-coin-seller #policy-tips #policy-all #policy-room-rewards #policy-reward-welcome #policy-reward-check-in #policy-reward-tasks #policy-reward-gifts #policy-reward-cashback #policy-reward-lucky-gift #policy-reward-svip #policy-reward-recharge #policy-reward-invite #policy-reward-birthday #policy-reward-ranking #policy-reward-spin #policy-reward-rocket #policy-reward-weekly-star #policy-reward-family #policy-reward-cp #policy-reward-agency #policy-reward-bd #policy-reward-pk #policy-reward-game #policy-reward-follow #policy-reward-festival #policy-cd #policy-cs-leader #policy-cs #policy-event-manager').split(' '));
export const safeLanguage=x=>typeof x==='string'&&langs.has(x)?x:null;
export function browserBrandDestination({href,topLevel,hasBase,savedLanguage}){
 if(topLevel!==true||hasBase!==false||typeof href!=='string'||href.length>1024||/[\s\\]/.test(href))return null;
 let u;try{u=new URL(href);}catch{return null;}
 if(u.origin!==legacy||u.username||u.password||!([root,root+'invite/'].includes(u.pathname)))return null;
 if(u.hash&&!anchors.has(u.hash))return null;
 const p=new URLSearchParams(),seen=new Set();let invite=false;
 for(const field of (u.search?u.search.slice(1).split('&'):[])){
  const i=field.indexOf('=');if(i<0)return null;
  let key,value;try{key=decodeURIComponent(field.slice(0,i));value=decodeURIComponent(field.slice(i+1));}catch{return null;}
  if(seen.has(key))return null;seen.add(key);
  if(key==='lang'){if(!safeLanguage(value))return null;}
  else if(key==='ref'){if(invite||!(/^[a-fA-F0-9]{10}$/.test(value)))return null;invite=true;value=value.toUpperCase();}
  else if(key==='room'){if(invite||!(/^[1-9][0-9]{0,14}$/.test(value)))return null;invite=true;}
  else return null;
  p.set(key,value);
 }
 if(!p.has('lang')&&safeLanguage(savedLanguage))p.set('lang',savedLanguage);
 let hash=u.hash;
 if(u.pathname===root+'invite/'||invite){if(hash&&hash!=='#invite')return null;hash='#invite';}
 return brand+root+(p.size?'?'+p.toString():'')+hash;
}
export function redirectLegacyBrowser(win,doc){
 if(!win||!doc||win.top!==win.self||typeof doc.querySelector!=='function'||doc.querySelector('base')!==null)return false;
 let savedLanguage;try{savedLanguage=win.localStorage?.getItem('funny-room.public-policy-document-language.v1');}catch{}
 const to=browserBrandDestination({href:win.location?.href,topLevel:true,hasBase:false,savedLanguage});
 if(!to||typeof win.location?.replace!=='function')return false;
 win.location.replace(to);return true;
}
export const legacyBrandRedirectStarted=typeof window!=='undefined'&&typeof document!=='undefined'?redirectLegacyBrowser(window,document):false;
