import {verifyOwnerCPSplit,cpWholeScore} from './cpSplitProgressContract.mjs';
export function cpSplitOwnerView(value,ctx){
 const v=verifyOwnerCPSplit(value,ctx);if(!v)return {state:'unavailable',lines:['Split progress could not be verified. No reward change or payment is shown.']};
 if(v.state!=='split_transition')return {state:v.state,lines:[v.state==='not_split'?'No active split transition in this period.':'Current CP reward period unavailable.']};
 return {state:v.state,lines:[
  'Protected old percentage: '+v.old_pairs+' pairs · '+cpWholeScore(v.old_score)+' eligible Sending · estimated '+cpWholeScore(v.estimated_old_coins_total)+' Coins total.',
  'New fixed eligibility: '+v.new_pairs+' pairs · '+cpWholeScore(v.new_score)+' new Sending only · estimated '+cpWholeScore(v.estimated_new_coins_total)+' Coins total.',
  'Actual combined cosmetic rank: '+v.actual_ranked_pairs+' pairs. One cosmetic delivery per participant.',
  'Estimates only; actual refunds/reversals reduce eligibility. No payout before the verified period closes.'
 ]};
}
export async function renderCPSplitOwnerProgress({root,call,actor,lane,isCurrent,canAct,lock,now=Date.now}){
 const alive=()=>root.isConnected&&isCurrent();if(!alive())return false;
 const D=root.ownerDocument,E=(tag,text)=>{const n=D.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const host=E('section'),status=E('p'),body=E('div'),retry=E('button','Refresh transition progress');retry.type='button';status.setAttribute('role','status');
 host.append(E('h5','CP transition progress • read only'),status,body,retry);root.append(host);let busy=false,token=0;
 async function load(){if(!alive()||busy||!canAct())return;busy=true;lock(true);const id=++token;body.replaceChildren();status.textContent='Verifying current period…';try{
  const raw=await call('owner_load_cp_split_progress_v1');if(!alive()||id!==token)return;const v=cpSplitOwnerView(raw,{actor,lane,now:now()});for(const line of v.lines)body.append(E('p',line));status.textContent=v.state==='split_transition'?'Verified split transition; no payout submitted.':v.state==='not_split'?'Current period is not a split transition.':'Unverified.';
 }catch{if(alive()&&id===token)status.textContent='Progress unavailable. Current policy unchanged.';}finally{busy=false;if(alive())lock(false);}}
 retry.onclick=()=>void load();await load();return alive();
}
