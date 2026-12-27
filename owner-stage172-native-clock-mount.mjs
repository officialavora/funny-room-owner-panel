// HELD: this exact prospective Stage172 module has verified #2847 source pins only.
// Actor/key/nonce/backend/owner approval are not yet qualified and mount remains literal OFF.
import {MOUNT_APPROVED,stage172StaticPins,trustAnchorsReady,runVerifiedRootPermitOnce} from './owner-stage172-native-clock-registration.mjs?v=cdcfdd2d6667';
import {mountFutureFounderCompactClockInput} from './owner-stage172-compact-mount.mjs?v=16433b5c67f5';
export function mountStage172CompactRegistration(args){
 if(MOUNT_APPROVED!==true||!trustAnchorsReady())return;
 const activePinnedContract=Object.freeze({mountApproved:true,staticPins:stage172StaticPins(),runVerifiedRootPermitOnce});
 return mountFutureFounderCompactClockInput({...args,activePinnedContract});
}
