export const CHAIR_MODE_CODES=Object.freeze(['chair_mode_v2_bedroom','chair_mode_v2_couple','chair_mode_v2_dinner','chair_mode_v2_king_queen']);
export function validateChairModeItem(item){
 if(!String(item?.code||'').startsWith('chair_mode_v2_'))return item;
 if(!CHAIR_MODE_CODES.includes(item.code)||item.kind!=='room_theme')throw Error('Choose one of the four existing Chair Mode props.');
 if(!Number.isSafeInteger(item.price_coins)||item.price_coins<1||item.price_coins>1000000000000)throw Error('Chair Mode price must be 1–1,000,000,000,000 coins.');
 if(!Number.isInteger(item.duration_days)||item.duration_days<1||item.duration_days>3650)throw Error('Chair Mode duration must be 1–3650 days.');
 return item;
}
