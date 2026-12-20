// Uses only the cryptographic branches of pinned src/requestId.js; NO Math.random fallback.
export function secureCommandId(crypto=globalThis.crypto){
 let id;
 if(typeof crypto?.randomUUID==='function')id=crypto.randomUUID();
 else if(typeof crypto?.getRandomValues==='function'){
  const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');id=`${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
 }
 if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))throw Error('Secure command identity unavailable. Withdrawal is blocked.');
 return id;
}

