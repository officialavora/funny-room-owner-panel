// Shared PNG/key rules copied from exact app source 148b5abc; no artwork generated.
export const MIC_SEAT_BUCKET='room-seat-art';
export const MIC_SEAT_MAX_BYTES=524288;
const keyPattern=/^seat-[0-9a-f-]{36}\.png$/;
export const micSeatKey=value=>typeof value==='string'&&keyPattern.test(value)?value:null;
export function micSeatImageUrl(origin,key){
 if(!micSeatKey(key)||typeof origin!=='string'||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(origin))return null;
 return origin+'/storage/v1/object/public/'+MIC_SEAT_BUCKET+'/'+key;
}
export function checkMicSeatPng(bytes){
 const data=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 if(data.byteLength<45||data.byteLength>MIC_SEAT_MAX_BYTES)throw Error('Use a PNG smaller than 512 KB.');
 const sig=[137,80,78,71,13,10,26,10];
 if(sig.some((v,i)=>data[i]!==v)||String.fromCharCode(...data.slice(12,16))!=='IHDR')throw Error('Choose a real PNG image.');
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength),w=view.getUint32(16),h=view.getUint32(20);
 if(w<24||h<24||w>512||h>512)throw Error('Use an image from 24 × 24 to 512 × 512.');
 for(let i=8;i+12<=data.byteLength;){
  const n=view.getUint32(i),type=String.fromCharCode(...data.slice(i+4,i+8));
  if(n>data.byteLength-i-12)break;
  if(type==='acTL'||type==='fdAT'||type==='fcTL')throw Error('Use a still PNG, not an animation.');
  if(type==='IEND'&&n===0&&i+12===data.byteLength)return data;
  i+=n+12;
 }
 throw Error('The selected PNG file is incomplete.');
}
