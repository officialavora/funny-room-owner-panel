import {inspectImage,sha256} from './task-image-core.mjs';
const originals=Object.freeze({
  "mendhak": {
    "file": "animal-frog-dec27.webp",
    "bytes": 22030,
    "sha256": "ae0ab779e0b0721485a0cef6291e48a95b22e324639c8a0693de3210879aacb8"
  },
  "chhipkali": {
    "file": "animal-lizard-dec27.webp",
    "bytes": 37400,
    "sha256": "9e8098200bded5820e613c5edb173f336b7c9aab2141e676d292dc14e29013dd"
  },
  "bandar": {
    "file": "animal-monkey-dec27.webp",
    "bytes": 21892,
    "sha256": "ffbdb2da884e9b845dc3332f3aa7d6869d4df96bc888760768d8f838019daf6b"
  },
  "rabbit": {
    "file": "animal-rabbit-dec27.webp",
    "bytes": 15460,
    "sha256": "cb2217ff174de54f547bb9f214c9bcbc7826af8b00118335bd1e522ff6937f48"
  }
});
export const hasOriginalTaskArtwork=key=>Object.hasOwn(originals,key);
export async function loadOriginalTaskArtwork({key,fetcher=globalThis.fetch,isCurrent=()=>true,deadlineMs=12000}){
 if(!hasOriginalTaskArtwork(key)||!isCurrent()||!Number.isInteger(deadlineMs)||deadlineMs<1||deadlineMs>12000)throw Error('Original Task artwork unavailable');
 const asset=originals[key],url=new URL('./task-art-original/'+asset.file,import.meta.url);
 const controller=new AbortController();let timer;
 try{const result=await Promise.race([(async()=>{const r=await fetcher(url,{cache:'force-cache',credentials:'same-origin',redirect:'error',signal:controller.signal});
 if(!r.ok||r.redirected||!r.body||controller.signal.aborted||!isCurrent())throw Error('Original image could not be loaded');
 const reader=r.body.getReader(),bytes=new Uint8Array(asset.bytes);let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(controller.signal.aborted||!isCurrent()||offset+value.length>asset.bytes)throw Error('Original image byte count invalid');bytes.set(value,offset);offset+=value.length;}}finally{await reader.cancel().catch(()=>{});}
 if(offset!==asset.bytes||await sha256(bytes)!==asset.sha256)throw Error('Original image hash mismatch');
 inspectImage(bytes,'image/webp');
 if(controller.signal.aborted||!isCurrent())throw Error('Task editor changed');
 return new File([bytes],asset.file,{type:'image/webp'});
 })(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Original image load timed out'));},deadlineMs);})]);return result;
 }finally{clearTimeout(timer);controller.abort();}
}
