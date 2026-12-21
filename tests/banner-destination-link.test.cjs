const fs=require('node:fs'), path=require('node:path'), test=require('node:test'), assert=require('node:assert/strict');
const enc=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'banner-workspace.js'),'utf8').replace('./props-media-upload.js?v=20261027-banner',enc('export const uploadPropMedia=()=>{};export const validatePropMedia=()=>{}'));
const official='https://officialavora.github.io/funny-room-owner-panel/download/#policy-host';
const existing={id:'demo',revision:'a',placement:'home',action_type:'url',action_value:official};
test('Home destination requires the exact founder workspace capability',async()=>{
 const m=await import(enc(source));
 assert.equal(m.bannerHomeLinkCapability({family:'ops',home_tap_link_version:1},'ops'),true);
 for(const response of [{family:'ops'},{home_tap_link_version:1},{family:'ops',home_tap_link_version:'1'}])assert.equal(m.bannerHomeLinkCapability(response,'ops'),false);
 assert.throws(()=>m.bannerHomeLinkPayload({capability:false,placement:'home',old:existing,mode:'set',value:official}));
 assert.throws(()=>m.bannerHomeLinkPayload({capability:true,placement:'room',mode:'set',value:official}));
});
test('only safe public HTTPS matches legacy app/server destination rules',async()=>{
 const m=await import(enc(source));
 assert.equal(m.bannerDestinationURL(official),official);
 for(const bad of ['http://example.com','https://user@site.com','https://127.0.0.1','https://home.arpa','https://x.corp','https://xn--abc.com','https://safe.com:443','https://safe.com/a\u00a0b','https://safe.com/<x>','https://safe.com/'+ 'x'.repeat(1025)]) assert.throws(()=>m.bannerDestinationURL(bad),bad);
});
test('retain, set and clear do not claim success before exact committed readback',async()=>{
 const m=await import(enc(source));
 const payload=mode=>m.bannerHomeLinkPayload({capability:true,placement:'home',old:existing,mode,value:official});
 assert.deepEqual(payload('retain'),{});
 assert.deepEqual(payload('set'),{destination_url:official});
 assert.deepEqual(payload('clear'),{destination_url:null});
 assert.equal(m.verifyBannerHomeLinkReceipt({row:existing},payload('set'),existing),false);
 assert.equal(m.verifyBannerHomeLinkReceipt({row:{...existing,revision:'b'}},payload('set'),existing),true);
 assert.equal(m.verifyBannerHomeLinkReceipt({row:{...existing,revision:'b'}},payload('clear'),existing),false);
 assert.equal(m.verifyBannerHomeLinkReceipt({row:{...existing,revision:'b',action_type:'none',action_value:null}},payload('clear'),existing),true);
});
