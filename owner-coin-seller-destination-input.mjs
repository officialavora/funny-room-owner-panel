// Founder-only private destination input preparation. No network call, QR navigation,
// provider lookup, payment admission, account verification, storage or public projection.
export const sellerDestinationChoices=Object.freeze({
 crypto:Object.freeze([['crypto-address','Wallet address'],['crypto-qr','QR image (plain wallet address)']]),
 manual:Object.freeze([['manual-id','Account / provider recipient ID or number'],['manual-email','Recipient email'],['manual-phone','Recipient mobile / phone (+country code)'],['manual-qr','QR image (plain recipient ID / email / phone only)'],['manual-other','Other private recipient identifier']]),
 redirect:Object.freeze([['redirect-link','HTTPS provider link']])
});
// Provider-specific field help only; identifiers and validation stay unchanged.
const normalizedProvider=provider=>typeof provider==='string'?provider.trim().toLowerCase():'';
export const sellerDestinationOptions=(kind,provider)=>sellerDestinationChoices[kind]?.map(([value,label])=>[value,value==='manual-id'&&normalizedProvider(provider)==='binance'?'Account / Binance Pay ID or number':label])||[];
export const sellerDestinationHelp=provider=>{
 const identity=normalizedProvider(provider);
 const specific=identity==='binance'?'Binance Pay ID/email/mobile is a manual recipient, not a TRC20 wallet.':identity==='epay'?'Use only the recipient ID, email or phone for your own selected Epay account. Its provider identity and ownership are not verified.':'Use only a recipient identifier from the selected provider; a manual recipient is not a crypto wallet.';
 return 'Choose one applicable destination. '+specific+' QR image decoding is local and never opens a link. Proprietary Pay QR and HTTPS host admission remain unverified.';
};
export const sellerDestinationChoice=(kind,input)=>Boolean(sellerDestinationChoices[kind]?.some(x=>x[0]===input));
export const sellerDestinationIsQr=input=>input==='crypto-qr'||input==='manual-qr';
const invalid=()=>{throw Error('Private destination does not match the selected method. No payment is enabled.');};
const unsafe=v=>typeof v!=='string'||!v.trim()||v.length>1500||/[\u0000-\u001f\u007f]/.test(v);
const plainId=v=>/^[A-Za-z0-9][A-Za-z0-9._-]{2,199}$/.test(v);
const email=v=>v.length<=200&&/^[A-Za-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/.test(v)&&!v.includes('..');
const phone=v=>/^\+[1-9][0-9]{6,14}$/.test(v);
const b58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
async function tronChecksum(value,cryptoApi){
 if(!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(value)||!cryptoApi?.subtle)return false;
 let n=0n;for(const c of value){const i=b58.indexOf(c);if(i<0)return false;n=n*58n+BigInt(i);}
 const a=[];while(n){a.unshift(Number(n&255n));n>>=8n;}for(let i=0;value[i]==='1';i++)a.unshift(0);
 if(a.length!==25||a[0]!==0x41)return false;
 const h1=await cryptoApi.subtle.digest('SHA-256',Uint8Array.from(a.slice(0,21))),h2=new Uint8Array(await cryptoApi.subtle.digest('SHA-256',h1));
 return a.slice(21).every((x,i)=>x===h2[i]);
}
export async function validateSellerPrivateDestination({kind,asset,network,input,value,cryptoApi=globalThis.crypto}){
 if(!sellerDestinationChoice(kind,input)||unsafe(value))return invalid();
 const v=value.trim();
 if(kind==='crypto'){
  if(network==='TRC20'){if(asset!=='USDT'||!await tronChecksum(v,cryptoApi))return invalid();}
  else if(!['ERC20','BEP20'].includes(network)||!/^0x[0-9a-fA-F]{40}$/.test(v))return invalid();
  // EVM syntax is shared across chains; selected network is explicit but not verified.
 }else if(kind==='manual'){
  if(network!==null&&network!==undefined&&network!=='')return invalid();
  if(input==='manual-id'&&!plainId(v)||input==='manual-email'&&!email(v)||input==='manual-phone'&&!phone(v)||input==='manual-qr'&&!plainId(v)&&!email(v)&&!phone(v)||input==='manual-other'&&(v.length<3||v.length>200||/:\/\//.test(v)))return invalid();
 }else{
  if(network!==null&&network!==undefined&&network!=='')return invalid();
  if(!/^https:\/\/[A-Za-z0-9.-]+(?:\/[A-Za-z0-9._~%/+-]*)?$/.test(v))return invalid();
  let u;try{u=new URL(v);}catch{return invalid();}
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!u.hostname.includes('.')||/^[0-9.]+$/.test(u.hostname)||u.hostname==='localhost'||u.hostname.endsWith('.local')||u.hostname.endsWith('.localhost'))return invalid();
  // Valid private HTTPS syntax only. Trusted provider host admission is separate.
 }
 return v;
}
export async function decodeSellerPrivateQr(file,{win=globalThis,kind,asset,network,input}){
 if(!sellerDestinationIsQr(input)||!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||!Number.isFinite(file.size)||file.size<=0||file.size>5*1024*1024)throw Error('Choose one local QR image (PNG, JPG or WebP, up to 5 MB).');
 if(typeof win.BarcodeDetector!=='function'||typeof win.createImageBitmap!=='function')throw Error('Local QR decoding is unavailable in this browser. Use the appropriate private address, ID, email or phone instead.');
 let image;try{
  if(typeof win.BarcodeDetector.getSupportedFormats==='function'&&!(await win.BarcodeDetector.getSupportedFormats()).includes('qr_code'))throw Error('Unsupported');
  image=await win.createImageBitmap(file);
  if(!image||image.width<1||image.height<1||image.width>4096||image.height>4096||image.width*image.height>16000000)throw Error('Unsupported dimensions');
  const qr=await new win.BarcodeDetector({formats:['qr_code']}).detect(image);
  if(!Array.isArray(qr)||qr.length!==1||typeof qr[0].rawValue!=='string')throw Error('Unverified QR');
  return await validateSellerPrivateDestination({kind,asset,network,input,value:qr[0].rawValue,cryptoApi:win.crypto});
 }catch{throw Error('QR is not a single supported plain destination for this selected method. Encoded links or proprietary Pay QR require separate provider verification. No link was opened.');}
 finally{image?.close?.();}
}
