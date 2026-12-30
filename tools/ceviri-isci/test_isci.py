"""python test_isci.py · yapay sayfalarla boru hattı denemesi (gerçek belge doğruluğunu ÖLÇMEZ)"""
import os, sys, tempfile, unittest, shutil
from PIL import Image, ImageDraw, ImageFont, features
import pypdfium2 as pdfium
import isci as I
D = tempfile.mkdtemp(); OSM = ['محروسه قسطنطينيه ده واقع محكمه', 'دون كی غزته لرده نشر اولنان', 'چوجق پدرينه گلدی و كتابی ویردی']
F = [f for f in ('/usr/share/fonts/opentype/fonts-hosny-amiri/Amiri-Regular.ttf', '/usr/share/fonts/truetype/fonts-hosny-amiri/amiri-regular.ttf', '/usr/share/fonts/truetype/fonts-hosny-amiri/Amiri-Regular.ttf') if os.path.exists(f)]
L = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
def resim(S, font, rtl=False):
    im = Image.new('L', (1654, 1000), 255); c = ImageDraw.Draw(im); f = ImageFont.truetype(font, 60)
    for i, s in enumerate(S): c.text((1500 if rtl else 150, 150 + i * 160), s, 0, font=f, anchor='ra' if rtl else 'la', **({'direction': 'rtl'} if rtl else {}))
    return im
def kaydet(ad, im): p = os.path.join(D, ad); im.save(p, resolution=200); return p
class T(unittest.TestCase):
    def test_taranmis_latince(self):
        p = kaydet('lat.pdf', resim(['Puella rosam amat.', 'Gallia est omnis divisa'], L)); r = I.isle(p, 'latin')['sayfalar'][0]
        self.assertEqual((r['tur'], r['durum']), ('taranmis', 'completed')); self.assertLess(I.olc('Puella rosam amat. Gallia est omnis divisa', ' '.join(s['ham'] for s in r['satirlar']))['CER'], .05)
        self.assertTrue(all(0 <= s['guven'] <= 1 and s['kutu'][2] > s['kutu'][0] for s in r['satirlar']))
    def test_dijital(self):
        d = pdfium.PdfDocument.new(); d.new_page(595, 842); p = os.path.join(D, 'bos.pdf'); d.save(p); self.assertEqual(I.isle(p, 'latin')['sayfalar'][0]['tur'], 'bos')
        if shutil.which('cupsfilter') or shutil.which('ps2pdf'):
            q = os.path.join(D, 'd.ps'); open(q, 'w').write('%!PS\n/Times-Roman findfont 14 scalefont setfont 72 700 moveto (Gallia est omnis divisa in partes tres quarum) show showpage'); o = os.path.join(D, 'd.pdf'); os.system(f'ps2pdf {q} {o}')
            r = I.isle(o, 'latin')['sayfalar'][0]; self.assertEqual(r['tur'], 'dijital'); self.assertIn('Gallia', r['satirlar'][0]['ham']); self.assertIsNone(r['satirlar'][0]['guven'])
    def test_bozuk(self):
        for ad, ic, kod in (('x.pdf', b'merhaba', 'pdf_degil'), ('y.pdf', b'%PDF-1.4 bozuk', 'bozuk')):
            p = os.path.join(D, ad); open(p, 'wb').write(ic)
            with self.assertRaises(I.IsHatasi) as e: I.pdf_ac(p)
            self.assertEqual(e.exception.kod, kod)
    def test_model_yoksa_uydurma_yok(self):
        if not F: self.skipTest('Amiri yok')
        r = I.isle(kaydet('o.pdf', resim(OSM, F[0], features.check('raqm'))), 'osmanlica-matbu')['sayfalar'][0]; self.assertEqual((r['durum'], r['hata']), ('failed', 'model_yok')); self.assertNotIn('satirlar', r)
    def test_olcum(self): self.assertEqual(I.olc('kız gülü sever', 'kız gulu sever'), {'CER': .1429, 'WER': .3333})
unittest.main() if __name__ == '__main__' else None
