'use strict';
/* KAYNAK GÜVENİLİRLİĞİ · ölçüm koşucusu. node tests/kaynak-guvenilirlik-olc.js <küme.js> [--urun yeni|once] [--cikti dosya.json]
   Ağ yok: fetch/net/http/https bu süreçte reddedilir, olumsuz bir deneme bunu doğrular; sayaçlar çıktıda. */
const fs = require('fs'), path = require('path');
const SAYAC = { yerel: 0, olumsuz: 0, engellenen: 0, gercekSaglayici: 0, uretim: 0 };
const deny = (ad) => function () { SAYAC.engellenen++; throw new Error('AG_KAPALI:' + ad); };
global.fetch = deny('fetch'); require('net').Socket.prototype.connect = deny('net'); require('http').request = deny('http'); require('https').request = deny('https');
try { global.fetch('https://example.invalid/'); } catch (e) { if (/AG_KAPALI/.test(String(e))) SAYAC.olumsuz++; }
const olumsuzEngellenen = SAYAC.engellenen; SAYAC.engellenen = 0;
const K = require('./_kg-olc.js');
const arg = process.argv.slice(2); const kume = path.resolve(arg[0]); const urun = (arg.indexOf('--urun') >= 0 ? arg[arg.indexOf('--urun') + 1] : 'yeni'); const cikti = arg.indexOf('--cikti') >= 0 ? arg[arg.indexOf('--cikti') + 1] : '';
const L = require(kume); SAYAC.yerel = L.length;
const R = K.degerle(urun, L), Z = K.ozetle(R, path.basename(kume));
const out = { kume, urun, vaka: L.length, ozet: Z, ag: Object.assign({}, SAYAC, { olumsuzEngellenen }), sonuclar: R };
if (cikti) fs.writeFileSync(cikti, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ ozet: Z, ag: out.ag }, null, 1));
R.filter((x) => !x.dogru).forEach((x) => console.log('  YANLIŞ ' + x.id + ' [' + x.set + '] ' + x.tur + ' ' + (x.gozlem || (x.rows || []).map((r) => r.k + ':' + r.tur + '/' + r.rol + '(' + r.sv + ')').join(' '))));
