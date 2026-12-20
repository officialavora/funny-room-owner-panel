export const MAX_IMAGE_BYTES=8*1024*1024;
export const IMAGE_MIME=Object.freeze(Object.assign(Object.create(null),{'image/png':'png','image/webp':'webp','image/jpeg':'jpg'}));
export const sha256=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
export function inspectImage(bytes,mime){
 if(!(bytes instanceof Uint8Array)||bytes.length<25||bytes.length>MAX_IMAGE_BYTES||!IMAGE_MIME[mime])throw Error('Use a PNG, WebP or JPEG image up to 8MiB');
 const text=(a,b)=>String.fromCharCode(...bytes.subarray(a,b)),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);let width=0,height=0;
 if(mime==='image/png'){
  if(bytes.length<45||!bytes.subarray(0,8).every((b,i)=>b===[137,80,78,71,13,10,26,10][i])||v.getUint32(8)!==13||text(12,16)!=='IHDR'||text(bytes.length-8,bytes.length-4)!=='IEND'||v.getUint32(bytes.length-12)!==0)throw Error('Invalid PNG image');width=v.getUint32(16);height=v.getUint32(20);
  let at=8,chunks=0,ended=false;while(at+12<=bytes.length&&chunks++<4096){const size=v.getUint32(at),kind=text(at+4,at+8);if(size>bytes.length-at-12)throw Error('Invalid PNG chunk');if(['acTL','fcTL','fdAT'].includes(kind))throw Error('Animated images are not supported');if((at===8&&(kind!=='IHDR'||size!==13))||(at!==8&&kind==='IHDR'))throw Error('Invalid PNG header');at+=12+size;if(kind==='IEND'){if(size!==0||at!==bytes.length)throw Error('Invalid PNG end');ended=true;break;}}if(!ended)throw Error('Invalid PNG chunks');
 }else if(mime==='image/webp'){
  if(text(0,4)!=='RIFF'||text(8,12)!=='WEBP'||v.getUint32(4,true)+8!==bytes.length)throw Error('Invalid WebP image');
  let at=12,chunks=0,encoded=0;while(at+8<=bytes.length&&chunks++<4096){const kind=text(at,at+4),size=v.getUint32(at+4,true);if(size>bytes.length-at-8||at+8+size+(size&1)>bytes.length)throw Error('Invalid WebP chunk');if(kind==='ANIM'||kind==='ANMF'||(kind==='VP8X'&&(size!==10||(bytes[at+8]&2)!==0)))throw Error('Animated images are not supported');if(kind==='VP8 '||kind==='VP8L')encoded++;at+=8+size+(size&1);}if(at!==bytes.length||encoded!==1)throw Error('Invalid static WebP image');
  const kind=text(12,16);if(kind==='VP8X'&&bytes.length>=30){width=1+bytes[24]+(bytes[25]<<8)+(bytes[26]<<16);height=1+bytes[27]+(bytes[28]<<8)+(bytes[29]<<16);}
  else if(kind==='VP8L'&&bytes[20]===0x2f){width=1+bytes[21]+((bytes[22]&0x3f)<<8);height=1+(bytes[22]>>6)+(bytes[23]<<2)+((bytes[24]&0x0f)<<10);}
  else if(kind==='VP8 '&&bytes.length>=30&&bytes[23]===0x9d&&bytes[24]===1&&bytes[25]===0x2a){width=v.getUint16(26,true)&0x3fff;height=v.getUint16(28,true)&0x3fff;}else throw Error('Invalid WebP image');
 }else{
  if(bytes[0]!==0xff||bytes[1]!==0xd8||bytes.at(-2)!==0xff||bytes.at(-1)!==0xd9)throw Error('Invalid JPEG image');let at=2,count=0;
  while(at+4<=bytes.length&&count++<4096){if(bytes[at++]!==0xff)throw Error('Invalid JPEG segment');while(bytes[at]===0xff)at++;const marker=bytes[at++];if(marker===0xd9||marker===0xda)break;if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;if(at+2>bytes.length)throw Error('Invalid JPEG segment');const size=v.getUint16(at);if(size<2||at+size>bytes.length)throw Error('Invalid JPEG segment');if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){if(size<8)throw Error('Invalid JPEG frame');height=v.getUint16(at+3);width=v.getUint16(at+5);break;}at+=size;}
 }
 if(!width||!height||width>4096||height>4096)throw Error('Image dimensions must be 1–4096 pixels');return{width,height,mime,bytes:bytes.length,extension:IMAGE_MIME[mime]};
}
export async function readImageBody(response,{mime,size,sha,timeoutMs=20000}){
 if(response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!==mime)throw Error('Image content type mismatch');
 const length=response.headers.get('content-length');if(length!==null&&Number(length)!==size)throw Error('Image size mismatch');
 if(!response.body?.getReader)throw Error('Image stream required');const reader=response.body.getReader(),chunks=[],started=Date.now();let total=0,timer;
 try{while(true){const remaining=timeoutMs-(Date.now()-started);if(remaining<=0)throw Error('Image read timeout');const p=await Promise.race([reader.read(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Image read timeout')),remaining);})]).finally(()=>clearTimeout(timer));if(p.done)break;total+=p.value.length;if(total>size||total>MAX_IMAGE_BYTES||chunks.length>=2048)throw Error('Image size mismatch');chunks.push(p.value);}
 const bytes=new Uint8Array(total);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}if(bytes.length!==size)throw Error('Image size mismatch');inspectImage(bytes,mime);if(await sha256(bytes)!==sha)throw Error('Image SHA256 mismatch');return bytes;
 }finally{try{await reader.cancel();}catch{}}
}
