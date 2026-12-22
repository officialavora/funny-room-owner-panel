// Production-only deployment audit snapshot. Never asserts current call or settings state.
export function showProductionVoiceCapability({root,isCurrent,environment}){
 if(environment!=='production'||!root||!isCurrent())return false;
 const {ownerDocument:doc}=root,el=(tag,label)=>{const n=doc.createElement(tag);n.textContent=label;return n;};
 const page=el('section','');page.className='card';
 page.append(el('h3','Room voice provider'),el('p','Production capability audit • read-only'));
 page.append(el('p','The checked Production broker supports Agora credential issuance only. This is not a live-call test or a reading of the current room switch.'));
 const list=el('ul','');
 for(const provider of ['Cloudflare RealtimeKit','Tencent RTC','ZEGOCLOUD'])list.append(el('li',provider+': credential issuance is not connected on the checked Production broker.'));
 page.append(list,el('p','Provider drafts and switching are unavailable in Production until the Founder contract and provider quota, device, and credential checks are verified. No settings are changed here.'));
 if(!isCurrent())return false;
 root.replaceChildren(page);return true;
}
