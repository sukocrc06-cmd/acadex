/* ==========================================================================
   ACADIA · komut satırı (tools/acadia/acadia.js), 22.12.2026
     node tools/acadia/acadia.js durum                          Ollama ve modeller
     node tools/acadia/acadia.js ielts reading --adet 2         2 tam Reading taslağı
     node tools/acadia/acadia.js ielts listening --gece         denetimden geçmeyen parça gpt-oss-20b ile yeniden
     node tools/acadia/acadia.js ielts task1|task2|speaking [--tur cizgi] [--konu "…"]
   Çıktı Supabase'de taslaktır: Yönetim paneli › IELTS içerik'te okuyup yayınlarsın.
   Ortam: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (dosyaya yazma).
   ========================================================================== */
'use strict';
const { AYAR, ollamaDurum, acadia } = require('./cekirdek.js');
const arg = process.argv.slice(2), bayrak = {}, konumsal = [];
for (let i = 0; i < arg.length; i++) { if (arg[i].startsWith('--')) { const ad = arg[i].slice(2); bayrak[ad] = arg[i + 1] && !arg[i + 1].startsWith('--') ? arg[++i] : true; } else konumsal.push(arg[i]); }
(async function () {
  const d = await ollamaDurum();
  if (konumsal[0] === 'durum' || !konumsal.length) {
    console.log('Ollama: ' + (d.calisiyor ? 'çalışıyor' : 'ÇALIŞMIYOR (' + AYAR.ollama + ')') + '\nModeller: ' + (d.modeller.join(', ') || 'yok') + '\nHızlı: ' + AYAR.hizli + ' · Güçlü: ' + AYAR.guclu);
    if (!konumsal.length) console.log('\nKullanım: node tools/acadia/acadia.js ielts reading|listening|task1|task2|speaking [--adet N] [--gece] [--konu "…"] [--tur …]');
    return;
  }
  if (konumsal[0] !== 'ielts') throw new Error('şimdilik yalnız "ielts" (YDS ve TOEFL sonraki fazlarda)');
  if (!d.calisiyor) throw new Error('Ollama çalışmıyor: uygulamayı aç');
  const bolum = konumsal[1], adet = Math.max(1, Number(bayrak.adet) || 1), A = acadia(), ozet = [];
  for (let i = 1; i <= adet; i++) {
    const t0 = Date.now(); console.log('\n— ' + bolum + ' ' + i + '/' + adet + ' —');
    let t;
    if (bolum === 'reading' || bolum === 'listening') t = await A.tamDeneme(bolum, null, { gece: !!bayrak.gece });
    else if (['task1', 'task2', 'speaking'].includes(bolum)) t = (await A.tek({ bolum, tur: bayrak.tur === true ? '' : bayrak.tur, konu: bayrak.konu === true ? '' : bayrak.konu, motor: bayrak.gece ? 'guclu' : '' }, null)).taslak;
    else throw new Error('bölüm: reading, listening, task1, task2 ya da speaking');
    ozet.push((t.durum === 'hazir' ? '✓ ' : '✗ ') + t.baslik + ' · ' + t.durum + ' · ' + Math.round((Date.now() - t0) / 60000) + ' dk');
    (t.hatalar || []).slice(0, 5).forEach((h) => console.log('  - ' + h));
  }
  console.log('\nÖzet:\n' + ozet.join('\n') + '\n\nYönetim paneli › IELTS içerik › Taslaklar bölümünde okuyup yayınla.');
})().catch((e) => { console.error('HATA: ' + (e && e.message || e)); process.exit(1); });
