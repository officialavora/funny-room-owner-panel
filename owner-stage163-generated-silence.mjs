// Independently generated app-owned silence. No local file, downloaded recording, user media, melody or external asset.
// MPEG-1 Layer III, 32 kb/s, 44.1 kHz, mono, 16 frames, no CRC/no padding.
// Each 104-byte frame contains an ordinary 4-byte MPEG header and zero-valued side/main data.
// The actual deployed parser and independent decoder must qualify this candidate before any hosted test.
export const GENERATED_SILENCE_CONTRACT='funnyroom-generated-silence-mpeg1-l3-v1';
export const GENERATED_SILENCE_BYTES=1664;
export const GENERATED_SILENCE_SHA256='bee60910abe1838f680955df461ef8343165c8613ecb8683be9f491d3b9d6a67';
const FRAME_BYTES=104,FRAMES=16;
export function generateSilenceBytes(){
 const out=new Uint8Array(FRAME_BYTES*FRAMES);
 for(let i=0;i<FRAMES;i++)out.set([0xff,0xfb,0x10,0xc4],i*FRAME_BYTES);
 return out;
}
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export async function makeVerifiedGeneratedSilence(){
 const bytes=generateSilenceBytes();
 if(bytes.length!==GENERATED_SILENCE_BYTES||hex(await crypto.subtle.digest('SHA-256',bytes))!==GENERATED_SILENCE_SHA256)throw Error('App-owned diagnostic fixture invalid.');
 return new Blob([bytes],{type:'audio/mpeg'});
}
