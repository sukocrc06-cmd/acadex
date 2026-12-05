"""ACADEX KIDS · Kokoro seslendirme işçisi (kids/ses/kokoro_isci.py), 03.12.2026

Doğrudan çalıştırılmaz: kids/ses/kokoro.js bir iş dosyası (ad 'kokoro.py' olamaz: kütüphaneyi gölgeler) (JSON) yazar ve bunu
kids/ses/.kokoro/Scripts/python.exe ile çağırır.

İş dosyası: { "ses": "bf_emma", "hiz": 0.9,
              "isler": [ { "metin": "...", "cikti": "C:/.../en/red-1a2b3c.mp3" } ],
              "birlesik": "C:/.../_deneme/x.mp3" (isteğe bağlı: hepsini art arda tek dosya),
              "perde": 0 (isteğe bağlı, yarım ton: + ince/çocuksu, - kalın/yaşlı; süre değişmez),
              "perde2": 0 (isteğe bağlı, yarım ton, tını korunur: daha net, rubberband) }
"ses" virgülle birden çok Kokoro sesi olabilir ("af_sky,af_nova": ortalaması, yeni tını).
Her biten iş için stdout'a "OK <sıra>", hata için "HATA <sıra> <ileti>" yazar.

Ses işleme (her dosyada aynı, ffmpeg'e bağımlı olmayan kısım numpy'de):
  * baştaki/sondaki sessizlik kırpılır, başa 60 ms sona 150 ms boşluk konur
    (telefonda ilk hece kesilmesin, art arda cümleler yapışmasın)
  * yükseklik: konuşulan kısmın RMS'i -20 dBFS'e, tepe en çok -1,5 dBFS
  * MP3: 44,1 kHz mono 48 kbps (8.500 cümle; 64 kbps 108 MB ediyordu, konuşmada fark duyulmaz)
"""
import json, os, subprocess, sys, tempfile

import numpy as np
import soundfile as sf

SR = 24000
HEDEF_RMS = 10 ** (-20 / 20)
TEPE = 10 ** (-1.5 / 20)


def isle(ses):
    ses = np.asarray(ses, dtype=np.float32)
    if ses.size == 0:
        return ses
    esik = max(1e-4, float(np.abs(ses).max()) * 0.02)
    dolu = np.where(np.abs(ses) > esik)[0]
    if dolu.size:
        ses = ses[max(0, dolu[0] - int(0.01 * SR)): dolu[-1] + int(0.03 * SR)]
    pencere = int(0.02 * SR)
    kare = ses[: len(ses) // pencere * pencere].reshape(-1, pencere) if len(ses) >= pencere else ses.reshape(1, -1)
    enerji = np.sqrt((kare ** 2).mean(axis=1))
    konusma = enerji[enerji > enerji.max() * 0.1] if enerji.size else enerji
    rms = float(np.sqrt((konusma ** 2).mean())) if konusma.size else 0.0
    if rms > 0:
        ses = ses * (HEDEF_RMS / rms)
    tepe = float(np.abs(ses).max())
    if tepe > TEPE:
        ses = ses * (TEPE / tepe)
    return np.concatenate([np.zeros(int(0.06 * SR), np.float32), ses, np.zeros(int(0.15 * SR), np.float32)])


def mp3(ses, cikti, perde=0.0, perde2=0.0):
    os.makedirs(os.path.dirname(cikti), exist_ok=True)
    fd, wav = tempfile.mkstemp(suffix='.wav')
    os.close(fd)
    try:
        sf.write(wav, ses, SR, subtype='PCM_16')
        gecici = cikti + '.yaziliyor.mp3'
        # perde: örnekleme hızıyla perde + ses yolu birlikte kayar (çizgi film çocuğu/yaşlısı), atempo süreyi geri alır
        f = 2 ** (perde / 12)
        zincir = ['asetrate=%d,aresample=%d,atempo=%.5f' % (round(SR * f), SR, 1 / f)] if perde else []
        # perde2: tını (formant) yerinde kalır; perdenin çoğu buradan verilirse çocuk sesi bulanıklaşmaz
        if perde2:
            zincir.append('rubberband=pitch=%.5f:formant=preserved' % (2 ** (perde2 / 12)))
        suz = ['-af', ','.join(zincir)] if zincir else []
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav] + suz + ['-ar', '44100', '-ac', '1',
                        '-codec:a', 'libmp3lame', '-b:a', '48k', gecici], check=True)
        os.replace(gecici, cikti)  # yarım dosya hiçbir zaman asıl adla kalmaz
    finally:
        os.remove(wav)


def main():
    is_ = json.load(open(sys.argv[1], encoding='utf-8'))
    from kokoro import KPipeline  # yavaş yüklenir; iş dosyası hatalıysa beklemeden düşsün
    ses_adi, hiz, perde = is_['ses'], float(is_.get('hiz', 1.0)), float(is_.get('perde', 0))
    perde2 = float(is_.get('perde2', 0))
    boru = KPipeline(lang_code=ses_adi[0], repo_id='hexgrad/Kokoro-82M')  # 'a' Amerikan, 'b' İngiliz
    hepsi = []
    for i, x in enumerate(is_['isler']):
        try:
            parca = [np.asarray(a, dtype=np.float32) for _, _, a in boru(x['metin'], voice=ses_adi, speed=hiz) if a is not None]
            if not parca:
                raise RuntimeError('ses çıkmadı')
            ses = isle(np.concatenate(parca))
            if x.get('cikti'):
                mp3(ses, x['cikti'], perde, perde2)
            hepsi.append(ses)
            print('OK', i, flush=True)
        except Exception as e:  # tek cümle bütün koşuyu düşürmesin
            print('HATA', i, str(e).replace('\n', ' ')[:200], flush=True)
    if is_.get('birlesik') and hepsi:
        bosluk = np.zeros(int(0.6 * SR), np.float32)
        mp3(np.concatenate([p for s in hepsi for p in (s, bosluk)]), is_['birlesik'], perde, perde2)


if __name__ == '__main__':
    main()
