const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const queues=new Map();
export async function reserveOwnerRequest({actor,environment,args,storage,domain='country-contact',requestId=()=>crypto.randomUUID()}){
 if(!['country-contact','room-event'].includes(domain)||!uuid(actor)||!['production','staging'].includes(environment)||!storage?.getItem||!storage?.setItem)throw Error('Saved request storage unavailable');
 const key='funnyroom:'+domain+'-requests:v2:'+environment+':'+actor,previous=queues.get(key)||Promise.resolve();
 const job=previous.catch(()=>{}).then(async()=>{const raw=await storage.getItem(key),saved=raw===null?{}:JSON.parse(raw);if(!saved||Array.isArray(saved)||typeof saved!=='object')throw Error('Saved requests need review');const fingerprint=JSON.stringify(args);if(saved[fingerprint]){if(!uuid(saved[fingerprint]))throw Error('Saved receipt invalid');return saved[fingerprint];}const id=requestId();if(!uuid(id))throw Error('Request ID invalid');saved[fingerprint]=id;await storage.setItem(key,JSON.stringify(saved));return id;});queues.set(key,job);try{return await job}finally{if(queues.get(key)===job)queues.delete(key)}
}
