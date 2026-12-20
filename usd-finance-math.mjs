const MAX_USD_MINOR=900000000000000n;
const MAX_EXACT_INTEGER=9007199254740991n;

export function parseUsdMinor(value){
 if(typeof value!=='string'||!/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(value))return null;
 const [whole,fraction='']=value.split('.');
 const minor=BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'));
 return minor>0n&&minor<=MAX_USD_MINOR?minor:null;
}

export function isUnsignedDigits(value,maxDigits=16){
 return typeof value==='string'&&value.length>0&&value.length<=maxDigits&&/^[0-9]+$/.test(value);
}

export function isValidCoinsPerUsd(value){
 if(typeof value==='number')return Number.isSafeInteger(value)&&value>0;
 return isUnsignedDigits(value)&&BigInt(value)>0n&&BigInt(value)<=MAX_EXACT_INTEGER;
}

export function usdToCoins(usdMinor,coinsPerUsd){
 if(typeof usdMinor!=='bigint'||typeof coinsPerUsd!=='bigint'||usdMinor<=0n||usdMinor>MAX_USD_MINOR||coinsPerUsd<=0n||coinsPerUsd>MAX_EXACT_INTEGER)return null;
 const coins=usdMinor*coinsPerUsd/100n;
 return coins>0n&&coins<=MAX_EXACT_INTEGER?coins:null;
}

export function formatUsd(value){
 const amount=BigInt(value),absolute=amount<0n?-amount:amount;
 return (amount<0n?'-':'')+'$'+(absolute/100n)+'.'+String(absolute%100n).padStart(2,'0');
}

