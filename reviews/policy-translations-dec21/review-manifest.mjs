// Isolated fixture. Do not import from the official download site.
import {POLICY_DOCUMENTS,POLICY_LOCALE_MANIFEST} from '../../download/policy-document-locales.mjs';
export const REVIEW_ONLY_LOCALES=Object.freeze([
 {
  "language": "tr",
  "nativeName": "Türkçe",
  "direction": "ltr",
  "folder": "tr"
 },
 {
  "language": "id",
  "nativeName": "Bahasa Indonesia",
  "direction": "ltr",
  "folder": "id"
 },
 {
  "language": "ur",
  "nativeName": "اردو",
  "direction": "rtl",
  "folder": "ur"
 },
 {
  "language": "bn",
  "nativeName": "বাংলা",
  "direction": "ltr",
  "folder": "bn"
 },
 {
  "language": "ja",
  "nativeName": "日本語",
  "direction": "ltr",
  "folder": "ja"
 },
 {
  "language": "th",
  "nativeName": "ไทย",
  "direction": "ltr",
  "folder": "th"
 },
 {
  "language": "cs",
  "nativeName": "Čeština",
  "direction": "ltr",
  "folder": "cs"
 },
 {
  "language": "vi",
  "nativeName": "Tiếng Việt",
  "direction": "ltr",
  "folder": "vi"
 }
]);
export const REVIEW_FIXTURE_MANIFEST=[...POLICY_LOCALE_MANIFEST,...REVIEW_ONLY_LOCALES.map(row=>({...row,published:true,certified:POLICY_DOCUMENTS.join(' ')}))];
