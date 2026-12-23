const urTexts={"top":"ٹاپ {top} CP جوڑیاں۔","eligible":"اہل CP جوڑیاں۔","pairFixed":"{topText} ہر جوڑی کے لیے مقررہ مجموعی کوائن انعام دونوں پارٹنرز میں برابر تقسیم ہوتا ہے۔ اصل رینک اور جوڑی کے درمیان اہل گفٹس کے کوائن انعام کا تعین کرتے ہیں۔ {fallback} {min} کوائن سے کم پر انعام نہیں۔ VIP، بیج، فریم اور انٹری اصل رینک پر مبنی رہیں گے۔","fallbackYes":"رینک کا ہدف پورا نہ ہو تو نیچے کا سب سے بلند اہل انعامی درجہ لاگو ہوگا۔","fallbackNo":"رینک کا ہدف پورا نہ ہو تو کوئی کوائن انعام نہیں ملے گا۔","retain":" موجودہ مدت کا اہل اسکور محفوظ ہے اور اسی انعامی ٹیبل کے تحت شمار ہوگا۔","split":" صرف تبدیلی کے اس ہفتے میں: تبدیلی سے پہلے کے اہل گفٹس کا پرانا فیصدی کوائن انعام برقرار ہے؛ نئے اہل گفٹس اس مقررہ ٹیبل کے تحت الگ گنے جاتے ہیں۔ اصل رینک کے کاسمیٹک انعامات صرف ایک بار ملیں گے۔","fixed":"{topText} رینک کے مطابق فی پارٹنر مقررہ کوائن انعام۔ زیادہ سے زیادہ {cap} کوائن فی پارٹنر۔","zero":"{topText} اس وقت کوئی مثبت کوائن انعام مقرر نہیں۔","single":"{topText} جوڑی کے درمیان اہل گفٹس کے {min}{short} کوائن سے کم پر کوائن انعام صفر ہے۔ اس درجے سے جوڑی کی مجموعی رقم کا {pair} برابر تقسیم ہوگا (فی پارٹنر {each})۔ مثال: {min} → {example} کوائن ہر پارٹنر کو۔ زیادہ سے زیادہ {cap} کوائن فی پارٹنر۔","multi":"{topText} جوڑی کے درمیان اہل گفٹس کے {min}{short} کوائن سے کم پر کوئی انعام نہیں۔ سب سے بلند اہل درجے کی شرح مجموعی رقم پر لاگو ہوکر برابر تقسیم ہوتی ہے۔ زیادہ سے زیادہ {cap} کوائن فی پارٹنر۔"};
const U=(key,params={})=>urTexts[key].replace(/\{([A-Za-z]+)\}/g,(_,k)=>String(params[k]??''));
const ORIGIN='https://officialavora.github.io',PATH='/funny-room-owner-panel/download/';
export const CP_REWARD_URL='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_cp_reward_public_v1';
const PUBLIC_KEY='sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ',MAX_AGE=60000;
const keys=['schema','environment','checked_at','state','mode','winner_limit','minimum_coin_score','cap_per_partner','slabs','rank_rewards'];
const pairKeys=[...keys,'fixed_pair_bands','fallback_mode','effective_from','period_start','period_end','existing_score_treatment'];
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const whole=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const coin=(v,max=9000000000000000n)=>typeof v==='string'&&/^(0|[1-9]\d{0,15})$/.test(v)&&BigInt(v)<=max;
const money=v=>BigInt(v).toLocaleString('en-US'),pct=(n,d)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:d===200?3:2}).format(n/d)+'%';
export function validateCPReward(v,now=Date.now()){
 const pairFixed=v?.mode==='fixed_pair_coins';
 if(!exact(v,pairFixed?pairKeys:keys)||v.schema!=='funnyroom.cp-reward.public.v1'||v.environment!=='production'||!['active','off','unavailable'].includes(v.state)||!Array.isArray(v.slabs)||!Array.isArray(v.rank_rewards))return null;
 const t=Date.parse(v.checked_at);if(!Number.isFinite(t)||t>now+3000||now-t>MAX_AGE)return null;
 if(v.state!=='active')return v.mode===null&&v.winner_limit===null&&v.minimum_coin_score===null&&v.cap_per_partner===null&&v.slabs.length===0&&v.rank_rewards.length===0?Object.freeze({...v}):null;
 if(!['percentage','fixed_coins','fixed_pair_coins'].includes(v.mode)||!whole(v.winner_limit,0,1000)||v.cap_per_partner!=='1000000000'||v.rank_rewards.length>1000||v.slabs.length>100)return null;
 const fixed=v.mode==='fixed_coins';
 if(fixed&&(v.slabs.length!==0||v.minimum_coin_score!==null))return null;
 if(pairFixed){
  if(v.slabs.length!==0||!whole(v.winner_limit,1,100)||!Array.isArray(v.fixed_pair_bands)||v.fixed_pair_bands.length<1||v.fixed_pair_bands.length>100||!['zero','lower_qualified'].includes(v.fallback_mode)||!['next_boundary','zero_score','retain_score_new_fixed','split_existing_score','continued'].includes(v.existing_score_treatment))return null;
  const ef=Date.parse(v.effective_from),ps=Date.parse(v.period_start),pe=Date.parse(v.period_end);
  if(![ef,ps,pe].every(Number.isFinite)||ef>t||ps>t||pe<=t||ef>=pe||v.existing_score_treatment==='continued'&&ef>=ps||v.existing_score_treatment!=='continued'&&ef<ps)return null;
  let end=0,lastScore=null,lastReward=null;
  for(const r of v.fixed_pair_bands){
   if(!exact(r,['rank_min','rank_max','threshold_coins','pair_reward_coins','coin_reward_per_partner'])||r.rank_min!==end+1||!whole(r.rank_max,r.rank_min,v.winner_limit)||!coin(r.threshold_coins)||BigInt(r.threshold_coins)<=0n||!coin(r.pair_reward_coins,2000000000n)||!coin(r.coin_reward_per_partner,1000000000n)||BigInt(r.pair_reward_coins)!==BigInt(r.coin_reward_per_partner)*2n||lastScore!==null&&BigInt(r.threshold_coins)>lastScore||lastReward!==null&&BigInt(r.pair_reward_coins)>lastReward)return null;
   end=r.rank_max;lastScore=BigInt(r.threshold_coins);lastReward=BigInt(r.pair_reward_coins);
  }
  if(end!==v.winner_limit||v.minimum_coin_score!==lastScore.toString())return null;
 }
 if(!fixed&&!pairFixed){for(let i=0;i<v.slabs.length;i++){const r=v.slabs[i];if(!exact(r,['threshold_coins','pair_basis_points'])||!coin(r.threshold_coins)||!whole(r.pair_basis_points,0,10000)||i>0&&BigInt(r.threshold_coins)<=BigInt(v.slabs[i-1].threshold_coins))return null;}const min=v.slabs.find(r=>r.pair_basis_points>0)?.threshold_coins??null;if(v.minimum_coin_score!==min)return null;}
 const rankKeys=['rank_min','rank_max','vip_points','badge_days','frame_days','entry_days'];
 for(let i=0;i<v.rank_rewards.length;i++){const r=v.rank_rewards[i];if(!exact(r,fixed?[...rankKeys,'coin_reward_per_partner']:rankKeys)||!whole(r.rank_min,1,1000)||!whole(r.rank_max,r.rank_min,1000)||v.winner_limit>0&&r.rank_max>v.winner_limit||i>0&&r.rank_min<=v.rank_rewards[i-1].rank_max||!whole(r.vip_points,0,1000000000)||![r.badge_days,r.frame_days,r.entry_days].every(n=>whole(n,0,3650))||fixed&&!coin(r.coin_reward_per_partner,1000000000n))return null;}
 if(pairFixed){let end=0;for(const r of v.rank_rewards){if(r.rank_min!==end+1)return null;end=r.rank_max;}if(end!==v.winner_limit)return null;}
 return Object.freeze({...v,slabs:Object.freeze(v.slabs.map(r=>Object.freeze({...r}))),rank_rewards:Object.freeze(v.rank_rewards.map(r=>Object.freeze({...r}))),...(pairFixed?{fixed_pair_bands:Object.freeze(v.fixed_pair_bands.map(r=>Object.freeze({...r})))}:{})});
}
const locale=l=>l==='hi'||l==='ar'||l==='ur'?l:'en';
const w={en:{checking:'Checking current CP rewards…',missing:'Current CP rewards could not be verified.',off:'CP rewards are currently off.',rank:'Rank',vip:'VIP points',badgeFrame:'Badge / frame',entry:'Entry effect',none:'None',days:' days',fixed:'Coin Reward per partner',caption:'Rank rewards per partner',min:'Eligible pair Coins',pair:'Pair reward',each:'Per partner',slabCaption:'Coin Reward thresholds'},hi:{checking:'मौजूदा CP रिवॉर्ड जाँचे जा रहे हैं…',missing:'मौजूदा CP रिवॉर्ड सत्यापित नहीं हो सके।',off:'CP रिवॉर्ड अभी बंद हैं।',rank:'रैंक',vip:'VIP पॉइंट',badgeFrame:'बैज / फ़्रेम',entry:'एंट्री इफ़ेक्ट',none:'नहीं',days:' दिन',fixed:'प्रति पार्टनर कॉइन रिवॉर्ड',caption:'प्रति पार्टनर रैंक रिवॉर्ड',min:'पात्र जोड़ी के कॉइन',pair:'जोड़ी का रिवॉर्ड',each:'प्रति पार्टनर',slabCaption:'कॉइन रिवॉर्ड पात्रता स्तर'},ar:{checking:'جارٍ التحقق من مكافآت CP الحالية…',missing:'تعذّر التحقق من مكافآت CP الحالية.',off:'مكافآت CP متوقفة حاليًا.',rank:'الترتيب',vip:'نقاط VIP',badgeFrame:'الشارة / الإطار',entry:'تأثير الدخول',none:'لا يوجد',days:' أيام',fixed:'مكافأة العملات لكل شريك',caption:'مكافآت الترتيب لكل شريك',min:'عملات الزوج المؤهلة',pair:'مكافأة الزوج',each:'لكل شريك',slabCaption:'شرائح مكافآت العملات'},ur:{"checking":"موجودہ CP انعامات کی جانچ ہو رہی ہے…","missing":"موجودہ CP انعامات کی تصدیق نہیں ہو سکی۔","off":"CP انعامات فی الحال بند ہیں۔","rank":"رینک","vip":"VIP پوائنٹس","badgeFrame":"بیج / فریم","entry":"داخلے کا ایفیکٹ","none":"نہیں","days":" دن","fixed":"فی پارٹنر کوائن انعام","caption":"فی پارٹنر رینک انعامات","min":"اہل جوڑی کے کوائن","pair":"جوڑی کا انعام","each":"فی پارٹنر","slabCaption":"کوائن انعام کی اہلیتی حدود"}};
function grouped(rows,fixed){const out=[];const fields=fixed?['vip_points','badge_days','frame_days','entry_days','coin_reward_per_partner']:['vip_points','badge_days','frame_days','entry_days'];for(const r of rows){const last=out[out.length-1];if(last&&last.rank_max+1===r.rank_min&&fields.every(k=>last[k]===r[k]))last.rank_max=r.rank_max;else out.push({...r});}return out;}
export function cpRewardView(value,language='en',now=Date.now()){
 const l=locale(language),t=w[l],v=validateCPReward(value,now);if(!v||v.state==='unavailable')return {summary:t.missing,rank:null,slabs:null};if(v.state==='off')return {summary:t.off,rank:null,slabs:null};
 const fixed=v.mode==='fixed_coins',pairFixed=v.mode==='fixed_pair_coins',top=v.winner_limit,cap=money(v.cap_per_partner),p=v.slabs.filter(x=>x.pair_basis_points>0);let summary,slabs=null;
 const topText=l==='ur'?(top?U('top',{top}):U('eligible')):l==='en'?(top?'Top '+top+' CP pairs.':'Eligible CP pairs.'):l==='hi'?(top?'शीर्ष '+top+' CP जोड़ियाँ।':'पात्र CP जोड़ियाँ।'):(top?'أفضل '+top+' أزواج CP.':'أزواج CP المؤهلون.');
 if(pairFixed){
  const fallback=v.fallback_mode==='lower_qualified';
  const min=money(v.minimum_coin_score);
  summary=l==='ur'?U('pairFixed',{topText,min,fallback:U(fallback?'fallbackYes':'fallbackNo')}):l==='en'?topText+' Fixed total Coin Reward for each pair, split equally. Both actual rank and eligible exchanged gift Coins determine the reward. '+(fallback?'If the rank target is not met, the highest qualifying lower reward tier applies.':'If the rank target is not met, no Coin Reward applies.')+' No Coin Reward below '+min+' Coins. VIP, badge, frame and Entry remain based on actual rank.':
  l==='hi'?topText+' हर जोड़ी का तय कुल कॉइन रिवॉर्ड दोनों पार्टनर में बराबर बँटेगा। वास्तविक रैंक और जोड़ी के बीच पात्र गिफ्ट कॉइन से रिवॉर्ड तय होगा। '+(fallback?'रैंक का लक्ष्य पूरा न हो तो नीचे का सबसे ऊँचा पात्र रिवॉर्ड स्तर मिलेगा।':'रैंक का लक्ष्य पूरा न हो तो कॉइन रिवॉर्ड नहीं मिलेगा।')+' '+min+' कॉइन से कम पर कॉइन रिवॉर्ड नहीं। VIP, बैज, फ़्रेम और एंट्री वास्तविक रैंक के अनुसार रहेंगे।':
  topText+' مكافأة عملات ثابتة إجمالية لكل زوج تُقسّم بالتساوي. يعتمد الاستحقاق على الترتيب الفعلي وعملات الهدايا المؤهلة المتبادلة. '+(fallback?'إذا لم يتحقق هدف الترتيب، تُطبّق أعلى شريحة مكافأة أدنى مؤهلة.':'إذا لم يتحقق هدف الترتيب، فلا تُمنح مكافأة عملات.')+' لا مكافأة عملات تحت '+min+' عملة. تبقى نقاط VIP والشارة والإطار والدخول بحسب الترتيب الفعلي.';
  if(v.existing_score_treatment==='retain_score_new_fixed')summary+=l==='ur'?U('retain'):l==='en'?' Existing eligible score in the current period is retained under this reward table.':l==='hi'?' मौजूदा अवधि का पात्र स्कोर सुरक्षित है और इसी रिवॉर्ड टेबल से गिना जाएगा।':' يُحتفظ بالنقاط المؤهلة للفترة الحالية وتُحتسب وفق جدول المكافآت هذا.';
  if(v.existing_score_treatment==='split_existing_score')summary+=l==='ur'?U('split'):l==='en'?' For this transition week only: eligible gifts before the change retain their old percentage Coin Reward; new eligible gifts count toward this fixed table separately. Actual-rank cosmetics are granted only once.':l==='hi'?' केवल इस बदलाव वाले सप्ताह में: बदलाव से पहले के पात्र गिफ्ट का पुराना प्रतिशत कॉइन रिवॉर्ड सुरक्षित है; नए पात्र गिफ्ट इस तय टेबल में अलग से गिने जाएँगे। वास्तविक रैंक की कॉस्मेटिक रिवॉर्ड एक बार मिलेगी।':' خلال أسبوع الانتقال فقط: تحتفظ الهدايا المؤهلة السابقة للتغيير بمكافأة النسبة القديمة، وتُحتسب الهدايا المؤهلة الجديدة ضمن الجدول الثابت بشكل منفصل. تُمنح الزينة حسب الترتيب الفعلي مرة واحدة فقط.';
  slabs={caption:t.slabCaption,headers:[t.rank,t.min,t.pair,t.each],rows:v.fixed_pair_bands.map(r=>[r.rank_min===r.rank_max?String(r.rank_min):r.rank_min+'–'+r.rank_max,money(r.threshold_coins),money(r.pair_reward_coins),money(r.coin_reward_per_partner)])};
 }
 else if(fixed)summary=l==='ur'?U('fixed',{topText,cap}):l==='en'?topText+' Fixed Coin Reward per partner by rank. Maximum '+cap+' Coins per partner.':l==='hi'?topText+' रैंक के अनुसार प्रति पार्टनर तय कॉइन रिवॉर्ड। अधिकतम '+cap+' कॉइन प्रति पार्टनर।':topText+' مكافأة عملات ثابتة لكل شريك حسب الترتيب. الحد الأقصى '+cap+' عملة لكل شريك.';
 else if(!p.length)summary=l==='ur'?U('zero',{topText}):l==='en'?topText+' No positive Coin Reward is currently configured.':l==='hi'?topText+' अभी सकारात्मक कॉइन रिवॉर्ड कॉन्फ़िगर नहीं है।':topText+' لا توجد مكافأة عملات إيجابية مهيأة حاليًا.';
 else{
  const min=money(v.minimum_coin_score),short=v.minimum_coin_score==='10000000'?' (10M)':'',single=v.slabs.length===1;
  if(single){const b=p[0],pair=pct(b.pair_basis_points,100),each=pct(b.pair_basis_points,200),example=money((BigInt(b.threshold_coins)*BigInt(b.pair_basis_points)/20000n)>BigInt(v.cap_per_partner)?BigInt(v.cap_per_partner):BigInt(b.threshold_coins)*BigInt(b.pair_basis_points)/20000n);
   summary=l==='ur'?U('single',{topText,min,short,pair,each,example,cap}):l==='en'?topText+' Coin Reward: zero below '+min+short+' eligible gift Coins exchanged by the couple. From that level, '+pair+' of the pair total is split equally ('+each+' per partner). Example: '+min+' → '+example+' Coins each. Maximum '+cap+' Coins per partner.':l==='hi'?topText+' जोड़ी के बीच पात्र गिफ्ट Sending के '+min+short+' कॉइन से कम पर कॉइन रिवॉर्ड शून्य। इस स्तर से कुल का '+pair+' बराबर बँटेगा (हर पार्टनर '+each+')। उदाहरण: '+min+' → '+example+' कॉइन प्रत्येक। अधिकतम '+cap+' कॉइन प्रति पार्टनर।':topText+' لا مكافأة عملات تحت '+min+short+' عملة هدايا مؤهلة متبادلة بين الشريكين. من هذا المستوى، يُقسَّم '+pair+' من الإجمالي بالتساوي ('+each+' لكل شريك). مثال: '+min+' ← '+example+' عملة لكل منهما. الحد الأقصى '+cap+' عملة لكل شريك.';
  }else{
   summary=l==='ur'?U('multi',{topText,min,short,cap}):l==='en'?topText+' No Coin Reward below '+min+short+' eligible gift Coins exchanged by the couple. The highest applicable threshold sets the pair-total rate, split equally. Maximum '+cap+' Coins per partner.':l==='hi'?topText+' जोड़ी के बीच पात्र गिफ्ट के '+min+short+' कॉइन से कम पर कॉइन रिवॉर्ड शून्य। सबसे ऊँचे पात्र स्तर की दर कुल रकम पर लागू होकर बराबर बँटती है। अधिकतम '+cap+' कॉइन प्रति पार्टनर।':topText+' لا مكافأة عملات تحت '+min+short+' عملة هدايا مؤهلة متبادلة. تحدد أعلى شريحة مؤهلة نسبة الإجمالي التي تُقسّم بالتساوي. الحد الأقصى '+cap+' عملة لكل شريك.';
   slabs={caption:t.slabCaption,headers:[t.min,t.pair,t.each],rows:v.slabs.map(r=>[money(r.threshold_coins),pct(r.pair_basis_points,100),pct(r.pair_basis_points,200)])};
  }
 }
 const days=n=>n?String(n)+t.days:t.none;
 const rows=grouped(v.rank_rewards,fixed).map(r=>[r.rank_min===r.rank_max?String(r.rank_min):r.rank_min+'–'+r.rank_max,String(r.vip_points),r.badge_days===r.frame_days?days(r.badge_days):days(r.badge_days)+' / '+days(r.frame_days),days(r.entry_days),...(fixed?[money(r.coin_reward_per_partner)]:[])]);
 return {summary,slabs,rank:rows.length?{caption:t.caption,headers:[t.rank,t.vip,t.badgeFrame,t.entry,...(fixed?[t.fixed]:[])],rows}:null};
}
export async function readCPReward(doc,win,fetcher=win.fetch?.bind(win),now=Date.now){
 if(typeof fetcher!=='function')return null;
 try{const u=new URL(win.location.href),page=u.protocol==='about:'?new URL(doc.baseURI):u;if(page.origin!==ORIGIN||![PATH,PATH+'index.html'].includes(page.pathname)||page.username||page.password)return null;
 const options={method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{Accept:'application/json',apikey:PUBLIC_KEY}};if(typeof win.AbortSignal?.timeout==='function')options.signal=win.AbortSignal.timeout(8000);
 const r=await fetcher(CP_REWARD_URL,options);if(!r?.ok||r.redirected||r.url&&r.url!==CP_REWARD_URL||!/^application\/json(?:\s*;|$)/i.test(r.headers?.get('content-type')??''))return null;
 const text=await r.text();if(typeof text!=='string'||text.length>128000)return null;return validateCPReward(JSON.parse(text),now());
 }catch{return null;}
}
export function mountCPReward(doc,win,{read=readCPReward,now=Date.now}={}){
 const detail=doc.getElementById('policy-reward-cp'),summary=doc.getElementById('cp-reward-current'),rankHost=doc.getElementById('cp-rank-rewards'),slabHost=doc.getElementById('cp-coin-bands');if(!detail||!summary||!rankHost||!slabHost)return false;
 let snapshot=null,serial=0,timer=null,expiry=null,loading=false;
 const visible=()=>doc.visibilityState!=='hidden'&&!!detail.getClientRects().length;
 function table(host,data){host.replaceChildren();host.hidden=!data;if(!data)return;const E=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text}),node=E('table'),caption=E('caption',data.caption),head=E('thead'),hr=E('tr'),body=E('tbody');node.className='policy-catalogue policy-reward-detail';for(const h of data.headers){const th=E('th',h);th.scope='col';hr.append(th);}head.append(hr);for(const row of data.rows){const tr=E('tr');row.forEach((cell,i)=>{const td=E(i?'td':'th',cell);if(!i)td.scope='row';tr.append(td)});body.append(tr)}node.append(caption,head,body);host.append(node);}
 const render=()=>{const l=locale(doc.documentElement.lang),v=cpRewardView(snapshot,l,now());summary.textContent=loading&&!snapshot?w[l].checking:v.summary;table(rankHost,v.rank);table(slabHost,v.slabs);};
 const stop=()=>{if(timer!==null)win.clearTimeout(timer);if(expiry!==null)win.clearTimeout(expiry);timer=expiry=null;};
 async function refresh(){if(!visible())return;stop();const id=++serial;loading=true;render();const r=await read(doc,win,undefined,now);if(id!==serial||!visible())return;snapshot=validateCPReward(r,now());loading=false;render();if(snapshot)expiry=win.setTimeout(render,Math.max(0,Date.parse(snapshot.checked_at)+MAX_AGE-now()+10));timer=win.setTimeout(refresh,30000);}
 function route(){if(visible())void refresh();else{serial++;stop();snapshot=null;loading=false;render();}}
 doc.getElementById('policy-language')?.addEventListener('change',render);win.addEventListener('hashchange',route);doc.addEventListener('visibilitychange',route);win.addEventListener('pagehide',()=>{serial++;stop();snapshot=null;loading=false;render();});route();return true;
}
if(typeof document!=='undefined')mountCPReward(document,window);


