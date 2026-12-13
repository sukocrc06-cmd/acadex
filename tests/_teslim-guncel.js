'use strict';
/* #96-E2E: gerçek üretim akışını tarayıcıda taklit eden testler ESKİ sürümde kaydedilmiş sunucu yanıtlarını (tests/fixtures/sunum-9x-*.json) oynatır.
   O kayıtlarda teslim kapısı (engine.kapi) ve derleme kimliği yoktur; güncel istemci böyle bir yanıtı "eski Edge" sayar ve hazır teslim vermez
   (tests/sunum-96-e2e.js S7). Konusu teslim kapısı OLMAYAN testler, güncel sunucunun her yanıtta gönderdiği bu üç alanı taklit yanıta ekler
   (#95-R4'teki engine.ek ile aynı gerekçe). Sürüm ve derleme kaynaktan okunur: sabit yazılmaz. Kapı "denetim tamam, iddia yok" TAKLİT durumudur. */
const { readSource } = require('./_ts-extract.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const TESLIM = { surum: +/const SUNUM_SURUM = (\d+);/.exec(SRV)[1], derleme: /const SUNUM_DERLEME = "([^"]+)";/.exec(SRV)[1], kapi: { denetim: 'tamam', iddia: 0, denetlenen: 0, destek: 0, cikan: 0, notCikan: 0, bos: 0 } };
module.exports = { TESLIM };
