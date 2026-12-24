export const COUNTRIES = Object.freeze([['United States','USD'],['India','INR'],['Pakistan','PKR'],['Bangladesh','BDT'],['Saudi Arabia','SAR'],['United Arab Emirates','AED'],['Philippines','PHP'],['Nepal','NPR'],['Nigeria','NGN'],['Ghana','GHS'],['Egypt','EGP'],['Vietnam','VND'],['Jordan','JOD'],['Brazil','BRL'],['Ethiopia','ETB']]);
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const route=(v,bonus=false)=>v&&typeof v.enabled==='boolean'&&Number.isSafeInteger(v.minimum_minor)&&finite(v.minimum_minor,0,1e15)&&Number.isSafeInteger(v.maximum_minor)&&finite(v.maximum_minor,v.minimum_minor,1e15)&&Number.isInteger(v.fee_bps)&&finite(v.fee_bps,0,10000)&&(!bonus||(Number.isInteger(v.bonus_bps)&&finite(v.bonus_bps,0,100000)));
export function validateCurrencyPolicy(v) {
 if(!v||v.schema!=='funnyroom.country-currency.v1'||typeof v.enabled!=='boolean'||typeof v.revision!=='string'||!/^\d{1,19}$/.test(v.revision)||!Number.isInteger(v.markup_bps)||!finite(v.markup_bps,0,5000)||!Number.isSafeInteger(v.base_coins_per_usd)||v.base_coins_per_usd<=0||!v.rates||Object.keys(v.rates).length!==COUNTRIES.length||!COUNTRIES.every(([,c])=>finite(v.rates[c],0.000001,10000000))||v.rates.USD!==1||!/^\d{4}-\d{2}-\d{2}$/.test(v.rate_date)||!route(v.official)||!route(v.merchant,true))return null;
 return v;
}
export function calculateCurrency(policy,code,input) {
 const p=validateCurrencyPolicy(policy),usd=Number(input);
 if(!p||!COUNTRIES.some(x=>x[1]===code)||String(input).trim()===''||!finite(usd,0,1000000)||!Number.isInteger(Math.round(usd*100))||Math.abs(usd*100-Math.round(usd*100))>0.00001)return null;
 const rate=p.rates[code],minor=Math.round(usd*100),officialFee=Math.round(minor*p.official.fee_bps/10000),merchantFee=Math.round(minor*p.merchant.fee_bps/10000);
 const coins=Math.floor(usd*p.base_coins_per_usd),merchantCoins=Math.floor((minor-merchantFee)*p.base_coins_per_usd/100*(1+p.merchant.bonus_bps/10000));
 if(!Number.isSafeInteger(coins)||!Number.isSafeInteger(merchantCoins))return null;
 return {rate,local:usd*rate,coins,retailPerMillion:1000000/p.base_coins_per_usd*rate*(1+p.markup_bps/10000),basePerMillion:1000000/p.base_coins_per_usd*rate,officialFee:officialFee/100*rate,officialNet:(minor-officialFee)/100*rate,officialEligible:minor>=p.official.minimum_minor&&minor<=p.official.maximum_minor,merchantEligible:minor>=p.merchant.minimum_minor&&minor<=p.merchant.maximum_minor,merchantCoins};
}
