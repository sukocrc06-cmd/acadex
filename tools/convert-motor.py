"""ACADEX CONVERT · ofis motoru paketi (tools/convert-motor.py), 27.12.2026
LibreOffice WebAssembly paketini (npm @matbee/libreoffice-converter, MPL-2.0) analiz/convert/motor/ofis/ biçimine getirir:
kullanılmayan yazı tipi, simge ve şerit arayüzü dosyaları çıkar, iş parçacığı havuzu 8 olur (4'te tarayıcıda ilk dönüşüm kilitleniyor),
wasm ve veri zstd-19 ile sıkışır, Cloudflare'in 25 MB sınırı için 18 MB parçalara bölünür. soffice.cfg/*.ui ATILMAZ: tarayıcıda belge açılmaz.
Yalnız motor sürümü değişince:  npm i @matbee/libreoffice-converter@2.7.2 && pip install zstandard
  python tools/convert-motor.py node_modules/@matbee/libreoffice-converter analiz/convert/motor/ofis
Sonra cv-ofis.js içindeki DEPO adını (…-motor-1) artır; tarayıcıdaki eski kopya böylece bırakılır."""
import re, json, sys, os, hashlib, shutil, zstandard
P, H = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
os.makedirs(H, exist_ok=True)
js = open(P + 'wasm/soffice.js', encoding='utf-8').read()
veri = open(P + 'wasm/soffice.data', 'rb').read()
js = js.replace('var pthreadPoolSize=4;', 'var pthreadPoolSize=8;')
assert 'pthreadPoolSize=8' in js
a = js.index('loadPackage({') + 12
d = 0
for k in range(a, len(js)):
    d += (js[k] == '{') - (js[k] == '}')
    if d == 0:
        break
F = [(f, int(float(s)), int(float(e))) for f, s, e in re.findall(r'filename:"([^"]+)",start:([\d.e]+),end:([\d.e]+)', js[a:k + 1])]
assert F[-1][2] == len(veri) and all(F[i][2] == F[i + 1][1] for i in range(len(F) - 1)), 'veri paketi bitişik değil'
YAZI = re.compile(r'^(Caladea|Carlito|Liberation|DejaVuSans(-Bold)?\.|NotoSans-|Amiri-(Regular|Bold)\.|opens___|fc_local)')


def kalir(f):
    ad = f.split('/')[-1]
    if '/fonts/' in f:
        return bool(YAZI.match(ad))
    return not (f.startswith('/android/') or '/share/gallery/' in f or 'images_' in ad or ad.startswith('intro') or ad == 'about.svg' or 'notebookbar' in f)


yeni, parca, o = [], [], 0
for f, s, e in F:
    if kalir(f):
        parca.append(veri[s:e])
        yeni.append('{filename:"%s",start:%d,end:%d}' % (f, o, o + e - s))
        o += e - s
js = js[:a] + '{files:[' + ','.join(yeni) + '],remote_package_size:%d}' % o + js[k + 1:]
open(H + 'soffice.js', 'w', encoding='utf-8', newline='').write(js)
shutil.copy(P + 'wasm/soffice.worker.js', H)
isci = open(P + 'dist/browser.worker.global.js', encoding='utf-8').read().replace('SAL_LOG="+ALL"', 'SAL_LOG=""')
open(H + 'isci.js', 'w', encoding='utf-8', newline='').write('/* Acadex Convert: günlük kapalı (paket: @matbee/libreoffice-converter, MPL-2.0) */\nself.console={log(){},info(){},debug(){},warn(){},error(){}};\n' + isci)
L, B = {}, 18 * 1024 * 1024
for ad, v in (('soffice.wasm', open(P + 'wasm/soffice.wasm', 'rb').read()), ('soffice.data', b''.join(parca))):
    c = zstandard.ZstdCompressor(compression_params=zstandard.ZstdCompressionParameters.from_level(19, window_log=25, source_size=len(v))).compress(v)
    p = []
    for i in range(0, len(c), B):
        n = ad.replace('soffice.', 'lo-') + '-%d.bin' % (i // B + 1)
        open(H + n, 'wb').write(c[i:i + B])
        p.append(n)
    L[ad] = {'parca': p, 'boy': len(c), 'acik': len(v), 'ozet': hashlib.sha256(v).hexdigest()[:16]}
json.dump(L, open(H + 'liste.json', 'w'), indent=1)
print(len(F), '->', len(yeni), 'dosya;', L)
