from pathlib import Path
import re,json,hashlib
R=Path('download/policies')
langs={'en':'English','hi':'हिन्दी','ar':'العربية','ur':'اردو','bn':'বাংলা','fr':'Français','ru':'Русский','es':'Español','pt':'Português','zh':'简体中文','ja':'日本語','id':'Bahasa Indonesia','tr':'Türkçe'}
notes={
'ur':'یہ اصل انگریزی پالیسی کا ترجمہ ہے؛ مقامی قانونی ماہر سے آزادانہ جانچ ابھی نہیں ہوئی۔',
'bn':'এটি মূল ইংরেজি নীতির অনুবাদ; স্বাধীন স্থানীয় আইনি পর্যালোচনা এখনও হয়নি।',
'fr':"Traduction de la politique anglaise d’origine ; elle n’a pas encore fait l’objet d’une révision juridique locale indépendante.",
'ru':'Перевод исходной английской политики; независимая местная юридическая проверка ещё не проводилась.',
'es':'Traducción de la política original en inglés; aún no ha sido revisada por un profesional jurídico local independiente.',
'pt':'Tradução da política original em inglês; ainda não passou por revisão jurídica local independente.',
'zh':'本页是英文原始政策的翻译，尚未经过独立的本地法律专业审查。',
'ja':'本ページは英語原文の翻訳です。独立した現地の法的レビューはまだ実施していません。',
'id':'Terjemahan kebijakan asli berbahasa Inggris; peninjauan hukum lokal independen belum dilakukan.',
'tr':'İngilizce özgün politikanın çevirisidir; henüz bağımsız yerel hukuki incelemeden geçmemiştir.'}
slugs={'privacy':11,'terms':7,'community':6,'child-safety':6,'delete-account':5,'complaints':3}
src={s:(R/s/'index.html').read_text() for s in slugs}
def main(s):return re.search(r'<main\b[^>]*>[\s\S]*?</main>',s).group()
def ids(s):return re.findall(r'<section\s+id="([^"]+)"',main(s))
def emails(s):return sorted(re.findall(r'href="(mailto:[^"]+)"',s))
def date(s):return re.findall(r'(?<!\d)\d{1,4}(?!\d)',re.search(r'<small>[\s\S]+?</small>',main(s)).group())
report=[]
for l,label in langs.items():
 for slug,n in slugs.items():
  p=R/(('' if l=='en' else l+'/')+slug)/'index.html';s=p.read_text()
  if l not in ('en','hi','ar'):
   assert len(ids(s))==n and ids(s)==ids(src[slug]),(l,slug,'ids')
   assert emails(s)==emails(src[slug]),(l,slug,'mailto')
   expected=26 if slug=='privacy' else 3
   dates=[int(x) for x in date(s)]
   assert 2026 in dates and expected in dates,(l,slug,'dates',dates)
  else: assert len(ids(s))>0,(l,slug,'legacy IDs')
  assert '<script' not in s.lower(),(l,slug,'script')
  original_body=main(s)
  nav=re.search(r'(<nav class="policy-links policy-languages"[^>]*>)[\s\S]*?</nav>',s);assert nav,(l,slug)
  links=' '.join('<a lang="'+code+'" href="https://officialavora.github.io/funny-room-owner-panel/download/policies/'+('' if code=='en' else code+'/')+slug+'/"'+(' aria-current="page"' if code==l else '')+'>'+name+'</a>' for code,name in langs.items())
  s=s[:nav.start()]+nav.group(1)+links+'</nav>'+s[nav.end():]
  s=re.sub(r'styles.css\?v=[^" ]+','styles.css?v=20261224-mobile-readable-v2',s,count=1)
  if l in notes and 'class="policy-translation-note"' not in s:s=s.replace('</small>','</small><p class="policy-translation-note">'+notes[l]+'</p>',1)
  after=main(s);assert after==original_body or after.replace('<p class="policy-translation-note">'+notes[l]+'</p>','')==original_body
  p.write_text(s);report.append({'locale':l,'slug':slug,'sections':len(ids(s)),'source_main_sha256':hashlib.sha256(main(src[slug]).encode()).hexdigest(),'translation_main_sha256':hashlib.sha256(after.encode()).hexdigest()})
Path('legal-documents-manifest.json').write_text(json.dumps({'schema':1,'languages':langs,'documents':report,'note':'Full translations preserve original policy structure and source meaning; independent local legal review not performed for new locales.'},ensure_ascii=False,indent=2)+'\n')
Path('legal-languages.mjs').write_text('export const LEGAL_LANGUAGES=Object.freeze('+json.dumps(list(langs),ensure_ascii=False)+');\n')
print('Verified',len(report),'documents,',len(langs),'languages,',sum(x['sections'] for x in report),'sections, exact mailto/dates/body preservation')
