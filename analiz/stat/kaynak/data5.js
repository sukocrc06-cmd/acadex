/* ===== Acadex Stat — Faz 5: veri yönetimi, dışa aktarma, komutlar, sihirbaz, yapay zekâ ===== */
function logCmd(c) { if (!S.ds) return; (S.ds.log = S.ds.log || []).push(c); if (S.ds.log.length > 500) S.ds.log.shift(); }
function refreshActive() {
  if (!S.ds) { DS.setActive(null); return; }
  const N = DS.N(); let base = null; const f = S.ds.filter;
  if (f) {
    if (f.type === 'expr') { try { const c = DS.withAll(() => compileExpr(f.expr)); base = []; for (let r = 0; r < N; r++) { const x = c.f(r); if (isFinite(x) && x) base.push(r); } } catch (e) { S.ds.filter = null; APP.toast('Filtre koşulu artık geçerli değil ve kaldırıldı: ' + esc(e.message), 5000); } }
    else if (f.type === 'mask') { base = []; for (let r = 0; r < N; r++) if (f.mask[r]) base.push(r); }
    else if (f.type === 'range') { base = []; for (let r = Math.max(0, f.from - 1); r < Math.min(N, f.to); r++) base.push(r); }
  }
  const wn = S.ds.weight, wi = wn ? DS.idx(wn) : -1;
  if (wi >= 0) { const wc = S.ds.cols[wi], wv = S.ds.vars[wi], src = base || [...Array(N).keys()], out = []; src.forEach(r => { const x = wc[r]; if (typeof x === 'number' && !DS.isMiss(wv, x) && x > 0) { const k = Math.round(x); for (let i = 0; i < k; i++) out.push(r); } }); base = out; }
  else if (wn) S.ds.weight = null;
  DS.setActive(base);
}
const radio = (name, opts, cur) => opts.map(([v, l]) => `<label class="chk"><input type="radio" name="${name}" value="${v}" ${cur === v ? 'checked' : ''}>${l}</label>`).join('');
const varSelect = (id, filter, cur, none) => `<select id="${id}">${none ? `<option value="">${none}</option>` : ''}${S.ds.vars.filter(filter).map(v => `<option value="${esc(v.name)}" ${cur === v.name ? 'selected' : ''}>${esc(v.name)}${v.label ? ' — ' + esc(v.label) : ''}</option>`).join('')}</select>`;
const done = msg => { APP.toast(msg); };

/* ---------- vaka seç / böl / ağırlık / sırala ---------- */
function dlgSelect() {
  const f = S.ds.filter || {}; const cur = f.type || 'all';
  const s = dialog('Vakaları seç (filtre)', `<div class="help">Seçilmeyen vakalar silinmez; yalnızca analizlerin dışında kalır ve veri görünümünde soluk/üstü çizili gösterilir. Dönüştürmeler her zaman tüm vakalara uygulanır.</div>
    <div class="opts">${radio('sel', [['all', 'Tüm vakalar (filtre yok)'], ['expr', 'Koşulu sağlayan vakalar'], ['sample', 'Rastgele örneklem'], ['range', 'Vaka aralığı']], cur === 'mask' ? 'sample' : cur)}</div>
    <label class="f">Koşul (ör. cinsiyet = 1 AND yas >= 20)<textarea id="ex">${esc(f.expr || '')}</textarea></label>
    <div class="row2"><label class="f">Örneklem yüzdesi<input type="number" id="pc" value="${f.pct || 50}" min="1" max="99"></label><label class="f">Tohum (seed)<input type="number" id="sd" value="${f.seed || 20261216}"></label></div>
    <div class="row2"><label class="f">İlk vaka<input type="number" id="fr" value="${f.from || 1}" min="1"></label><label class="f">Son vaka<input type="number" id="to" value="${f.to || DS.N()}" min="1"></label></div>`, s => {
    const t = $('input[name=sel]:checked', s).value;
    if (t === 'all') { S.ds.filter = null; logCmd('FILTER OFF.'); }
    else if (t === 'expr') { const e = $('#ex', s).value.trim(); try { compileExpr(e); } catch (er) { return er.message; } S.ds.filter = { type: 'expr', expr: e }; logCmd(`FILTER BY ${e}.`); }
    else if (t === 'sample') { const p = +$('#pc', s).value, sd = +$('#sd', s).value || 1; if (!(p > 0 && p < 100)) return 'Yüzde 1–99 arasında olmalı.'; const r = ST.rng(sd), mask = Array.from({ length: DS.N() }, () => r() < p / 100); S.ds.filter = { type: 'mask', mask, pct: p, seed: sd }; logCmd(`* SAMPLE ${p}% (tohum ${sd}) menüden uygulandı.`); }
    else { const a = +$('#fr', s).value, b = +$('#to', s).value; if (!(a >= 1 && b >= a)) return 'Geçerli bir aralık girin.'; S.ds.filter = { type: 'range', from: a, to: b }; logCmd(`* SELECT IF $CASENUM ${a}–${b} menüden uygulandı.`); }
    refreshActive(); done(S.ds.filter ? `Filtre uygulandı: ${DS.active ? DS.active.length : DS.N()} / ${DS.N()} vaka etkin.` : 'Filtre kaldırıldı; tüm vakalar etkin.');
  });
  $('#ex', s).oninput = () => { $('input[value=expr]', s).checked = true; };
}
function dlgSplit() {
  dialog('Dosyayı böl (split file)', `<div class="help">Bölme açıkken her analiz, seçilen değişkenin her grubu için ayrı ayrı çalıştırılır ve çıktılar grup başlıklarıyla düzenlenir (SPSS'teki "Çıktıyı gruplara göre düzenle").</div><label class="f">Gruplama değişkeni${varSelect('sv', () => true, S.ds.split, 'Bölme yok — tüm vakaları birlikte analiz et')}</label>`, s => { const v = $('#sv', s).value || null; S.ds.split = v; logCmd(v ? `SPLIT BY ${v}.` : 'SPLIT OFF.'); done(v ? `Dosya "${esc(v)}" değişkenine göre bölündü.` : 'Bölme kapatıldı.'); });
}
function dlgWeight() {
  dialog('Vakaları ağırlıklandır', `<div class="help">Frekans ağırlığı: her vaka ağırlık değeri kadar tekrar sayılır (ör. özet tablo olarak girilmiş veriler). Ondalıklı ağırlıklar en yakın tam sayıya yuvarlanır; 0, negatif veya eksik ağırlıklı vakalar dışarıda kalır.</div><label class="f">Ağırlık değişkeni${varSelect('wv', v => v.type === 'numeric', S.ds.weight, 'Ağırlık yok')}</label>`, s => { const v = $('#wv', s).value || null; S.ds.weight = v; logCmd(v ? `WEIGHT BY ${v}.` : 'WEIGHT OFF.'); refreshActive(); done(v ? `Vakalar "${esc(v)}" ile ağırlıklandırıldı (etkin N = ${DS.n()}).` : 'Ağırlıklandırma kapatıldı.'); });
}
function sortCases(name, desc) {
  const i = DS.idx(name); if (i < 0) throw new Error('Değişken bulunamadı: ' + name); const col = S.ds.cols[i], N = DS.N();
  const ord = [...Array(N).keys()].sort((a, b) => { const x = col[a], y = col[b]; if (x === null || x === undefined) return 1; if (y === null || y === undefined) return -1; const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'tr'); return (desc ? -c : c) || a - b; });
  S.ds.cols = S.ds.cols.map(c => ord.map(r => c[r])); if (S.ds.filter && S.ds.filter.type === 'mask') S.ds.filter.mask = ord.map(r => S.ds.filter.mask[r]);
}
function dlgSort() { dialog('Vakaları sırala', `<label class="f">Sıralama değişkeni${varSelect('sv', () => true)}</label><div class="opts">${radio('dir', [['A', 'Artan'], ['D', 'Azalan']], 'A')}</div>`, s => { const v = $('#sv', s).value, d = $('input[name=dir]:checked', s).value === 'D'; sortCases(v, d); logCmd(`SORT ${v} ${d ? 'D' : 'A'}.`); done('Vakalar sıralandı.'); }); }

/* ---------- birleştirme ---------- */
async function parseFileDS(file) {
  const ext = file.name.split('.').pop().toLowerCase(); let ds;
  if (ext === 'sav') { const r = IO.readSav(await file.arrayBuffer()); ds = { vars: r.vars, cols: r.cols }; }
  else if (ext === 'xlsx' || ext === 'xls') { await loadXLSX(); const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true }); ds = IO.fromMatrix(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: null })); }
  else { const { rows, delim } = IO.parseCSV(await file.text(), ext === 'tsv' ? '\t' : null); ds = IO.fromMatrix(rows, { delim }); }
  ds.vars.forEach((v, i) => { v.measure = IO.guessMeasure(v, ds.cols[i]); v.valueLabels = v.valueLabels || {}; v.missing = v.missing || { values: [], range: null }; }); return ds;
}
function pickFile() { return new Promise(ok => dosyaSec('.sav,.csv,.txt,.tsv,.xlsx,.xls', ok)); }
async function mergeCases() {
  const f = await pickFile(); if (!f) return; let o; try { o = await parseFileDS(f); } catch (e) { return APP.toast('Dosya okunamadı: ' + esc(e.message), 5000); }
  const N = DS.N(), M = o.cols[0] ? o.cols[0].length : 0; let matched = 0, added = 0;
  S.ds.vars.forEach((v, i) => { const j = o.vars.findIndex(w => w.name.toLowerCase() === v.name.toLowerCase()); const src = j >= 0 ? o.cols[j] : null; if (j >= 0) matched++;
    if (src && v.type === 'numeric' && o.vars[j].type !== 'numeric') { v.type = 'string'; S.ds.cols[i] = S.ds.cols[i].map(x => x === null ? null : String(x)); if (v.measure === 'scale') v.measure = 'nominal'; }
    for (let r = 0; r < M; r++) { let x = src ? src[r] : null; if (x !== null && v.type === 'string') x = String(x); S.ds.cols[i].push(x); } });
  o.vars.forEach((w, j) => { if (S.ds.vars.some(v => v.name.toLowerCase() === w.name.toLowerCase())) return; S.ds.vars.push(w); S.ds.cols.push([...new Array(N).fill(null), ...o.cols[j]]); added++; });
  logCmd(`* ADD FILES: ${f.name} (${M} vaka eklendi) menüden uygulandı.`); changed(); renderAll(); APP.toast(`${M} vaka eklendi. ${matched} değişken eşleşti, ${added} yeni değişken oluşturuldu.`, 5000);
}
async function mergeVars() {
  const f = await pickFile(); if (!f) return; let o; try { o = await parseFileDS(f); } catch (e) { return APP.toast('Dosya okunamadı: ' + esc(e.message), 5000); }
  const common = S.ds.vars.filter(v => o.vars.some(w => w.name.toLowerCase() === v.name.toLowerCase()));
  dialog('Değişken ekle (anahtarla birleştir)', `<div class="help"><b>${esc(f.name)}</b>: ${o.cols[0] ? o.cols[0].length : 0} vaka, ${o.vars.length} değişken. Etkin dosyadaki her vaka için anahtar değeri eşleşen ilk satırın değişkenleri eklenir.</div><label class="f">Anahtar değişken<select id="key">${common.map(v => `<option>${esc(v.name)}</option>`).join('')}</select></label>${common.length ? '' : '<div class="err">Ortak değişken yok; anahtar seçilemez.</div>'}`, s => {
    const key = $('#key', s).value; if (!key) return 'Anahtar değişken gerekli.'; const ki = DS.idx(key), kj = o.vars.findIndex(w => w.name.toLowerCase() === key.toLowerCase()); const map = new Map(); o.cols[kj].forEach((x, r) => { const k = String(x); if (!map.has(k)) map.set(k, r); });
    const rowsOf = S.ds.cols[ki].map(x => map.has(String(x)) ? map.get(String(x)) : -1); let add = 0;
    o.vars.forEach((w, j) => { if (j === kj) return; let name = w.name; if (S.ds.vars.some(v => v.name.toLowerCase() === name.toLowerCase())) name = uniqueName(name + '_2'); S.ds.vars.push(Object.assign({}, w, { name })); S.ds.cols.push(rowsOf.map(r => r < 0 ? null : o.cols[j][r])); add++; });
    const un = rowsOf.filter(r => r < 0).length; logCmd(`* MATCH FILES: ${f.name} /BY ${key} menüden uygulandı.`); changed(); APP.toast(`${add} değişken eklendi. ${un} vakada anahtar eşleşmedi (eksik bırakıldı).`, 5000);
  });
}
function dlgAggregate() {
  dialog('Toplulaştır (aggregate)', `<div class="help">Seçilen gruplama değişkenlerine göre grup istatistiklerini hesaplar ve her vakaya kendi grubunun değerini yeni değişken olarak ekler (SPSS'te "etkin veri setine değişken ekle").</div><label class="f">Gruplama (break) değişkeni${varSelect('bv', () => true)}</label><div class="fl" style="font-size:.78rem;font-weight:700;color:var(--mute)">Özetlenecek değişkenler</div>${varChecklist(v => v.type === 'numeric')}<div class="row2"><label class="f">Fonksiyon<select id="fn"><option value="MEAN">Ortalama</option><option value="MEDIAN">Medyan</option><option value="SUM">Toplam</option><option value="SD">Std. sapma</option><option value="MIN">Minimum</option><option value="MAX">Maksimum</option><option value="N">Geçerli N</option></select></label><label class="chk" style="margin-top:22px"><input type="checkbox" id="nb" checked> Grup büyüklüğünü de ekle (N_BREAK)</label></div>`, s => {
    const b = DS.get($('#bv', s).value), names = checked(s), fn = $('#fn', s).value; if (!names.length && !$('#nb', s).checked) return 'En az bir değişken seçin.';
    const g = new Map(); b.col.forEach((x, r) => { const k = String(x); if (!g.has(k)) g.set(k, []); g.get(k).push(r); });
    const F = { MEAN: a => ST.mean(a), MEDIAN: a => ST.median(a), SUM: a => ST.sum(a), SD: a => a.length > 1 ? Math.sqrt(ST.variance(a)) : null, MIN: a => Math.min(...a), MAX: a => Math.max(...a), N: a => a.length }[fn];
    names.forEach(nm => { const it = DS.get(nm), col = new Array(DS.N()).fill(null); g.forEach(rows => { const v = rows.map(r => it.col[r]).filter(x => typeof x === 'number' && !DS.isMiss(it.v, x)); const val = v.length || fn === 'N' ? F(v) : null; rows.forEach(r => col[r] = val); }); APP.addVar({ name: uniqueName(`${nm}_${fn.toLowerCase()}`), label: `${fn} ${DS.title(it.v)} (${b.v.name} grubuna göre)`, type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); });
    if ($('#nb', s).checked) { const col = new Array(DS.N()).fill(null); g.forEach(rows => rows.forEach(r => col[r] = rows.length)); APP.addVar({ name: uniqueName('N_BREAK'), label: `Grup büyüklüğü (${b.v.name})`, type: 'numeric', decimals: 0, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); }
    logCmd(`* AGGREGATE /BREAK=${b.v.name} ${fn}(${names.join(' ')}) menüden uygulandı.`); done('Toplulaştırma değişkenleri eklendi.');
  });
}

/* ---------- ek dönüştürmeler ---------- */
const newVarOK = nm => /^[\p{L}][\p{L}\p{N}_.]*$/u.test(nm) && !DS.get(nm);
function dlgCount() {
  dialog('Vakalar içinde değerleri say', `<div class="help">Her vaka için seçilen değişkenlerden kaçının belirtilen değeri aldığını sayar (ör. "Kesinlikle katılıyorum" yanıtı sayısı veya eksik yanıt sayısı).</div><label class="f">Hedef değişken<input type="text" id="nm" value="sayim"></label>${varChecklist(() => true)}<label class="f">Sayılacak değerler (virgülle; aralık için 4-5; eksikler için "eksik")<input type="text" id="vals" value="5"></label>`, s => {
    const nm = $('#nm', s).value.trim(), names = checked(s); if (!newVarOK(nm)) return 'Geçerli ve kullanılmamış bir ad girin.'; if (!names.length) return 'Değişken seçin.';
    const parts = $('#vals', s).value.split(',').map(x => x.trim()).filter(Boolean); const tests = parts.map(p => { if (/^eksik$/i.test(p)) return { miss: true }; const m = p.match(/^(-?[\d.,]+)\s*-\s*(-?[\d.,]+)$/); if (m) return { lo: +m[1].replace(',', '.'), hi: +m[2].replace(',', '.') }; const n = Number(p.replace(',', '.')); return isFinite(n) ? { v: n } : { s: p }; });
    const its = names.map(DS.get), col = Array.from({ length: DS.N() }, (_, r) => its.reduce((c, it) => { const x = it.col[r]; return c + (tests.some(t => t.miss ? DS.isMiss(it.v, x) : x === null ? false : t.v !== undefined ? x === t.v : t.s !== undefined ? String(x) === t.s : typeof x === 'number' && x >= t.lo && x <= t.hi) ? 1 : 0); }, 0));
    APP.addVar({ name: nm, label: `Sayım: ${parts.join(', ')}`, type: 'numeric', decimals: 0, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); logCmd(`* COUNT ${nm} = ${names.join(' ')} (${parts.join(',')}) menüden uygulandı.`); done(`"${esc(nm)}" oluşturuldu.`);
  });
}
function dlgRank() {
  dialog('Vaka sıralama (rank)', `${varChecklist(v => v.type === 'numeric')}<div class="row2"><label class="f">Tür<select id="tp"><option value="rank">Sıra (eşitlerde ortalama)</option><option value="pct">Yüzdelik sıra</option><option value="ntile">N'lik dilim (ör. çeyrek)</option></select></label><label class="f">Dilim sayısı (N'lik)<input type="number" id="k" value="4" min="2"></label></div><div class="opts">${radio('dir', [['A', 'En küçük değere 1 ver'], ['D', 'En büyük değere 1 ver']], 'A')}</div>`, s => {
    const names = checked(s), tp = $('#tp', s).value, k = +$('#k', s).value || 4, desc = $('input[name=dir]:checked', s).value === 'D'; if (!names.length) return 'Değişken seçin.';
    names.forEach(nm => { const it = DS.get(nm), rows = [...Array(DS.N()).keys()].filter(r => typeof it.col[r] === 'number' && !DS.isMiss(it.v, it.col[r])); const vals = rows.map(r => desc ? -it.col[r] : it.col[r]), rk = ST.ranks(vals), n = rows.length, col = new Array(DS.N()).fill(null);
      rows.forEach((r, i) => col[r] = tp === 'rank' ? rk[i] : tp === 'pct' ? 100 * rk[i] / n : Math.min(k, Math.floor(rk[i] * k / (n + 1)) + 1));
      APP.addVar({ name: uniqueName((tp === 'rank' ? 'R' : tp === 'pct' ? 'P' : 'N') + nm), label: `${tp === 'rank' ? 'Sıra' : tp === 'pct' ? 'Yüzdelik sıra' : k + "'lık dilim"}: ${DS.title(it.v)}`, type: 'numeric', decimals: tp === 'ntile' ? 0 : 2, measure: tp === 'ntile' ? 'ordinal' : 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); });
    logCmd(`* RANK ${names.join(' ')} (${tp}) menüden uygulandı.`); done(`${names.length} sıra değişkeni oluşturuldu.`);
  });
}
function dlgAutorecode() {
  dialog('Otomatik yeniden kodla', `<div class="help">Metin (veya dağınık sayısal) değerleri 1'den başlayan ardışık kodlara çevirir; özgün değerler değer etiketi olur. Ör. şehir adları → 1 = Ankara, 2 = İstanbul…</div>${varChecklist(() => true)}`, s => {
    const names = checked(s); if (!names.length) return 'Değişken seçin.';
    names.forEach(nm => { const it = DS.get(nm), keys = [...new Set(it.col.filter(x => !DS.isMiss(it.v, x)))].sort((a, b) => typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'tr')); const map = new Map(keys.map((k, i) => [k, i + 1])), vl = {}; keys.forEach((k, i) => vl[String(i + 1)] = String(DS.lab(it.v, k)));
      APP.addVar({ name: uniqueName('A' + nm), label: DS.title(it.v) + ' (kodlanmış)', type: 'numeric', decimals: 0, measure: 'nominal', valueLabels: vl, missing: { values: [], range: null } }, it.col.map(x => map.has(x) ? map.get(x) : null)); });
    logCmd(`* AUTORECODE ${names.join(' ')} menüden uygulandı.`); done('Kodlanmış değişken(ler) eklendi.');
  });
}
function dlgBin() {
  dialog('Görsel gruplama (binning)', `<label class="f">Değişken${varSelect('bv', v => v.type === 'numeric')}</label><div class="row2"><label class="f">Yöntem<select id="mt"><option value="pct">Eşit sayıda vaka (yüzdeliklere göre)</option><option value="width">Eşit genişlik</option><option value="cut">Kendi kesim noktalarım</option></select></label><label class="f">Grup sayısı<input type="number" id="k" value="3" min="2" max="20"></label></div><label class="f">Kesim noktaları (yalnızca "kendi kesim noktalarım"; ör. 20, 25)<input type="text" id="cp"></label><label class="f">Yeni değişken adı<input type="text" id="nm" placeholder="ör. yas_grup"></label>`, s => {
    const it = DS.get($('#bv', s).value), nm = $('#nm', s).value.trim() || uniqueName(it.v.name + '_grup'); if (!newVarOK(nm)) return 'Geçerli ve kullanılmamış bir ad girin.';
    const vals = it.col.filter(x => typeof x === 'number' && !DS.isMiss(it.v, x)), srt = ST.sortNum(vals), k = Math.max(2, +$('#k', s).value || 3), mt = $('#mt', s).value; let cuts;
    if (mt === 'pct') cuts = Array.from({ length: k - 1 }, (_, i) => ST.pctH(srt, (i + 1) / k)); else if (mt === 'width') { const lo = srt[0], hi = srt[srt.length - 1]; cuts = Array.from({ length: k - 1 }, (_, i) => lo + (hi - lo) * (i + 1) / k); } else { cuts = $('#cp', s).value.split(/[,;\s]+/).filter(Boolean).map(x => +x.replace(',', '.')); if (!cuts.length || cuts.some(isNaN)) return 'Geçerli kesim noktaları girin.'; cuts.sort((a, b) => a - b); }
    cuts = [...new Set(cuts.map(c => +c.toFixed(6)))]; const f = x => Number.isInteger(x) ? x : +x.toFixed(2), vl = {}; [-Infinity, ...cuts].forEach((c, i) => vl[String(i + 1)] = i === 0 ? `≤ ${f(cuts[0])}` : i === cuts.length ? `> ${f(c)}` : `${f(c)} < x ≤ ${f(cuts[i])}`);
    APP.addVar({ name: nm, label: DS.title(it.v) + ' (gruplanmış)', type: 'numeric', decimals: 0, measure: 'ordinal', valueLabels: vl, missing: { values: [], range: null } }, it.col.map(x => typeof x === 'number' && !DS.isMiss(it.v, x) ? cuts.filter(c => x > c).length + 1 : null));
    logCmd(`* BIN ${it.v.name} INTO ${nm} kesim (${cuts.map(f).join(', ')}) menüden uygulandı.`); done(`"${esc(nm)}" oluşturuldu (${cuts.length + 1} grup).`);
  });
}
function dlgReplace() {
  dialog('Eksik değerleri değiştir', `<div class="help">Seçilen değişkenlerin eksik değerleri yerine istatistik konulmuş yeni bir kopyası oluşturulur (ad sonuna _1 eklenir). Not: Seri ortalamasıyla doldurma varyansı küçültür; tez çalışmalarında eksik oran yüksekse Analiz → Eksik Değerler → Çoklu atama daha uygundur.</div>${varChecklist(v => v.type === 'numeric')}<label class="f">Yöntem<select id="mt"><option value="mean">Seri ortalaması</option><option value="median">Seri medyanı</option></select></label>`, s => {
    const names = checked(s), mt = $('#mt', s).value; if (!names.length) return 'Değişken seçin.';
    names.forEach(nm => { const it = DS.get(nm), v = it.col.filter(x => typeof x === 'number' && !DS.isMiss(it.v, x)), fill = mt === 'mean' ? ST.mean(v) : ST.median(v); let c = 0; const col = it.col.map(x => DS.isMiss(it.v, x) ? (c++, fill) : x);
      APP.addVar(Object.assign(JSON.parse(JSON.stringify(it.v)), { name: uniqueName(nm + '_1'), label: `${DS.title(it.v)} (eksikler ${mt === 'mean' ? 'ortalama' : 'medyan'} ile dolduruldu)`, missing: { values: [], range: null }, decimals: Math.max(2, it.v.decimals) }), col); });
    logCmd(`* RMV ${names.join(' ')} (${mt}) menüden uygulandı.`); done(`${names.length} değişken için eksikler dolduruldu.`);
  });
}

/* ---------- .sav yazıcı ---------- */
function writeSav() {
  const ds = S.ds, enc = new TextEncoder(), N = DS.N(), le = true; const parts = []; const pushI = v => { const b = new DataView(new ArrayBuffer(4)); b.setInt32(0, v, le); parts.push(new Uint8Array(b.buffer)); }, pushD = v => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, v, le); parts.push(new Uint8Array(b.buffer)); };
  const pad = (bytes, len, fill = 32) => { const o = new Uint8Array(len).fill(fill); o.set(bytes.subarray(0, len)); return o; }, str = (s, len) => pad(enc.encode(s), len);
  const SYS = -Number.MAX_VALUE;
  const V = ds.vars.map((v, i) => { const col = ds.cols[i]; let w = 0; if (v.type === 'string') { col.forEach(x => { if (x !== null) w = Math.max(w, enc.encode(String(x)).length); }); w = Math.min(255, Math.max(1, w)); } return { v, col, w, segs: v.type === 'string' ? Math.ceil(w / 8) : 1, short: 'V' + (i + 1) }; });
  const nseg = V.reduce((a, x) => a + x.segs, 0); const now = new Date(), mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][now.getMonth()], p2 = n => String(n).padStart(2, '0');
  parts.push(str('$FL2', 4), str('@(#) IBM SPSS STATISTICS compatible - Acadex Stat', 60)); pushI(2); pushI(nseg); pushI(0); pushI(0); pushI(N); pushD(100);
  parts.push(str(`${p2(now.getDate())} ${mon} ${String(now.getFullYear()).slice(2)}`, 9), str(`${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}`, 8), str((ds.name || '').slice(0, 64), 64), new Uint8Array(3));
  let idx = 1; V.forEach(x => { x.idx = idx; idx += x.segs;
    const v = x.v; pushI(2); pushI(v.type === 'string' ? x.w : 0); const lab = enc.encode(v.label || ''), hasL = lab.length > 0 ? 1 : 0; pushI(hasL);
    const m = v.missing || {}; let nm = 0, mv = []; if (v.type === 'numeric') { if (m.range) { nm = m.values && m.values.length ? -3 : -2; mv = [m.range[0], m.range[1], ...(m.values || []).slice(0, 1)]; } else if (m.values && m.values.length) { nm = Math.min(3, m.values.length); mv = m.values.slice(0, 3); } } else if (m.values && m.values.length && x.w <= 8) { nm = Math.min(3, m.values.length); mv = m.values.slice(0, 3); }
    pushI(nm); const fmt = v.type === 'string' ? (1 << 16) | (x.w << 8) : v.fmt === 'tarih' ? (20 << 16) | (11 << 8) : (5 << 16) | (8 << 8) | Math.min(16, v.decimals || 0); pushI(fmt); pushI(fmt); parts.push(str(x.short, 8));
    if (hasL) { const L = Math.min(255, lab.length); pushI(L); parts.push(pad(lab, Math.ceil(L / 4) * 4, 32)); }
    mv.forEach(val => v.type === 'numeric' ? pushD(val) : parts.push(str(String(val), 8)));
    for (let k = 1; k < x.segs; k++) { pushI(2); pushI(-1); pushI(0); pushI(0); pushI(0); pushI(0); parts.push(str('', 8)); } });
  V.forEach(x => { const ent = Object.entries(x.v.valueLabels || {}); if (!ent.length || (x.v.type === 'string' && x.w > 8)) return; pushI(3); pushI(ent.length); ent.forEach(([k, l]) => { if (x.v.type === 'numeric') pushD(+k); else parts.push(str(k, 8)); const lb = enc.encode(l).subarray(0, 120); const tot = Math.ceil((lb.length + 1) / 8) * 8; const b = new Uint8Array(tot).fill(32); b[0] = lb.length; b.set(lb, 1); parts.push(b); }); pushI(4); pushI(1); pushI(x.idx); });
  const ext = (sub, size, count, bytes) => { pushI(7); pushI(sub); pushI(size); pushI(count); parts.push(bytes); };
  { const b = new DataView(new ArrayBuffer(32)); [32, 0, 0, -1, 1, 1, 2, 65001].forEach((v, i) => b.setInt32(i * 4, v, le)); ext(3, 4, 8, new Uint8Array(b.buffer)); }
  { const b = new DataView(new ArrayBuffer(24)); b.setFloat64(0, SYS, le); b.setFloat64(8, Number.MAX_VALUE, le); b.setFloat64(16, -1.7976931348623155e308, le); ext(4, 8, 3, new Uint8Array(b.buffer)); }
  { const b = new DataView(new ArrayBuffer(12 * V.length)); V.forEach((x, i) => { b.setInt32(i * 12, { nominal: 1, ordinal: 2, scale: 3 }[x.v.measure] || 1, le); b.setInt32(i * 12 + 4, 8, le); b.setInt32(i * 12 + 8, x.v.type === 'string' ? 0 : 1, le); }); ext(11, 4, 3 * V.length, new Uint8Array(b.buffer)); }
  { const t = enc.encode(V.map(x => `${x.short}=${x.v.name}`).join('\t')); ext(13, 1, t.length, t); }
  { const t = enc.encode('UTF-8'); ext(20, 1, t.length, t); }
  pushI(999); pushI(0);
  const rowBytes = nseg * 8, data = new Uint8Array(rowBytes * N), dv = new DataView(data.buffer);
  for (let r = 0; r < N; r++) { let o = r * rowBytes; V.forEach(x => { const val = x.col[r]; if (x.v.type === 'numeric') { dv.setFloat64(o, typeof val === 'number' && isFinite(val) ? (x.v.fmt === 'tarih' ? val * 86400 - Date.UTC(1582, 9, 14) / 1000 : val) : SYS, le); o += 8; } else { data.set(pad(enc.encode(val === null || val === undefined ? '' : String(val)), x.segs * 8), o); o += x.segs * 8; } }); }
  parts.push(data); return new Blob(parts, { type: 'application/octet-stream' });
}
function saveSav() { const b = writeSav(); download((S.ds.name || 'veri').replace(/\.[^.]+$/, '') + '.sav', b); const long = S.ds.vars.filter((v, i) => v.type === 'string' && S.ds.cols[i].some(x => x !== null && new TextEncoder().encode(String(x)).length > 255)); APP.toast(long.length ? `.sav kaydedildi. Uyarı: ${long.length} metin değişkeni 255 baytta kesildi.` : '.sav dosyası kaydedildi (SPSS ile açılabilir).', 4500); }

/* ---------- Word (.docx) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
function zipStore(files) { // files: [{name, data: Uint8Array}]
  const enc = new TextEncoder(), chunks = [], central = []; let off = 0;
  const u16 = v => [v & 255, v >>> 8 & 255], u32 = v => [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255];
  files.forEach(f => { const nm = enc.encode(f.name), crc = CRC(f.data), sz = f.data.length;
    const lh = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(sz), ...u32(sz), ...u16(nm.length), ...u16(0)]);
    chunks.push(lh, nm, f.data); central.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(sz), ...u32(sz), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm); off += lh.length + nm.length + sz; });
  const cs = central.reduce((a, b) => a + b.length, 0); const end = new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), ...u16(0)]);
  return new Blob([...chunks, ...central, end], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function htmlRuns(html, base = {}) { // basit HTML → w:r dizisi
  const d = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html').body.firstChild, out = [];
  const walk = (n, st) => n.childNodes.forEach(c => { if (c.nodeType === 3) out.push(run(c.textContent, st)); else if (c.nodeName === 'BR') out.push('<w:r><w:br/></w:r>'); else walk(c, Object.assign({}, st, { i: st.i || c.nodeName === 'I', b: st.b || c.nodeName === 'B', sub: st.sub || c.nodeName === 'SUB', sup: st.sup || c.nodeName === 'SUP' })); });
  walk(d, base); return out.join('');
}
function run(t, st = {}) { return `<w:r><w:rPr>${st.b ? '<w:b/>' : ''}${st.i ? '<w:i/>' : ''}${st.sub ? '<w:vertAlign w:val="subscript"/>' : st.sup ? '<w:vertAlign w:val="superscript"/>' : ''}${st.sz ? `<w:sz w:val="${st.sz}"/>` : ''}${st.color ? `<w:color w:val="${st.color}"/>` : ''}</w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`; }
const para = (runs, o = {}) => `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ''}<w:spacing w:before="${o.before ?? 0}" w:after="${o.after ?? 120}" w:line="${o.line ?? 276}" w:lineRule="auto"/>${o.jc ? `<w:jc w:val="${o.jc}"/>` : ''}${o.keep ? '<w:keepNext/>' : ''}</w:pPr>${runs}</w:p>`;
let DOC_VRG = false;   /* 20.12.2026 Türkçe tez biçimi (TRA.wordAyar): ondalık virgül yalnız tablo sayılarında, bölüm numaralı tablo/şekil */
function docTable(b) {
  const ncol = Math.max(...b.head.map(r => r.reduce((a, c) => a + ((c && c.cs) || 1), 0)), ...b.rows.map(r => r.length)), nh = b.head.length, nb = b.rows.length;
  const tc = (txt, span, borders, left, bold) => `<w:tc><w:tcPr>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}<w:tcBorders>${borders}</w:tcBorders><w:tcMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tcMar></w:tcPr>${para(run(txt, { sz: 20, b: bold }), { after: 0, line: 240, jc: left ? 'left' : 'center' })}</w:tc>`;
  const bd = (t, bt) => `${t ? '<w:top w:val="single" w:sz="8" w:color="000000"/>' : ''}${bt ? '<w:bottom w:val="single" w:sz="8" w:color="000000"/>' : ''}`;
  let x = `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblLayout w:type="autofit"/></w:tblPr><w:tblGrid>${'<w:gridCol/>'.repeat(ncol)}</w:tblGrid>`;
  b.head.forEach((r, ri) => { x += '<w:tr>' + r.map((c, ci) => { const o = c && typeof c === 'object' ? c : { v: c }; return tc(o.v ?? '', o.cs || 1, bd(ri === 0, ri === nh - 1 || o.cls === 'grp'), ci === 0, false); }).join('') + '</w:tr>'; });
  b.rows.forEach((r, ri) => { x += '<w:tr>' + r.map((c, ci) => { const o = c && typeof c === 'object' ? c : { v: c }; return tc(ci < (b.rh ?? 1) || !DOC_VRG ? o.v ?? '' : TRA.virgul(o.v ?? ''), 1, bd(false, ri === nb - 1), ci < (b.rh ?? 1), false); }).join('') + '</w:tr>'; });
  return x + '</w:tbl>';
}
function svgPng(svgEl) { return new Promise(ok => { const xml = new XMLSerializer().serializeToString(svgEl), img = new Image(); img.onload = () => { const vb = svgEl.viewBox.baseVal, w = (vb && vb.width) || 600, hh = (vb && vb.height) || 380, c = document.createElement('canvas'); c.width = w * 2; c.height = hh * 2; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(async bl => ok({ data: new Uint8Array(await bl.arrayBuffer()), w, h: hh }), 'image/png'); }; img.onerror = () => ok(null); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); }); }
async function exportDocx(ids) {
  if (!S.outputs.length) return APP.toast('Dışa aktarılacak çıktı yok.');
  const prevTheme = document.documentElement.dataset.theme; if (prevTheme === 'dark') { document.documentElement.dataset.theme = 'light'; S.outputs.forEach(runOut); }
  S.view = 'output'; renderAll(); busy(true);
  try {
    let body = '', tno = 0, fno = 0, rid = 10; const media = [], rels = []; DOC_VRG = !DIL.en && TRA.wordAyar().ondalik === ',';
    /* 20.12.2026 Acadex tasarımı (analiz/ortak/marka.js): kapak + üst/alt bilgi; tablolar APA olarak kalır */
    const secili = S.outputs.filter(o => !ids || ids.includes(o.id)), MK = MARKA.word('stat', Object.assign({ baslik: DIL.t('Analiz çıktısı', 'Analysis output'), dil: DIL.dil, veri: S.ds.name, n: DS.N(), surum: String(VERSION).split(' · ')[0].replace(/^Acadex Stat\s*/, ''), icerik: secili.map(o => DIL.cevir(AN[o.aid].title, true)) }, TRA.wordAyar(), DIL.en ? { ondalik: '.' } : {}));
    body += MK.kapak;
    for (const o of S.outputs.filter(o => !ids || ids.includes(o.id))) {
      const def = AN[o.aid]; body += para(run(DIL.cevir(def.title, true), { b: true, sz: 28 }), { before: 240, after: 120, keep: true });
      if (o.not) body += para(run(DIL.t('Not: ', 'Note: '), { b: true, sz: 20 }) + run(o.not, { i: true, sz: 20 }), { after: 120 });
      const svgs = [...document.querySelectorAll(`.card[data-id="${o.id}"] .chart svg`)]; let si = 0;
      for (const [k, b0] of (o.blocks || []).entries()) { const b = EK.duzen(o, b0, k); if (b.gizli) continue;
        if (b.t === 'table') { tno++; body += para(run(`${DIL.t('Tablo', 'Table')} ${TRA.tabloNo(tno)}`, { b: true }), { after: 0, keep: true }) + para(run(b.title + (b.sub ? ` (${b.sub})` : ''), { i: true }), { after: 80, keep: true }) + docTable(b) + (b.foot || []).map(f => para(run(DIL.t('Not. ', 'Note. '), { i: true, sz: 18 }) + run(f, { sz: 18 }), { after: 0 })).join('') + para('', { after: 120 }); }
        else if (b.t === 'apa' || b.t === 'ai') body += para(htmlRuns(b.text), { after: 160, jc: 'both' });
        else if (b.t === 'note') body += para(run(DIL.t('Not: ', 'Note: '), { b: true, sz: 20 }) + htmlRuns(b.text, { sz: 20 }), { after: 120 });
        else if (b.t === 'split') body += para(run(b.text, { b: true, color: '0E7490' }), { before: 120, after: 80 });
        else if (b.t === 'chart') { const el = svgs[si++]; if (!el) continue; const img = await svgPng(el); if (!img) continue; fno++; const name = `image${fno}.png`, id = 'rId' + (rid++); media.push({ name: 'word/media/' + name, data: img.data }); rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${name}"/>`);
          const cx = 5486400, cy = Math.round(cx * img.h / img.w);
          body += para(run(`${DIL.t('Şekil', 'Figure')} ${TRA.tabloNo(fno)}`, { b: true }), { after: 0, keep: true }) + para(run(b.title, { i: true }), { after: 80, keep: true }) + `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${fno}" name="Şekil ${fno}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${fno}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`; }
      }
    }
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr>${MK.bolum}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`;
    const enc = new TextEncoder(), files = [
      { name: '[Content_Types].xml', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>${MK.turler}</Types>`) },
      { name: '_rels/.rels', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`) },
      { name: 'word/_rels/document.xml.rels', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels.join('')}${MK.iliskiler}</Relationships>`) },
      { name: 'word/document.xml', data: enc.encode(doc) }, { name: 'word/styles.xml', data: enc.encode(styles) }, ...media, ...MK.dosyalar.map(f => ({ name: f.ad, data: typeof f.veri === 'string' ? enc.encode(f.veri) : f.veri }))];
    download((S.ds.name || 'cikti').replace(/\.[^.]+$/, '') + '_cikti.docx', zipStore(files)); APP.toast(`Word dosyası hazır: ${tno} tablo, ${fno} şekil.`);
  } finally { busy(false); if (prevTheme === 'dark') { document.documentElement.dataset.theme = 'dark'; S.outputs.forEach(runOut); renderAll(); } }
}
async function exportXlsx() {
  /* 20.12.2026 Acadex tasarımlı çalışma kitabı (analiz/ortak/marka.js): Özet kapak + her çıktı bir sayfa, sayılar sayı; SheetJS gerekmez */
  if (!S.outputs.length) return APP.toast('Dışa aktarılacak çıktı yok.'); busy(true);
  try { const duz = (t) => String(t ?? '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), hv = (c) => (c && typeof c === 'object' ? c.v : c);
    const sayfalar = S.outputs.map((o, k) => ({ ad: `${k + 1} ${DIL.cevir(AN[o.aid].title, true)}`, baslik: DIL.cevir(AN[o.aid].title, true), parcalar: [...(o.not ? [{ tur: 'not', metin: DIL.t('Not: ', 'Note: ') + o.not }] : []), ...(o.blocks || []).map((b0, i) => EK.duzen(o, b0, i)).filter(b => !b.gizli).flatMap(b => {
      if (b.t === 'table') return [{ tur: 'tablo', baslik: b.title + (b.sub ? ` (${b.sub})` : ''), bas: (b.head || []).map(r => r.map(c => (c && typeof c === 'object' ? { v: duz(c.v), cs: c.cs || 1 } : duz(c)))), satirlar: (b.rows || []).map(r => r.map(c => { const v = hv(c); return typeof v === 'number' ? v : duz(v); })), not: (b.foot || []).map(duz).join(' ') }];
      if (b.t === 'apa' || b.t === 'ai') return [{ tur: 'paragraf', metin: duz(b.text) }]; if (b.t === 'note') return [{ tur: 'not', metin: duz(b.text) }]; if (b.t === 'split') return [{ tur: 'altbaslik', metin: duz(b.text) }]; return []; })] }));
    download((S.ds.name || 'cikti').replace(/\.[^.]+$/, '') + '_cikti.xlsx', MARKA.xlsx('stat', Object.assign({ baslik: DIL.t('Analiz çıktısı', 'Analysis output'), dil: DIL.dil, veri: S.ds.name, n: DS.N(), surum: String(VERSION).split(' · ')[0].replace(/^Acadex Stat\s*/, '') }, TRA.wordAyar(), DIL.en ? { ondalik: '.' } : {}), sayfalar)); APP.toast('Excel dosyası hazır (Özet sayfası + her çıktı bir sayfa).');
  } catch (e) { APP.toast('Excel aktarımı başarısız: ' + esc(e.message), 5000); } finally { busy(false); }
}

/* ---------- komut (syntax) ---------- */
function cmdFor(o) {
  const def = AN[o.aid], parts = [o.aid.toUpperCase()];
  def.fields.forEach(f => { const v = o.sp.f[f.key] || []; if (v.length) parts.push(`${f.key}=(${v.join(' ')})`); });
  def.opts.forEach(op => { if (!op.key) return; const v = o.sp.o[op.key]; if (v === op.def) return; parts.push(`${op.key}=${typeof v === 'boolean' ? (v ? 1 : 0) : /^[\p{L}\p{N}_.-]+$/u.test(String(v)) ? v : JSON.stringify(String(v))}`); });
  return parts.join(' ') + '.';
}
function sessionScript() { const L = (S.ds && S.ds.log) || []; return [`* Acadex Stat komut dosyası — ${S.ds ? S.ds.name : ''} — ${new Date().toLocaleString('tr-TR')}`, '* Veri işlemleri', ...(L.length ? L : ['* (henüz yok)']), '* Analizler', ...S.outputs.flatMap(o => { const c = o.ctx; if (!c) return [cmdFor(o)]; return [...(c.filter && c.filter.expr ? [`FILTER BY ${c.filter.expr}.`] : []), ...(c.split ? [`SPLIT BY ${c.split}.`] : []), ...(c.weight ? [`WEIGHT BY ${c.weight}.`] : []), cmdFor(o), ...(c.filter && c.filter.expr ? ['FILTER OFF.'] : []), ...(c.split ? ['SPLIT OFF.'] : []), ...(c.weight ? ['WEIGHT OFF.'] : [])]; })].join('\n'); }
function parseArgs(s) { const out = {}; const re = /([\p{L}_][\p{L}\p{N}_]*)\s*=\s*(\(([^)]*)\)|"((?:[^"\\]|\\.)*)"|[^\s]+)/gu; let m; while ((m = re.exec(s))) out[m[1]] = m[3] !== undefined ? m[3].trim().split(/\s+/).filter(Boolean) : m[4] !== undefined ? JSON.parse('"' + m[4] + '"') : m[2]; return out; }
function runScript(text) {
  const log = []; let made = 0, spss = false;
  if (typeof SPSS !== 'undefined' && SPSS.mi(text)) { text = SPSS.cevir(text); spss = true; log.push('ⓘ SPSS söz dizimi algılandı; komutlar Acadex karşılıklarına çevrilerek sırayla çalıştırıldı.'); }
  const exec = (raw, ln, ic) => { const line = raw.trim().replace(/\.$/, ''); if (!line || line.startsWith('*')) return;
    if (/^SPSSDO\s/i.test(line)) { try { const r = SPSS.yurut(line.split(/\s+/)[1]); if (r.atla) { log.push(`· ${ln + 1}: ${r.ad} (bu ortamda gerekmiyor, atlandı)`); return; } r.not.forEach(t => log.push(`ⓘ ${ln + 1}: ${t}`)); const e0 = log.filter(x => x.startsWith('✕')).length; r.satir.forEach(x => exec(x, ln, true)); const ic2 = r.satir.map(x => x.split(/\s/)[0].replace(/\.$/, '')).filter(x => x !== 'SPSSDO'); if (r.ad && !ic && log.filter(x => x.startsWith('✕')).length === e0) log.push(`✓ ${ln + 1}: ${r.ad}${ic2.length ? ' → ' + ic2.join(', ') : ''}`); } catch (e) { log.push(`✕ ${ln + 1}: ${e.message}`); } return; }
    try {
      const [cmd0, ...rest] = line.split(/\s+/), cmd = cmd0.toUpperCase(), arg = rest.join(' ');
      if (cmd === 'COMPUTE') { const m = arg.match(/^([\p{L}][\p{L}\p{N}_.]*)\s*=\s*(.+)$/u); if (!m) throw new Error('Biçim: COMPUTE ad = ifade'); DS.withAll(() => { const c = compileExpr(m[2]), col = Array.from({ length: DS.N() }, (_, r) => { const x = c.f(r); return isFinite(x) ? x : null; }); const ex = DS.get(m[1]); if (ex) S.ds.cols[ex.i] = col; else APP.addVar({ name: m[1], label: m[2], type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); }); logCmd(`COMPUTE ${m[1]} = ${m[2]}.`); }
      else if (cmd === 'FILTER') { if (/^OFF$/i.test(arg)) S.ds.filter = null; else { const e = arg.replace(/^BY\s+/i, ''); compileExpr(e); S.ds.filter = { type: 'expr', expr: e }; } logCmd(line + '.'); }
      else if (cmd === 'SPLIT') { if (/^OFF$/i.test(arg)) S.ds.split = null; else { const v = arg.replace(/^BY\s+/i, '').trim(); if (!DS.get(v)) throw new Error('Değişken yok: ' + v); S.ds.split = v; } logCmd(line + '.'); }
      else if (cmd === 'WEIGHT') { if (/^OFF$/i.test(arg)) S.ds.weight = null; else { const v = arg.replace(/^BY\s+/i, '').trim(); if (!DS.get(v)) throw new Error('Değişken yok: ' + v); S.ds.weight = v; } logCmd(line + '.'); }
      else if (cmd === 'SORT') { const [v, d] = arg.split(/\s+/); sortCases(v, /^D/i.test(d || '')); logCmd(line + '.'); }
      else { const aid = Object.keys(AN).find(k => k.toUpperCase() === cmd); if (!aid) throw new Error('Bilinmeyen komut: ' + cmd0); const def = AN[aid], a = parseArgs(arg), sp = { f: {}, o: {} };
        def.fields.forEach(f => { sp.f[f.key] = (a[f.key] || []).filter(n => { if (!DS.get(n)) throw new Error('Değişken yok: ' + n); return true; }); });
        def.opts.forEach(op => { if (!op.key) return; let v = a[op.key] !== undefined ? a[op.key] : op.def; if (typeof op.def === 'boolean') v = v === true || v === '1' || /^(true|evet)$/i.test(String(v)); sp.o[op.key] = v; });
        const ctx = { filter: S.ds.filter ? JSON.parse(JSON.stringify(S.ds.filter)) : null, split: S.ds.split || null, weight: S.ds.weight || null }; const o = { id: 'o' + Date.now() + '_' + ln + '_' + made, aid, sp, ts: Date.now(), ctx: ctx.filter || ctx.split || ctx.weight ? ctx : undefined }; S.outputs.push(o); made++; }
      if (!ic) log.push(`✓ ${ln + 1}: ${cmd0}`);
    } catch (e) { log.push(`✕ ${ln + 1}: ${e.message}`); }
  };
  text.split('\n').forEach((raw, ln) => exec(raw, ln, false));
  if (typeof GERI !== 'undefined') GERI.kaydet();
  refreshActive(); S.outputs.forEach(runOut); persist(); if (made) S.view = 'output'; renderAll(); return log;
}
function syntaxWindow(extra) {
  const s = dialog('Komut penceresi', `<div class="help">Oturumda yaptığınız veri işlemleri ve analizler komut olarak listelenir. Düzenleyip "Çalıştır" ile yeniden üretebilir, .acx dosyası olarak saklayabilirsiniz. Desteklenen veri komutları: COMPUTE, FILTER BY/OFF, SPLIT BY/OFF, WEIGHT BY/OFF, SORT; her analiz kendi adıyla (ör. FREQ, TIND, LINREG). <b>*</b> ile başlayan satırlar açıklamadır. <b>SPSS söz dizimi</b> (.sps) de yapıştırılabilir: FREQUENCIES, DESCRIPTIVES, EXAMINE, CROSSTABS, T-TEST, ONEWAY, CORRELATIONS, REGRESSION, LOGISTIC REGRESSION, RELIABILITY, FACTOR, NPAR TESTS, UNIANOVA, GLM, KM, COXREG, ROC ve RECODE, IF, SELECT IF, VALUE LABELS, MISSING VALUES gibi veri komutları otomatik çevrilir.</div><textarea class="syn" id="syn" spellcheck="false"></textarea><div class="help mono hidden" id="slog"></div>`, s => { const log = runScript($('#syn', s).value); const L = $('#slog', s); L.classList.remove('hidden'); L.innerHTML = log.map(esc).join('<br>') || 'Çalıştırılacak komut yok.'; return log.some(l => l.startsWith('✕')) ? 'Bazı satırlarda hata var (aşağıda).' : null; }, 'Çalıştır', true);
  $('#syn', s).value = extra || sessionScript();
  const f = $('.dr-f', s); const b1 = h('<button class="btn sm">.acx indir</button>'), b2 = h('<button class="btn sm">Dosyadan yükle</button>'); f.insertBefore(b2, f.children[1]); f.insertBefore(b1, f.children[1]);
  b1.onclick = () => download((S.ds.name || 'komutlar').replace(/\.[^.]+$/, '') + '.acx', $('#syn', s).value, 'text/plain');
  b2.onclick = () => dosyaSec('.acx,.txt,.sps', async f => { $('#syn', s).value = await f.text(); });
}

/* ---------- test seçici sihirbazı (kural tabanlı) ---------- */
const WIZ = {
  start: { q: 'Ne yapmak istiyorsunuz?', o: [['cmp', 'Grupları veya ölçümleri karşılaştırmak', 'ör. kadın–erkek, ön test–son test'], ['rel', 'İki değişken arasındaki ilişkiyi incelemek', 'ör. stres ile not ortalaması'], ['pred', 'Bir sonucu yordamak / açıklamak', 'ör. memnuniyeti hangi değişkenler yordar?'], ['scale', 'Bir ölçeği incelemek', 'güvenirlik veya faktör yapısı'], ['med', 'Aracı veya düzenleyici etki', 'X → M → Y veya X × W'], ['desc', 'Verimi betimlemek', 'frekans, ortalama, normallik'], ['cls', 'Vakaları gruplamak / sınıflamak', 'kümeleme, diskriminant, karar ağacı'], ['time', 'Süre, zaman veya eksik veriyle çalışmak', 'sağkalım, zaman serisi, çoklu atama'], ['meta', 'Yayınlanmış çalışmaların sonuçlarını birleştirmek', 'meta-analiz'], ['R:power', 'Kaç katılımcıya ihtiyacım var?', 'güç analizi']] },
  meta: { q: 'Çalışmalar hangi sonucu raporluyor?', o: [['R:meta_smd', 'İki grubun ortalama ve SS değerleri', 'deney–kontrol; Hedges g'], ['R:meta_kor', 'Korelasyon katsayıları (r)', 'Fisher z'], ['R:meta_or', 'Olay sayıları (2×2 tablo)', 'odds oranı'], ['R:meta_es', 'Hazır etki büyüklükleri ve standart hataları', '']] },
  time: { q: 'Hangisi?', o: [['R:km|cox', 'Bir olaya kadar geçen süre (sansürlü)', 'Kaplan-Meier, Cox'], ['R:arima|expsm', 'Zamana göre sıralı ölçümleri öngörmek', 'ARIMA, üstel düzeltme'], ['R:mva|mi', 'Eksik veriyi incelemek / doldurmak', 'Little MCAR, çoklu atama']] },
  cmp: { q: 'Karşılaştırılanlar aynı kişiler mi?', o: [['cmpI', 'Hayır — farklı gruplar (bağımsız)', 'ör. kadın ve erkek öğrenciler'], ['cmpP', 'Evet — aynı kişilerin ölçümleri (tekrarlı)', 'ör. ön test ve son test']] },
  cmpI: { q: 'Bağımlı değişkeninizin türü nedir?', o: [['cmpIc', 'Sürekli (puan, not, süre)', ''], ['R:crosstab', 'Kategorik (evet/hayır, tercih)', 'ki-kare bağımsızlık testi']] },
  cmpIc: { q: 'Kaç grup / kaç faktör var?', o: [['R:tind|mw', '2 grup', ''], ['R:anova|kw', '3 veya daha fazla grup (tek faktör)', ''], ['R:glmuni', '2 veya daha fazla faktör (ör. cinsiyet × fakülte) ya da kovaryat', 'faktöriyel ANOVA / ANCOVA'], ['R:manova', 'Birden çok ilişkili bağımlı değişken', 'MANOVA']] },
  cmpP: { q: 'Ölçüm türü ve sayısı?', o: [['R:tpair|wil', 'Sürekli, 2 ölçüm', ''], ['R:rmanova|fried', 'Sürekli, 3+ ölçüm (gruplar arası faktör olabilir)', ''], ['R:mcn', 'İkili (evet/hayır), 2 ölçüm', ''], ['R:cochq', 'İkili, 3+ ölçüm', ''], ['R:gee', 'Ölçüm sayısı kişiden kişiye değişiyor ya da sonuç sayım/ikili', 'GEE (uzun veri)']] },
  rel: { q: 'Değişkenlerin türü?', o: [['R:corr', 'İkisi de sürekli veya sıralı', 'Pearson / Spearman'], ['R:crosstab', 'İkisi de kategorik', 'ki-kare, Cramér V'], ['R:pcorr', 'Bir üçüncü değişkeni kontrol ederek', 'kısmi korelasyon']] },
  pred: { q: 'Yordanacak (bağımlı) değişkenin türü?', o: [['R:linreg', 'Sürekli', 'doğrusal (çoklu / hiyerarşik) regresyon'], ['R:logit', 'İki kategorili', 'ikili lojistik regresyon'], ['R:mnlogit', '3+ sırasız kategori', 'multinomial lojistik'], ['R:ordreg', 'Sıralı kategoriler', 'sıralı lojistik'], ['R:genlin', 'Sayım (0, 1, 2…) veya çarpık pozitif', 'Poisson / Gamma genelleştirilmiş model'], ['R:mixed', 'Gözlemler gruplar içinde (sınıf, okul)', 'karma (çok düzeyli) model'], ['R:catreg', 'Bağımlı ve yordayıcılar sıralı (Likert) ya da nominal', 'kategorik regresyon (CATREG)']] },
  scale: { q: 'Ölçekle ilgili hangi soruyu yanıtlıyorsunuz?', o: [['R:reliab', 'Maddeler tutarlı mı? (güvenirlik)', 'Cronbach α, madde-toplam'], ['R:efa', 'Kaç alt boyut var? (yapı geçerliği)', 'açımlayıcı faktör analizi'], ['R:cfa', 'Önceden belirlenen yapı veride doğrulanıyor mu?', 'doğrulayıcı faktör analizi (DFA)'], ['R:madde', 'Maddeler ayırt edici mi?', '%27 alt–üst grup madde analizi'], ['R:kgo', 'Uzmanlar maddeleri gerekli buluyor mu?', 'Lawshe kapsam geçerliği']] },
  med: { q: 'Hangi model?', o: [['R:proc4', 'X, Y\'yi M üzerinden etkiliyor mu? (aracılık)', 'PROCESS Model 4'], ['R:proc1', 'X\'in Y\'ye etkisi W\'ye göre değişiyor mu? (düzenleyicilik)', 'PROCESS Model 1']] },
  desc: { q: 'Değişkenin türü?', o: [['R:freq', 'Kategorik (cinsiyet, fakülte)', 'frekans tablosu'], ['R:desc', 'Sürekli — kısa özet', 'ortalama, standart sapma'], ['R:explore', 'Sürekli — normallik ve uç değerler', 'Shapiro-Wilk, kutu grafiği']] },
  cls: { q: 'Grupları biliyor musunuz?', o: [['R:discrim', 'Evet — bilinen grupları ayırt eden değişkenler', 'diskriminant analizi'], ['R:kmeans', 'Hayır — küme sayısını biliyorum', 'k-ortalamalar'], ['R:hclust', 'Hayır — küme sayısını keşfetmek istiyorum', 'hiyerarşik kümeleme'], ['R:twostep', 'Hayır — sürekli ve kategorik değişkenler birlikte, küme sayısı otomatik', 'iki aşamalı kümeleme'], ['R:tree|mlp', 'Bir sonucu kurallarla / makine öğrenmesiyle tahmin etmek', 'karar ağacı, yapay sinir ağı'], ['R:roc', 'Bir ölçümün iki grubu ayırt etme gücü', 'ROC eğrisi, kesme noktası']] }
};
const WHY = { cox: 'Birden çok yordayıcı varsa', expsm: 'Daha basit, trend/mevsim odaklı', mi: 'Eksikleri doldurup havuzlanmış analiz için', mlp: 'Doğrusal olmayan karmaşık ilişkilerde', mw: 'Normallik sağlanmazsa veya veri sıralıysa', kw: 'Normallik sağlanmazsa', wil: 'Fark puanları normal değilse', fried: 'Normallik sağlanmazsa' };
function wizard() {
  const s = h(`<div class="scrim"><div class="dlg" style="width:min(620px,100%)"><div class="dr-h"><h3>✦ Test seçici</h3><button class="icon-btn x">✕</button></div><div class="dr-b" id="wz"></div></div></div>`); document.body.appendChild(s);
  const close = () => s.remove(); $('.x', s).onclick = close; s.onclick = e => { if (e.target === s) close(); }; const path = [];
  const show = key => { const box = $('#wz', s);
    if (key.startsWith('R:')) { const [main, alt] = key.slice(2).split('|');
      box.innerHTML = `<div class="help">Seçimleriniz: ${path.map(esc).join(' → ')}</div><div class="apa"><span class="lbl">Önerilen analiz</span><b>${esc(AN[main].title)}</b><br>${AN[main].help}</div>${alt ? `<div class="note"><b>Alternatif:</b> ${esc(AN[alt].title)} — ${WHY[alt] || ''}. Önce Keşfet analiziyle normalliği kontrol edin.</div>` : ''}<div class="wacts" style="justify-content:flex-start"><button class="btn pri" data-a="${main}">${esc(AN[main].title)} aç</button>${alt ? `<button class="btn" data-a="${alt}">${esc(AN[alt].title)} aç</button>` : ''}<button class="btn" data-a="explore">Normalliği kontrol et</button><button class="btn" id="re">Baştan başla</button></div>`;
      $$('[data-a]', box).forEach(b => b.onclick = () => { close(); openAnalysis(b.dataset.a); }); $('#re', box).onclick = () => { path.length = 0; show('start'); }; return; }
    const n = WIZ[key]; box.innerHTML = `${path.length ? `<div class="help">${path.map(esc).join(' → ')}</div>` : '<div class="help">Birkaç soruyu yanıtlayın; araştırma sorunuza uygun analizi önereyim. Bu sihirbaz kurallara dayanır, verinizi hiçbir yere göndermez.</div>'}<b style="font-size:1rem">${esc(n.q)}</b><div class="wiz-opts">${n.o.map(([k, l, d]) => `<button class="wiz-opt" data-k="${k}">${esc(l)}${d ? `<small>${esc(d)}</small>` : ''}</button>`).join('')}</div>${path.length ? '<button class="lnk" id="bk" style="align-self:flex-start">← Geri</button>' : ''}`;
    $$('.wiz-opt', box).forEach(b => b.onclick = () => { path.push(b.firstChild.textContent); show(b.dataset.k); }); const bk = $('#bk', box); if (bk) bk.onclick = () => { path.length = 0; show('start'); }; };
  show('start');
}

/* ---------- yapay zekâ asistanı bağlantısı ---------- */
/* Yapay zekâ açıklaması (16.12.2026): acadex.com.tr/analiz'de Supabase edge function "analiz-acikla" (oturumlu kullanıcı,
   günlük kota sunucuda). Yalnız kartın tabloları + APA cümlesi gider, HAM VERİ GİTMEZ; sunucu, girdide olmayan sayı içeren
   cümleleri atar (kesilen). Gelişmiş: ayarlardan özel uç nokta (eski {analiz,tablolar,apa} → {text} sözleşmesi). */
const AI = { get url() { try { return localStorage.getItem('acadexStat.ai') || ''; } catch { return ''; } }, set url(v) { try { localStorage.setItem('acadexStat.ai', v); } catch { } }, sb: null, FN: 'analiz-acikla' };
function aiYukle(src) { return new Promise((ok, red) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => red(new Error('yüklenemedi: ' + src)); document.head.appendChild(s); }); }
async function aiIstemci() {
  if (AI.sb) return AI.sb;
  if (!/^https?:$/.test(location.protocol)) throw Object.assign(new Error('Yapay zekâ açıklaması yalnız acadex.com.tr/analiz üzerinden çalışır.'), { kod: 'yer' });
  if (!window.supabase) await aiYukle('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js');
  /* adres ve herkese açık anahtar tek kaynaktan: /js/supabase-config.js (dashboard ile aynı oturum deposu) */
  if (typeof supabaseClient === 'undefined') await aiYukle('/js/supabase-config.js');
  AI.sb = supabaseClient; return AI.sb;
}
function aiSettings() { dialog('Yapay zekâ asistanı', `<div class="help"><b>Nasıl çalışır?</b> "✦ Açıkla" düğmesi, yalnızca o kartın <b>tablolarını ve APA cümlesini</b> (ham veriniz değil) Acadex sunucusuna gönderir ve sade dilde açıklama ister. Sayılar her zaman analiz motorundan gelir; yapay zekâ hesaplama yapmaz ve tablolarda olmayan bir sayı yazarsa o cümle sunucuda çıkarılır.</div><div class="help">Kullanmak için acadex.com.tr hesabınla giriş yapmış olman yeterli (günlük bir kullanım sınırı vardır). <a href="/login.html" target="_blank" rel="noopener">Giriş yap</a></div><details><summary style="cursor:pointer;font-size:.8rem;color:var(--mute)">Gelişmiş: özel uç nokta</summary><label class="f" style="margin-top:8px">Uç nokta adresi (boş = Acadex sunucusu)<input type="text" id="u" value="${esc(AI.url)}" placeholder="https://…"></label></details>`, s => { const u = $('#u', s).value.trim(); if (u && !/^https:\/\//.test(u)) return 'Adres https:// ile başlamalı.'; AI.url = u; APP.toast(u ? 'Özel uç nokta kaydedildi.' : 'Acadex sunucusu kullanılacak.'); }, 'Kaydet'); }
function aiPayload(o) { return { analiz: AN[o.aid].title, tablolar: (o.blocks || []).filter(b => b.t === 'table').map(b => ({ baslik: b.title, basliklar: b.head.map(r => r.map(c => c && typeof c === 'object' ? c.v : c)), satirlar: b.rows.map(r => r.map(c => c && typeof c === 'object' ? c.v : c)), notlar: b.foot || [] })), apa: (o.blocks || []).filter(b => b.t === 'apa').map(b => b.text.replace(/<[^>]+>/g, '')).join(' '), dil: 'tr' }; }
const AI_HATA = { 401: 'Yapay zekâ açıklaması için acadex.com.tr hesabınla giriş yapmalısın.', 403: 'Misafir oturumunda yapay zekâ açıklaması kullanılamaz; hesabınla giriş yap.', 429: 'Bugünkü yapay zekâ açıklaması hakkın doldu; yarın yenilenir.', 503: 'Yapay zekâ açıklaması şu an kapalı.', 413: 'Bu kartın tabloları çok büyük; daha az değişkenle deneyin.' };
async function aiExplain(o) {
  const payload = aiPayload(o); busy(true);
  try {
    let j;
    if (AI.url) { const r = await fetch(AI.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); if (!r.ok) throw new Error('HTTP ' + r.status); j = await r.json(); }
    else {
      const sb = await aiIstemci(); const { data: { session } } = await sb.auth.getSession();
      if (!session) throw Object.assign(new Error(AI_HATA[401]), { kod: 401 });
      const { data, error } = await sb.functions.invoke(AI.FN, { body: payload });
      if (error) { let st = error.context && error.context.status; throw Object.assign(new Error(AI_HATA[st] || 'Yapay zekâ açıklaması alınamadı.'), { kod: st }); }
      j = data || {};
    }
    const metin = esc(j.text || '').replace(/\n/g, '<br>');
    if (!metin) throw new Error('Boş cevap.');
    o.ai = metin + (j.kesilen ? `<div class="ai-not">Tablolarda olmayan sayı içerdiği için ${j.kesilen} cümle çıkarıldı.</div>` : '') + (j.kalan >= 0 && j.kalan !== undefined ? `<div class="ai-not">Bugün kalan hak: ${j.kalan}</div>` : '');
    runOut(o); paintCard(o); persist();
  } catch (e) { APP.toast(esc(e.message) + (e.kod === 401 ? ' <a href="/login.html" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">Giriş yap</a>' : ''), 6000); }
  finally { busy(false); }
}
