/* node ceviri/tarih/kaynak/derle.js <ham klasörü> → ../sozluk.js
   Ham kaynaklar (depoda yok, bir kez derlenir): dil/ottoDict.csv, dil/turkDict.csv (joom/dilacar, MIT) · ben/veri/derleme/ingilizce_ceviri.json içindeki "osmanli" bölümü (İngilizce Vikisözlük, CC BY-SA 4.0; Türkçe karşılıklar Bengü katkıcıları, CC BY-SA 4.0)
   · zem.dict (Zemberek sözlüğü, Apache-2.0) · freq.txt (hermitdave/FrequencyWords, CC BY-SA 4.0) · u1 (UD Ottoman Turkish-BOUN, yalnız "train" bölümü ve denetim dışı bırakılan cümleler; CC BY-SA 4.0)
   Bu yüzden çıkan sozluk.js bir bütün olarak CC BY-SA 4.0'dır. sabit.txt ve anlam.txt Acadex derlemesidir. Kanar, Devellioğlu, Kubbealtı gibi telifli sözlüklerden hiçbir şey alınmaz. */
'use strict';
const fs = require('fs'), path = require('path'), O = require('../motor.js'), HAM = process.argv[2]; if (!HAM) throw new Error('ham klasörü ver');
const oku = (f) => fs.readFileSync(path.join(HAM, f), 'utf8').replace(/\r/g, ''), yer = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r/g, '').split('\n').filter((s) => s.trim() && s[0] !== '#');
/* anlam: okunuş|günümüz karşılığı */
const ANLAM = new Map(fs.existsSync(path.join(__dirname, 'anlam.txt')) ? yer('anlam.txt').map((s) => { const [l, a] = s.split('|'); return [O.duz(l), a]; }) : []);
const S = new Map(); const ek = (a, l, an) => { a = a.replace(/ي/g, 'ی').trim(); l = l.trim().replace(/iyye/g, 'iye').replace(/iyy([âa])/g, 'iy$1'); if (!l || !a || /[^\u0600-\u06FF\s\u200c]/.test(a)) return; const k = O.norm(a) + '|' + O.duz(l), v = S.get(k); if (v) { if (!v.an && an) v.an = an; if (/[âîû]/.test(l)) v.l = l; } else S.set(k, { a, l, an: an || '' }); };
oku('dil/ottoDict.csv').split('\n').forEach((s) => { const m = s.match(/^"(.*?)","(.*?)"$/); if (m && O.norm(m[2]).length && m[1].length < 40) ek(m[2], m[1]); });
const CEV = { ā: 'â', ī: 'î', ū: 'û', ō: 'o', ḳ: 'k', q: 'k', š: 'ş', ḥ: 'h', ʿ: '', ʾ: '', ʹ: '', ṣ: 's', ṭ: 't', ẓ: 'z', ž: 'j', ġ: 'ğ', ṯ: 's', ḫ: 'h', ŋ: 'n', ñ: 'n', é: 'e', ä: 'e', x: 'h', w: 'v' };
JSON.parse(oku('ben/veri/derleme/ingilizce_ceviri.json')).osmanli.forEach((x) => { let l = [...x.baslik.replace(/^['’]/, '')].map((c) => CEV[c] ?? c).join('').replace(/['’](?=[a-zâîû])/g, ''); if (/[^a-zA-ZçğıöşüâîûÇĞİÖŞÜÂÎÛ' -]/.test(l)) return; const an = [...new Set((x.tr || []).flatMap((t) => t.split(/,\s*/)))].filter((t) => t.length < 40).slice(0, 4).join(', '); ek(x.osmanli, l, an); });
/* 'k' olarak yazılan ama ünlü öncesi yumuşayan yazımlar sözlükte olduğu gibi kalır */
yer('sabit.txt'); for (const v of S.values()) { const c = ANLAM.get(O.duz(v.l)); if (c) v.an = c; }
/* anlam.txt'de olup yazımı kaynaklarda bulunmayanlar: üçüncü sütun yazım */
if (fs.existsSync(path.join(__dirname, 'anlam.txt'))) yer('anlam.txt').forEach((s) => { const [l, a, y] = s.split('|'); if (y) ek(y, l, a); });

/* Arapça sıfatların dişil biçimi (umûmî → umûmiye): tamlamalarda çok geçer, anlamı sıfatla aynıdır */
for (const v of [...S.values()]) if (/[^aeiîâûı]î$/.test(v.l) && /[یي]$/.test(v.a) && !/[\s-]/.test(v.l) && v.l.length > 3) ek(v.a + 'ه', v.l.slice(0, -1) + 'iye', v.an ? v.an.split(';')[0] + ' (dişil sıfat)' : '');

/* bilinen Latin sözcükler */
const F = new Map(); let mx = 0; oku('freq.txt').split('\n').forEach((s, i) => { const [w, n] = s.split(' '); if (n && /^[a-zçğıöşüâîû]+$/.test(w) && w.length > 1 && !/^[bcçdfgğhjklmnprsştvyz]{2}|(.)\1\1|[aeıioöuü]{2}$|^[aeıioöuü]{2}|[bcçdfgğhjklmpsştvz]y$|ck|[bcçdfgğhjklmnprsştvyz]{4}/.test(w)) { F.set(w, Math.log(+n)); mx = Math.max(mx, Math.log(+n)); } });
const c10 = (w) => Math.round(10 * (F.has(w) ? mx - F.get(w) : mx - 1)); const W = new Map(), SIKF = new Set('ol et olun edil eyle bulun ver gel git al yap de gör bil iste kal çık var buyur kıl et düş tut yaz oku söyle başla geç'.split(' ').map((x) => x + '+'));
oku('zem.dict').split('\n').forEach((s) => { const m = s.match(/^([a-zçğıöşüâîû]+)(?:\s+\[(.*)\])?$/); if (!m || m[1].length < 2) return; const [, w, b = ''] = m; if (/Abbrv|Vulgar|Dup/.test(b)) return; const fiil = /m[ae]k$/.test(w) && (!b || (/^A:/.test(b) && !/P:|Voicing(?!,)$/.test(b))) && !/^(yemek|çakmak|ekmek|ırmak|parmak|tokmak|kaymak|damak|yamak|basamak|kaçamak|oymak|ilmek|emek|demek)$/.test(w), k = fiil ? w.slice(0, -3) + '+' : w; const bl = (/Voicing/.test(b) && !/NoVoicing/.test(b) ? 'V' : '') + (/NoVoicing/.test(b) ? 'N' : '') + (/LastVowelDrop/.test(b) ? 'D' : '') + (/InverseHarmony/.test(b) ? 'X' : '') + (/Doubling/.test(b) ? 'B' : '') + (/P:Adj/.test(b) ? 'A' : ''); if (!W.has(k)) W.set(k, { c: fiil && SIKF.has(k) ? 15 : Math.min(c10(w), fiil ? 90 : 150), b: bl }); });
/* çekimli yaygın biçimler (Y): sözlük kökü değildir, yalnız bütün sözcük olarak aranır */
let ny = 0; for (const [w] of F) if (!W.has(w) && w.length > 2 && ny < 26000) { W.set(w, { c: c10(w), b: 'Y' }); ny++; }
for (const v of S.values()) { const l = O.KUC(v.l); if (!/[\s-]/.test(l) && !W.has(l) && !W.has(O.duz(l))) W.set(l, { c: 130, b: 'S' }); }

/* UD: öğrenme bölümü (train + test'in ilk 150 cümlesi); kalan 250 cümle yalnız ölçüm için ayrıdır (tests/ceviri-osmanlica-olcum.js) */
const ud = (f) => oku(f).split('\n\n').map((b) => b.split('\n').filter((l) => /^\d+(-\d+)?\t/.test(l)).map((l) => l.split('\t')).map((p) => [p[1], (p[9] || '').split('|')[0].trim()]).filter((p) => /[\u0600-\u06FF]/.test(p[1]) && /[a-zçğıöşü]/i.test(p[0]))).filter((x) => x.length);
const EGT = [...ud('u1/ota_boun-ud-train.conllu'), ...ud('u1/ota_boun-ud-test.conllu').slice(0, 150)];

/* yazım olasılıkları: Viterbi eğitimi */
const CIFT = []; for (const v of S.values()) if (!/[\s-‌]/.test(v.a + v.l)) CIFT.push([O.KUC(v.l).replace(/[’']/g, ''), O.norm(v.a), 1]); for (const c of EGT) for (const [l, a] of c) CIFT.push([O.KUC(l).replace(/[’'-]/g, ''), O.norm(a).replace(/[\s\u200c]/g, ''), 6]);
const BAS = { a: 'ا,آ,ه,', â: 'ا,آ,', e: ',ه,ا', ı: 'ى,,ا', i: 'ى,,ا', î: 'ى,اى', o: 'و,او', ö: 'و,او', u: 'و,او,', ü: 'و,او,', û: 'و,او', b: 'ب', p: 'پ,ب', t: 'ت,ط,د', d: 'د,ط,ت,ض', k: 'ك,ق,غ', g: 'ك,غ', ğ: 'غ,ك', c: 'ج,چ', ç: 'چ,ج', s: 'س,ص,ث', z: 'ز,ذ,ظ,ض', ş: 'ش', j: 'ژ', f: 'ف', v: 'و', y: 'ى', h: 'ح,ه,خ', l: 'ل', m: 'م', n: 'ن,ك', r: 'ر' };
let P = { _: { ع: 1.5, ا: 3.5, ه: 4, و: 4, ى: 3 } }; for (const [l, A] of Object.entries(BAS)) for (const k of 'aâeıiîoöuûü'.includes(l) ? [l, l + 'B', l + 'S'] : [l]) { P[k] = {}; A.split(',').forEach((a, i) => { P[k][a] = 1 + i * .5; }); }
for (let t = 0; t < 7; t++) { const kn = O.Kanal(P), N = {}; let top = 0, ok = 0; for (const [l, a, w] of CIFT) { const y = kn(l, a, 40, true); if (!y) continue; let c = 0; y.forEach(([s, x]) => { if (s === '2') return; c += (P[s] && P[s][x] !== undefined ? P[s][x] : 8); }); if (c > 5 + a.length * 3.2) continue; ok++; top += c; for (const [s, x] of y) { if (s === '2') continue; (N[s] = N[s] || {})[x] = (N[s][x] || 0) + w; } } const nl = Object.values(N).reduce((q, m, i) => q, 0); const Y = {}; const harfT = Object.entries(N).filter(([s]) => s !== '_').reduce((q, [, m]) => q + Object.values(m).reduce((x, y) => x + y, 0), 0); for (const [s, m] of Object.entries(N)) { const T = s === '_' ? harfT : Object.values(m).reduce((x, y) => x + y, 0); Y[s] = {}; for (const [x, n] of Object.entries(m)) if (n > 2) Y[s][x] = +(-Math.log(n / (T + 1))).toFixed(2); } P = Y; console.log('tur', t, 'çift', ok, '/', CIFT.length, 'ort', (top / ok).toFixed(2)); }

/* yan yana gelme: öğrenme cümlelerinden */
const T1 = {}, T2 = {}; let NN = 0; for (const c of EGT) { let o = null; for (const [l] of c) { const d = O.duz(l); T1[d] = (T1[d] || 0) + 1; NN++; if (o) { const k = o + ' ' + d; T2[k] = (T2[k] || 0) + 1; } o = d; } } const IK = Object.entries(T2).filter(([, n]) => n > 1).map(([k, n]) => { const [a, b] = k.split(' '); return [k, Math.log(n * NN / (T1[a] * T1[b]))]; }).filter((x) => x[1] > .5).map(([k, v]) => k + '=' + Math.min(4, v).toFixed(1));

const V = { sozluk: [...S.values()].sort((a, b) => (a.l < b.l ? -1 : 1)).map((v) => v.a + '|' + v.l + (v.an ? '|' + v.an.replace(/[|\n]/g, ' ') : '')).join('\n'), sozcuk: [...W].map(([w, v]) => w + v.c + v.b).join('\n'), sabit: yer('sabit.txt').join('\n'), kanal: P, ikili: IK.join('\n'), agirlik: { ek: 2.2, sik: 1, yok: 1.5, soz: .19, sozs: .26, kan: .45, uc: 1.5, um: [.8, .4, 1.28] } };
fs.writeFileSync(path.join(__dirname, '..', 'sozluk.js'), '/* Acadex Osmanlıca sözlük verisi · CC BY-SA 4.0 · kaynaklar: joom/dilacar (MIT); İngilizce Vikisözlük ve Bengü katkıcıları (CC BY-SA 4.0); Zemberek (Apache-2.0); FrequencyWords (CC BY-SA 4.0); UD Ottoman Turkish-BOUN (CC BY-SA 4.0). ELLE DÜZENLENMEZ: kaynak/derle.js üretir. */\n(function(k,v){if(typeof module==="object"&&module.exports)module.exports=v;else k.OSMVERI=v;})(typeof self!=="undefined"?self:this,' + JSON.stringify(V) + ');\n');
console.log('sözlük', S.size, 'anlamlı', [...S.values()].filter((v) => v.an).length, 'sözcük', W.size, 'ikili', IK.length, 'boy', Math.round(fs.statSync(path.join(__dirname, '..', 'sozluk.js')).size / 1024) + ' KB');
