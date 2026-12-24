import {legacyInviteDestination} from './invite.mjs';
import {legacyBrandRedirectStarted,safeLanguage} from '../legacy-brand-redirect.mjs?v=20261224-brand-legacy-v1';
if(!legacyBrandRedirectStarted){
 const next=new URL(legacyInviteDestination(window.location.search),window.location.href);
 const langs=new URLSearchParams(window.location.search).getAll('lang');
 if(langs.length===1&&safeLanguage(langs[0]))next.searchParams.set('lang',langs[0]);
 window.location.replace(next.href);
}
