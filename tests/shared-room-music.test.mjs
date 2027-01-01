import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {showSharedRoomMusic,validSharedMusicSettings} from '../shared-room-music.mjs';
const require=createRequire(process.env.FR_OWNER_JSDOM_PACKAGE||new URL('./media-upload/package.json',import.meta.url));
const {JSDOM}=require('jsdom');
const cfg=()=>({enabled:false,revision:1,max_file_bytes:8388608,max_room_tracks:10,max_total_bytes:134217728});
const ORIGINS={Staging:'https://supaxsiylqysvzutwjrw.supabase.co',Production:'https://zspcgyhchaqpiyujyxqp.supabase.co'};
function fixture({rejectSave=false,changeAccount=false,environment='Staging'}={}){
 const dom=new JSDOM('<main id="root"></main>'),root=dom.window.document.querySelector('main'),calls=[];
 let settings=cfg(),account='fixture-owner',saved=false;
 const client={supabaseUrl:ORIGINS[environment],auth:{getSession:async()=>({data:{session:{user:{id:account},access_token:'fixture-token-not-a-credential'}}})},rpc:(name,args)=>({setHeader:()=>({abortSignal:async()=>{
  calls.push({name,args});
  if(name==='owner_room_shared_music_assets_v1')return {data:{assets:[]},error:null};
  if(args?.p_enabled!==undefined){
   saved=true;if(changeAccount)account='different-owner';if(rejectSave)return {data:null,error:Error('MUSIC_SETTINGS_CHANGED')};
   settings={...settings,enabled:args.p_enabled,revision:settings.revision+1,max_file_bytes:args.p_max_file_bytes,max_room_tracks:args.p_max_room_tracks,max_total_bytes:args.p_max_total_bytes};
  }
  return {data:settings,error:null};
 }})})};
 return {root,client,calls,dom,saved:()=>saved};
}
test('settings reject unsupported upload limits and malformed revisions',()=>{
 assert.equal(validSharedMusicSettings(cfg()),true);
 for(const bad of [{...cfg(),revision:0},{...cfg(),max_file_bytes:52428800},{...cfg(),enabled:'true'},{...cfg(),max_room_tracks:51}])assert.equal(validSharedMusicSettings(bad),false);
});
test('mounted Owner page loads actual settings and saves exact CAS-controlled limits',async()=>{
 const f=fixture(),page=await showSharedRoomMusic({root:f.root,client:f.client,isCurrent:()=>true,environment:'Staging',actorId:'fixture-owner'});
 assert.match(f.root.querySelector('#music-status').textContent,/OFF/);f.root.querySelector('#music-enabled').checked=true;
 await f.root.querySelector('#music-save').onclick();
 const call=f.calls.find(x=>x.args?.p_enabled!==undefined);assert.equal(call.name,'owner_room_shared_music_v1');assert.equal(call.args.p_revision,1);assert.equal(call.args.p_enabled,true);assert.equal(call.args.p_max_total_bytes,134217728);
 assert.match(f.root.querySelector('#music-status').textContent,/Saved ON/);assert.equal(f.root.querySelector('#music-save').disabled,true);
 await page.reload();assert.match(f.root.querySelector('#music-status').textContent,/ON.*2/);
 assert.equal(f.root.innerHTML.includes('fixture-token'),false);
});
test('a changed account during save cannot be rendered as a confirmed result',async()=>{
 const f=fixture({changeAccount:true});await showSharedRoomMusic({root:f.root,client:f.client,isCurrent:()=>true,environment:'Staging',actorId:'fixture-owner'});
 f.root.querySelector('#music-enabled').checked=true;await f.root.querySelector('#music-save').onclick();
 assert.match(f.root.querySelector('#music-status').textContent,/Owner session could not be verified/);assert.equal(f.root.querySelector('#music-save').disabled,true);
});
test('a rejected concurrent revision remains blocked until an explicit reload',async()=>{
 const f=fixture({rejectSave:true,environment:'Production'});await showSharedRoomMusic({root:f.root,client:f.client,isCurrent:()=>true,environment:'Production',actorId:'fixture-owner'});
 await f.root.querySelector('#music-save').onclick();await f.root.querySelector('#music-save').onclick();
 assert.equal(f.calls.filter(x=>x.args?.p_enabled!==undefined).length,1);assert.match(f.root.querySelector('#music-status').textContent,/MUSIC_SETTINGS_CHANGED/);
});

test('a wrong actor or wrong origin is refused, never served',async()=>{
 const f=fixture();await showSharedRoomMusic({root:f.root,client:f.client,isCurrent:()=>true,environment:'Staging',actorId:'someone-else'});
 assert.match(f.root.querySelector('#music-status').textContent,/could not be verified|retired/);
 assert.equal(f.calls.filter(x=>x.args?.p_enabled!==undefined).length,0);
 const g=fixture({environment:'Production'});await showSharedRoomMusic({root:g.root,client:g.client,isCurrent:()=>true,environment:'Staging',actorId:'fixture-owner'});
 assert.match(g.root.querySelector('#music-status').textContent,/retired/);
});
