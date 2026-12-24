import {COUNTRIES,validateCurrencyPolicy,calculateCurrency} from './country-currency-model.mjs?v=1';
const URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_country_currency_display_v1';
const KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ';
export async function readCurrencyPolicy(fetcher=fetch){const r=await fetcher(URL,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Unavailable');return r.json();}
export function mountCountryCurrency(doc,read=readCurrencyPolicy){
 const button=doc.getElementById('country-currency-toggle'),root=doc.getElementById('country-currency-panel'),topic=doc.getElementById('policy-coin-seller');if(!button||!root||!topic)return;
 const sel=root.querySelector('select'),input=root.querySelector('input'),output=root.querySelector('[data-currency-output]'),status=root.querySelector('[data-currency-status]');
 let policy=null,serial=0,shown=false;
 for(const [name,code] of COUNTRIES){const option=doc.createElement('option');option.value=code;option.textContent=name+' · '+code;sel.append(option);}
 sel.value='USD';input.value='100';
 const permitted=()=>!topic.hasAttribute('data-site-withheld')&&!doc.documentElement.hasAttribute('data-site-checking');
 const close=()=>{shown=false;root.hidden=true;button.setAttribute('aria-expanded','false')};
 const fmt=x=>new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(x);
 const render=()=>{output.replaceChildren();if(!policy||!permitted())return;const r=calculateCurrency(policy,sel.value,input.value);if(!r){status.textContent='Enter a USD amount from 0 to 1,000,000 with up to two decimal places.';return;}const c=sel.value;status.textContent='Owner-published reference rates · '+policy.rate_date+' · Estimates only, not a payment quote.';
 const add=(label,value)=>{const row=doc.createElement('div');const k=doc.createElement('span');k.textContent=label;const v=doc.createElement('strong');v.textContent=value;row.append(k,v);output.append(row);};
 add('1 USD',fmt(r.rate)+' '+c);add('Local currency',fmt(r.local)+' '+c);add('Base Coins',fmt(r.coins));add('Base price / 1,000,000 Coins',fmt(r.basePerMillion)+' '+c);add('Indicative selling price / 1,000,000 Coins ('+policy.markup_bps/100+'% markup)',fmt(r.retailPerMillion)+' '+c);
 add('Official Withdrawal · '+(policy.official.enabled?'ON':'OFF')+' · minimum $'+fmt(policy.official.minimum_minor/100)+' · fee '+policy.official.fee_bps/100+'%',r.officialEligible?fmt(r.officialNet)+' '+c+' (estimate)':'Outside allowed amount');
 if(r.officialEligible)add('Official fee estimate',fmt(r.officialFee)+' '+c);
 add('Merchant USD-to-Coin · '+(policy.merchant.enabled?'ON':'OFF')+' · minimum $'+fmt(policy.merchant.minimum_minor/100)+' · fee '+policy.merchant.fee_bps/100+'%',r.merchantEligible?fmt(r.merchantCoins)+' Coins (estimate)':'Outside allowed amount');
 };
 async function refresh(){const id=++serial;try{const raw=await read();if(id!==serial)return;policy=validateCurrencyPolicy(raw);if(!policy?.enabled||!permitted()){button.hidden=true;close();return;}button.hidden=false;render();}catch{if(id===serial){policy=null;button.hidden=true;close();output.replaceChildren();status.textContent='Currency rates unavailable.';}}}
 button.addEventListener('click',()=>{if(!policy?.enabled||!permitted())return;if(shown){close();return;}shown=true;root.hidden=false;button.setAttribute('aria-expanded','true');render();sel.focus();void refresh();});
 sel.addEventListener('change',render);input.addEventListener('input',render);
 const observer=new MutationObserver(()=>{if(!permitted()){button.hidden=true;close();}else void refresh();});observer.observe(topic,{attributes:true,attributeFilter:['data-site-withheld']});observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-site-checking']});
 void refresh();const timer=setInterval(()=>{if(doc.visibilityState!=='hidden')void refresh();},60000);doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='visible')void refresh();});return ()=>{observer.disconnect();clearInterval(timer);};
}
if(typeof document!=='undefined')mountCountryCurrency(document);
