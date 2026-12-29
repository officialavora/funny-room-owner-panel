const test=require('node:test'),assert=require('node:assert/strict');
const {JSDOM}=require('./tests/media-upload/node_modules/jsdom');
test('Founder Chair filter and price/day save preserve stable item, revision and artwork',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://officialavora.github.io/funny-room-owner-panel/'});
 dom.window.HTMLElement.prototype.scrollIntoView=function(){};
 const priorStorage=globalThis.sessionStorage,priorDocument=globalThis.document;
 globalThis.sessionStorage=dom.window.sessionStorage;globalThis.document=dom.window.document;
 try{
  const {showPropsControl}=await import('./props-control.js');
  const root=dom.window.document.getElementById('root'),calls=[],notices=[];
  const item={code:'chair_mode_v2_couple',name:'Couple',kind:'room_theme',tier:'standard',price_coins:2000000,duration_days:30,sort_order:1,active:true,purchasable:true,asset_url:null,sound_url:null,sound_key:null,visual:{seat_theme:'couple',capacity:2},revision:'1234567890abcdef1234567890abcdef'};
  const client={supabaseUrl:'https://zspcgyhchaqpiyujyxqp.supabase.co',auth:{getSession:async()=>({data:{session:{user:{id:'22222222-2222-4222-8222-222222222222'}}}})}};
  const rpc=async(name,args)=>{calls.push({name,args});if(name==='owner_load_props_v169')return {items:[item],sets:[]};if(name==='owner_save_prop_v169')return {...args.p_item};return {};};
  await showPropsControl({root,rpc,client,isCurrent:()=>true,toast:m=>notices.push(m),isFounder:true,environment:'production'});
  root.querySelector('[data-chair-modes]').click();await new Promise(setImmediate);
  assert(calls.some(x=>x.name==='owner_load_props_v169'&&x.args.p_search==='chair_mode_v2_'&&x.args.p_kind==='room_theme'));
  root.querySelector('[data-edit-item]').click();let form=root.querySelector('#itemForm');
  form.elements.price_coins.value='5000000';form.elements.duration_days.value='15';form.elements.reason.value='Reviewed catalogue change';
  await form.onsubmit({preventDefault(){}});
  const saves=calls.filter(x=>x.name==='owner_save_prop_v169');assert.equal(saves.length,1);
  assert.equal(saves[0].args.p_revision,item.revision);assert.equal(saves[0].args.p_reason,'Reviewed catalogue change');
  assert.equal(saves[0].args.p_item.code,item.code);assert.equal(saves[0].args.p_item.kind,item.kind);
  assert.equal(saves[0].args.p_item.price_coins,5000000);assert.equal(saves[0].args.p_item.duration_days,15);
  assert.deepEqual(saves[0].args.p_item.visual,item.visual);assert.equal(saves[0].args.p_item.asset_url,null);
  assert(notices.includes('Saved with audit history'));
  root.querySelector('[data-edit-item]').click();form=root.querySelector('#itemForm');form.elements.price_coins.value='0';form.elements.reason.value='Invalid price';
  await form.onsubmit({preventDefault(){}});assert.equal(calls.filter(x=>x.name==='owner_save_prop_v169').length,1);
  assert(notices.some(x=>/Chair Mode price/.test(x)));
 }finally{globalThis.sessionStorage=priorStorage;globalThis.document=priorDocument;dom.window.close();}
});
