#!/usr/bin/env python3
"""Yönetim paneli cam teması: mevcut admin*.css dosyalarındaki sabit açık zemin / koyu yazı / açık çizgi renklerini
html[data-tema=cam] altında cam karşılıklarına çeviren kuralları üretir (css/admin-cam.css içindeki OTOMATİK bölüm).
Çalıştırma: python3 tools/admin-cam-uret.py  (admin*.css değişince yeniden)."""
import re, sys, pathlib
KOK = pathlib.Path(__file__).resolve().parent.parent
DOSYA = ['css/admin.css', 'css/admin-finans.css', 'css/admin-finans-kids.css', 'css/admin-kids.css', 'css/admin-gorev.css']
ON = 'html[data-tema=cam] '
# beyaz kalması gerekenler (QR kod, anahtar topuzu, kâğıt kartı baskı önizlemesi)
ATLA = ('.qr', '.switch i::after', 'qr', 'kart-onizle', '@page', 'print')
def lum(h):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    if len(h) != 6: return None
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
HEX = re.compile(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b')
def zemin(v):
    v0 = v.strip().lower()
    if v0.startswith('var(--ink)'): return 'var(--cam-vurgu)'
    if v0 in ('var(--paper)',): return 'transparent'
    if v0 in ('#fff', '#ffffff', 'white', 'var(--card)'): return 'var(--cam-y1)'
    if 'gradient' in v0:
        hs = HEX.findall(v0)
        if hs and all((lum(h) or 0) > .7 for h in hs): return 'var(--cam-y1)'
        return None
    m = HEX.fullmatch(v0.split()[0]) if v0 else None
    if m:
        L = lum(m.group(0))
        if L is None: return None
        if L > .86: return 'var(--cam-y1)'
        if L > .62: return 'var(--cam-y2)'
    return None
def renk(v):
    v0 = v.strip().lower()
    m = HEX.fullmatch(v0)
    if not m: return None
    L = lum(v0)
    if L is not None and L < .32: return 'var(--ink)'
    return None
def cizgi(v):
    hs = HEX.findall(v)
    if not hs: return None
    out = v
    for h in hs:
        L = lum(h)
        if L is not None and L > .6: out = out.replace(h, 'var(--line2)')
        elif L is not None and L < .2: out = out.replace(h, 'var(--line2)')
    return out if out != v else None
def bildirimler(govde):
    cik = []
    for d in govde.split(';'):
        if ':' not in d: continue
        a, v = d.split(':', 1); a = a.strip().lower(); v = v.replace('!important', '').strip()
        y = None
        if a in ('background', 'background-color'): y = zemin(v); a2 = 'background'
        elif a == 'color': y = renk(v); a2 = 'color'
        elif a in ('border', 'border-color', 'border-top', 'border-bottom', 'border-left', 'border-right', 'outline', 'box-shadow'): y = cizgi(v); a2 = a
        if y: cik.append(a2 + ':' + y)
    return cik
def isle(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out = []
    def blok(metin, sar):
        i = 0
        while i < len(metin):
            j = metin.find('{', i)
            if j < 0: break
            sec = metin[i:j].strip()
            if sec.startswith('@media') or sec.startswith('@supports'):
                d, k = 1, j + 1
                while d and k < len(metin):
                    if metin[k] == '{': d += 1
                    elif metin[k] == '}': d -= 1
                    k += 1
                ic = []
                blok(metin[j + 1:k - 1], ic)
                if ic: sar.append(sec + '{' + ''.join(ic) + '}')
                i = k; continue
            k = metin.find('}', j)
            if sec.startswith('@'):
                d, k = 1, j + 1
                while d and k < len(metin):
                    if metin[k] == '{': d += 1
                    elif metin[k] == '}': d -= 1
                    k += 1
                i = k; continue
            cik = bildirimler(metin[j + 1:k])
            if cik and sec and not sec.startswith(':root'):
                secs = [s.strip() for s in sec.split(',') if s.strip() and not any(x in s.strip() for x in ATLA) and s.strip() not in ('html', 'body')]
                if not secs: i = k + 1; continue
                secs = ['html[data-tema=cam]' + s[4:] if (s == 'html' or s.startswith('html ') or s.startswith('html:')) else ON + s for s in secs]
                sar.append(','.join(secs) + '{' + ';'.join(cik) + '}')
            i = k + 1
    blok(css, out)
    return out
tum = []
for f in DOSYA:
    p = KOK / f
    if not p.exists(): continue
    kur = isle(p.read_text(encoding='utf-8'))
    tum.append('/* ' + f + ' (' + str(len(kur)) + ' kural) */\n' + '\n'.join(kur))
metin = '\n'.join(tum)
hedef = KOK / 'css' / 'admin-cam.css'
ana = hedef.read_text(encoding='utf-8')
B, S = '/* === OTOMATİK BAŞI', '/* === OTOMATİK SONU === */'
i, j = ana.index(B), ana.index(S)
satir_sonu = ana.index('\n', i)
yeni = ana[:satir_sonu + 1] + metin + '\n' + ana[j:]
if '--denetle' in sys.argv:
    sys.exit(0 if yeni == ana else 1)
hedef.write_text(yeni, encoding='utf-8')
print('admin-cam.css otomatik bölüm:', sum(t.count('\n') for t in tum), 'kural')
