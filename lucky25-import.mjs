import {createLucky25Import} from './lucky25-controller.mjs';
export function renderLucky25Import({root,client,isCurrent=()=>true,toast=()=>{}}){
 root.replaceChildren();const card=document.createElement('section');card.className='card section';
 const heading=document.createElement('h3');heading.textContent='Approved Lucky gifts · Staging import';
 const detail=document.createElement('p');detail.textContent='25 gifts, 50 original images (27.55 MiB). Food: 100 coins; fruit: 200; Singing Star: 400. Existing combo limits and gift settings are preserved.';
 const button=document.createElement('button');button.className='primary';button.textContent='Copy 25 approved Lucky gifts to Staging';
 const status=document.createElement('p');status.setAttribute('role','status');
 card.append(heading,detail,button,status);root.append(card);
 const current=()=>root.isConnected&&card.isConnected&&isCurrent()&&document.visibilityState!=='hidden';
 const controller=createLucky25Import({client,isCurrent:current,onState:s=>{status.textContent=s.complete?'Complete: 25 gifts and all 50 verified images are available in Staging.':`Verified images: ${s.stored_assets}/50. Keep this page open; interrupted copies resume safely.`;}});
 button.onclick=async()=>{button.disabled=true;try{await controller.run();button.textContent='Verify completed import';toast('Lucky gift import verified.');}catch(error){if(current()){status.textContent=error.message+' · Use this button again to resume the same import.';toast(error.message,true);}}finally{if(current())button.disabled=false;}};
 return ()=>controller.dispose();
}
