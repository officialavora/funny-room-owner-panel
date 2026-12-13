// Same receipt-before-dispatch behavior as the accepted native Store flow,
// with an explicit backend namespace for the web panel.
const queues=new Map();
export async function reserveGrantRequest({actor,environment,payload,storage,makeRequestId=()=>crypto.randomUUID()}){
 if(typeof actor!=='string'||!actor||!['staging','production'].includes(environment)||!storage?.getItem||!storage?.setItem)throw Error('Saved grant receipts unavailable');
 const key='funnyroom:web-store-manual-grant:v1:'+environment+':'+actor,prior=queues.get(key)||Promise.resolve();
 const work=prior.catch(()=>{}).then(async()=>{const raw=await storage.getItem(key);let receipts={};if(raw!==null){try{receipts=JSON.parse(raw)}catch{throw Error('Saved grant receipt is unreadable')}}
 if(!receipts||typeof receipts!=='object'||Array.isArray(receipts))throw Error('Saved grant receipts need review');
 const fingerprint=JSON.stringify(payload),existing=receipts[fingerprint];if(existing){if(typeof existing!=='string'||!/^[0-9a-f-]{36}$/.test(existing))throw Error('Saved grant receipt needs review');return existing;}
 const id=makeRequestId();if(!/^[0-9a-f-]{36}$/.test(id))throw Error('Invalid request receipt');receipts[fingerprint]=id;await storage.setItem(key,JSON.stringify(receipts));return id;});
 queues.set(key,work);try{return await work}finally{if(queues.get(key)===work)queues.delete(key)}
}
