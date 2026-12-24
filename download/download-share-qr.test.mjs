import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const image=readFileSync(new URL('./assets/funny-room-page-qr.png',import.meta.url));
test('local downloadable Funny Room QR sits beside the existing Policies control',()=>{
  assert.match(html,/<div class="policy-share-row">\s*<a class="policy-banner main-policy-banner" href="#policy-rewards"[\s\S]*?<a class="policy-qr-card" href="\.\/assets\/funny-room-page-qr\.png" download="Funny-Room-QR\.png" aria-label="Download Funny Room QR code">/);
  assert.equal(image.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(image.readUInt32BE(16),450);
  assert.equal(image.readUInt32BE(20),450);
});

test('QR payload is exact official brand root, without relying on filename',()=>{
 const n=57,scale=6,size=450,quiet=54,rowBytes=Math.ceil(size/8);assert.equal(image[24],1);assert.equal(image[25],0);
 let chunks=[];for(let pos=8;pos<image.length;){const length=image.readUInt32BE(pos),name=image.toString('ascii',pos+4,pos+8);if(name==='IDAT')chunks.push(image.subarray(pos+8,pos+8+length));pos+=12+length;}
 const raw=inflateSync(Buffer.concat(chunks));assert.equal(raw.length,size*(rowBytes+1));for(let y=0;y<size;y++)assert.equal(raw[y*(rowBytes+1)],0);
 const m=Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>{const px=quiet+x*scale+3,py=quiet+y*scale+3;return !(raw[py*(rowBytes+1)+1+(px>>3)]&(128>>(px&7)));}));
 const reserved=Array.from({length:n},()=>Array(n).fill(false));const set=(x,y)=>{if(x>=0&&y>=0&&x<n&&y<n)reserved[y][x]=true;};
 for(let i=0;i<n;i++){set(6,i);set(i,6);}for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)set(cx+dx,cy+dy);
 for(const y of [6,28,50])for(const x of [6,28,50])if(!((x===6&&y===6)||(x===6&&y===50)||(x===50&&y===6)))for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(x+dx,y+dy);
 for(let i=0;i<=5;i++)set(8,i);set(8,7);set(8,8);set(7,8);for(let i=9;i<15;i++)set(14-i,8);for(let i=0;i<8;i++)set(n-1-i,8);for(let i=8;i<15;i++)set(8,n-15+i);set(8,n-8);for(let i=0;i<18;i++){const a=n-11+i%3,b=Math.floor(i/3);set(a,b);set(b,a);}
 let bits=[],up=true;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let i=0;i<n;i++){const y=up?n-1-i:i;for(const x of [right,right-1])if(!reserved[y][x])bits.push(Number(m[y][x])^Number((x+y)%2===0));}up=!up;}
 const words=[];for(let i=0;i+7<bits.length;i+=8)words.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));const lens=[68,68,69,69],blocks=lens.map(()=>[]);let j=0;for(let i=0;i<69;i++)for(let k=0;k<4;k++)if(i<lens[k])blocks[k].push(words[j++]);
 const data=blocks.flat().flatMap(x=>Array.from({length:8},(_,i)=>(x>>>(7-i))&1));const take=(start,len)=>data.slice(start,start+len).reduce((a,b)=>a*2+b,0);
 assert.equal(take(0,4),4);const len=take(4,16);assert.equal(Array.from({length:len},(_,i)=>String.fromCharCode(take(20+i*8,8))).join(''),'https://funnyroom.aquazal.com/');
});
