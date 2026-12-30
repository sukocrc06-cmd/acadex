"""Acadex Çeviri · belge işçisi (yerelde ya da ayrı sunucuda çalışır; Vercel'de ÇALIŞMAZ).

  python isci.py incele  belge.pdf                      sayfa sayfa: dijital / taranmış / karma
  python isci.py isle    belge.pdf cikti.json --yazi osmanlica-matbu --model model.safetensors [--sayfa 1-5]
  python isci.py olc     altin.txt okunan.txt           CER / WER

Kurallar: ham OCR çıktısı değişmeden saklanır; motorun vermediği güven puanı UYDURULMAZ (null);
uygun model yoksa iş 'model_yok' ile durur, genel Arapça modele sessizce düşülmez."""
import argparse, json, os, re, subprocess, sys, tempfile, unicodedata

MAX_BOYUT, MAX_SAYFA, MAX_PIKSEL = 50 * 1024 * 1024, 300, 40_000_000
YAZI = {'latin': 'lat', 'turkce': 'tur', 'osmanlica-matbu': None, 'osmanlica-elyazmasi': None}


class IsHatasi(Exception):
    def __init__(self, kod, mesaj):
        super().__init__(mesaj); self.kod = kod


def pdf_ac(yol):
    import pypdfium2 as pdfium
    if os.path.getsize(yol) > MAX_BOYUT: raise IsHatasi('cok_buyuk', 'Dosya 50 MB sınırını aşıyor.')
    with open(yol, 'rb') as f:
        if b'%PDF-' not in f.read(1024): raise IsHatasi('pdf_degil', 'Dosya gerçek bir PDF değil.')
    try: d = pdfium.PdfDocument(yol)
    except pdfium.PdfiumError as e:
        raise IsHatasi('sifreli' if 'assword' in str(e) else 'bozuk', 'PDF şifreli.' if 'assword' in str(e) else 'PDF açılamadı; dosya bozuk olabilir.')
    if len(d) > MAX_SAYFA: raise IsHatasi('cok_sayfa', f'{len(d)} sayfa; sınır {MAX_SAYFA}.')
    return d


def sayfa_incele(p):
    """Metin katmanı ile sayfayı kaplayan görüntüyü birlikte değerlendirir."""
    import pypdfium2.raw as c
    w, h = p.get_size(); tp = p.get_textpage(); m = tp.get_text_bounded()
    harf = sum(ch.isalpha() for ch in m); bozuk = sum(ch == '\ufffd' or unicodedata.category(ch) in ('Co', 'Cn') for ch in m)
    alan = 0.0
    for o in p.get_objects(filter=[c.FPDF_PAGEOBJ_IMAGE], max_depth=5):
        l, b, r, t = o.get_bounds(); alan += max(0, min(r, w) - max(l, 0)) * max(0, min(t, h) - max(b, 0))
    gor = min(1.0, alan / (w * h)) if w * h else 0
    guvenli = harf >= 20 and bozuk <= harf * .05
    tur = 'dijital' if guvenli and gor < .5 else 'karma' if guvenli else 'taranmis' if gor >= .2 else 'bos' if harf == 0 else 'karma'
    return {'tur': tur, 'harf': harf, 'gorselOran': round(gor, 2), 'ocrGerekli': tur in ('taranmis', 'karma') and not (guvenli and gor < .5), 'metin': m}


def satirlar(p):
    tp = p.get_textpage(); H = p.get_size()[1]; out = []
    for i in range(tp.count_rects()):
        l, b, r, t = tp.get_rect(i); m = tp.get_text_bounded(l, b, r, t).strip()
        if m: out.append({'ham': m, 'kutu': [round(l, 1), round(H - t, 1), round(r, 1), round(H - b, 1)], 'guven': None})
    return out


def goruntu(p, dpi=300):
    w, h = p.get_size(); o = dpi / 72
    if w * h * o * o > MAX_PIKSEL: o = (MAX_PIKSEL / (w * h)) ** .5
    return p.render(scale=o).to_pil().convert('L'), o


def ocr_tesseract(im, dil):
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, 's.png'); im.save(f)
        r = subprocess.run(['tesseract', f, '-', '-l', dil, 'tsv'], capture_output=True, text=True, timeout=180)
    if r.returncode: raise IsHatasi('ocr_hata', 'Tesseract çalışmadı: ' + r.stderr[-200:])
    S = {}
    for l in r.stdout.splitlines()[1:]:
        a = l.split('\t')
        if len(a) < 12 or a[0] != '5' or not a[11].strip(): continue
        x, y, w, h = map(int, a[6:10]); s = S.setdefault(tuple(a[1:5]), {'t': [], 'k': [x, y, x + w, y + h], 'g': []})
        s['t'].append(a[11]); s['g'].append(float(a[10])); k = s['k']; s['k'] = [min(k[0], x), min(k[1], y), max(k[2], x + w), max(k[3], y + h)]
    return [{'ham': ' '.join(s['t']), 'kutu': s['k'], 'guven': round(sum(s['g']) / len(s['g']) / 100, 3)} for s in S.values()], {'motor': 'tesseract', 'model': dil}


def ocr_kraken(im, model):
    if not model or not os.path.exists(model):
        raise IsHatasi('model_yok', 'Osmanlıca için model dosyası verilmedi. Genel Arapça model kullanılmaz.')
    import importlib.metadata as md
    exe = os.path.join(os.path.dirname(sys.executable), 'kraken')
    with tempfile.TemporaryDirectory() as d:
        g, c = os.path.join(d, 's.png'), os.path.join(d, 's.xml'); im.save(g)
        r = subprocess.run([exe, '-a', '-i', g, c, 'segment', '-bl', '-d', 'horizontal-rl', 'ocr', '-m', model], capture_output=True, text=True, timeout=900)
        if r.returncode or not os.path.exists(c): raise IsHatasi('ocr_hata', 'Kraken çalışmadı: ' + (r.stderr or r.stdout)[-300:])
        x = open(c, encoding='utf8').read()
    out = []
    for l in re.findall(r'<TextLine.*?</TextLine>', x, re.S):
        kutu = [int(float(re.search(a + r'="([\d.]+)"', l).group(1))) for a in ('HPOS', 'VPOS', 'WIDTH', 'HEIGHT')]
        t = ' '.join(re.findall(r'<String [^>]*CONTENT="([^"]*)"', l)); w = [float(v) for v in re.findall(r'<String [^>]*WC="([\d.]+)"', l)]
        out.append({'ham': t, 'kutu': [kutu[0], kutu[1], kutu[0] + kutu[2], kutu[1] + kutu[3]], 'guven': round(sum(w) / len(w), 3) if w else None})
    return out, {'motor': 'kraken ' + md.version('kraken'), 'model': os.path.basename(model)}


def isle(yol, yazi, model=None, sec=None, durum=lambda *a: None):
    d = pdf_ac(yol); out = {'sayfaSayisi': len(d), 'yazi': yazi, 'sayfalar': []}
    for i in range(len(d)):
        if sec and i + 1 not in sec: continue
        durum('extracting', i + 1, len(d)); p = d[i]; b = sayfa_incele(p); b.pop('metin'); s = {'no': i + 1, **b}
        try:
            if b['tur'] == 'bos': s['satirlar'], s['motor'] = [], None
            elif not b['ocrGerekli']: s['satirlar'], s['motor'] = satirlar(p), {'motor': 'pdf metin katmanı'}
            else:
                durum('ocr_processing', i + 1, len(d)); im, o = goruntu(p)
                s['satirlar'], s['motor'] = ocr_tesseract(im, YAZI[yazi]) if YAZI[yazi] else ocr_kraken(im, model); s['olcek'] = round(o, 4)
            s['durum'] = 'completed'
        except IsHatasi as e: s.update(durum='failed', hata=e.kod, mesaj=str(e))   # bir sayfa düşünce ötekiler sürer
        out['sayfalar'].append(s)
    return out


def mesafe(a, b):
    o = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        y = [i]
        for j, z in enumerate(b, 1): y.append(min(o[j] + 1, y[-1] + 1, o[j - 1] + (x != z)))
        o = y
    return o[-1]


def olc(altin, okunan):
    n = lambda t: re.sub(r'\s+', ' ', unicodedata.normalize('NFC', t)).strip(); a, b = n(altin), n(okunan)
    return {'CER': round(mesafe(a, b) / max(1, len(a)), 4), 'WER': round(mesafe(a.split(), b.split()) / max(1, len(a.split())), 4)}


def aralik(t):
    s = set()
    for q in (t or '').split(','):
        if q: x = q.split('-'); s.update(range(int(x[0]), int(x[-1]) + 1))
    return s or None


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); alt = ap.add_subparsers(dest='k', required=True)
    a = alt.add_parser('incele'); a.add_argument('pdf')
    a = alt.add_parser('isle'); a.add_argument('pdf'); a.add_argument('cikti'); a.add_argument('--yazi', choices=YAZI, required=True); a.add_argument('--model'); a.add_argument('--sayfa')
    a = alt.add_parser('olc'); a.add_argument('altin'); a.add_argument('okunan')
    n = ap.parse_args()
    try:
        if n.k == 'incele':
            d = pdf_ac(n.pdf)
            for i in range(len(d)): b = sayfa_incele(d[i]); print(i + 1, b['tur'], 'harf', b['harf'], 'görsel', b['gorselOran'])
        elif n.k == 'isle':
            r = isle(n.pdf, n.yazi, n.model, aralik(n.sayfa), lambda d, i, t: print(f'{d} {i}/{t}', file=sys.stderr)); json.dump(r, open(n.cikti, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        else: print(json.dumps(olc(open(n.altin, encoding='utf8').read(), open(n.okunan, encoding='utf8').read())))
    except IsHatasi as e: print('HATA', e.kod, str(e), file=sys.stderr); sys.exit(2)
