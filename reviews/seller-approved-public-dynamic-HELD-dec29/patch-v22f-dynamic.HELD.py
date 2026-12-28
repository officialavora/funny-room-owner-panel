#!/usr/bin/env python3
"""HELD public site source overlay. Does not deploy, open network, mutate backend or checkout."""
import hashlib,io,zipfile,copy,re,sys
PRE='7611ec0ab1ce0860acfce14023ff2cf287820ed9d77f5496c9dd40af3afbdfa1'
PRE_FILES={'index.html':'3466c4f87598838dcfa02801fcb99013b43c3228ec3602d7863234278952bb8c','funny-room-owner-panel/download/index.html':'80970045b9defa131842bb566468f4b1d0fd56ab2eebf2a193d323809f6d2d0a'}
MODULE='funny-room-owner-panel/download/coin-seller-canonical-public.mjs'
def sha(b): return hashlib.sha256(b).hexdigest()
def patch_html(path,b):
 assert sha(b)==PRE_FILES[path]
 start=b.index(b'id="policy-coin-seller"')
 end=b.index(b'</section>',b.index(b'id="merchant-packages-caption"',start))+len(b'</section>')
 section=b[start:end]; assert section.count(b'<tr><td dir="ltr">')==6
 pattern=rb'<tbody>.*?</tbody>'
 old=re.findall(pattern,section,re.S); assert len(old)==2
 assert old[0].count(b'<tr><td dir="ltr">')==1 and old[1].count(b'<tr><td dir="ltr">')==5
 new=section.replace(old[0],b'<tbody data-seller-canonical-normal></tbody>',1).replace(old[1],b'<tbody data-seller-canonical-merchant></tbody>',1)
 assert new.count(b'<tr><td dir="ltr">')==0
 status=b'<p id="seller-canonical-status" role="status" aria-live="polite">Current approved seller rates are unavailable.</p>'
 # Append status after original tables; old amounts replaced only in their two bodies.
 out=b[:start]+new+status+b[end:]
 prefix=b'/funny-room-owner-panel/download/' if path=='index.html' else b'./'
 anchor=b'<script type="module" src="'+prefix+b'country-currency-public.mjs?v=20261224-v1"></script>'
 tag=b'<script type="module" src="'+prefix+b'coin-seller-canonical-public.mjs?v=20261229-held-v1"></script>'
 assert out.count(anchor)==1 and out.count(tag)==0
 out=out.replace(anchor,anchor+b'\n  '+tag,1)
 inverse=out.replace(anchor+b'\n  '+tag,anchor,1).replace(new+status,section,1)
 assert inverse==b
 return out
def patch_archive(inp,module):
 assert sha(inp)==PRE and len(inp)==2460195
 src=zipfile.ZipFile(io.BytesIO(inp)); infos=src.infolist(); assert len(infos)==233 and len(set(src.namelist()))==233
 assert MODULE not in src.namelist()
 after=io.BytesIO()
 with zipfile.ZipFile(after,'w') as dest:
  dest.comment=src.comment
  for i in infos:
   data=src.read(i);dest.writestr(copy.copy(i),patch_html(i.filename,data) if i.filename in PRE_FILES else data)
  info=zipfile.ZipInfo(MODULE,date_time=(2026,12,29,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16;dest.writestr(info,module)
 final=zipfile.ZipFile(io.BytesIO(after.getvalue()))
 assert len(final.namelist())==234 and set(final.namelist())-set(src.namelist())=={MODULE}
 changed=[n for n in src.namelist() if src.read(n)!=final.read(n)]
 assert set(changed)==set(PRE_FILES)
 assert all(src.read(n)==final.read(n) for n in src.namelist() if n not in changed)
 return after.getvalue(),{p:sha(final.read(p)) for p in PRE_FILES}
if __name__=='__main__':
 assert len(sys.argv)==4
 from pathlib import Path
 inp=Path(sys.argv[1]).read_bytes();module=Path(sys.argv[2]).read_bytes();out=Path(sys.argv[3]);assert not out.exists()
 data,files=patch_archive(inp,module)
 with out.open('xb') as f:f.write(data)
 print('held in-memory source overlay',len(data),sha(data),files)
