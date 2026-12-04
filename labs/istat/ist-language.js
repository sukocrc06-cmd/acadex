/* The course and question generators retain their canonical Turkish source.
   Only text nodes and descriptive attributes are localized. */
(function () {
  'use strict';
  const catalog = window.IST_EN || {};
  const attrNames = ['aria-label', 'title', 'placeholder', 'alt'];
  const skip = 'script,style,textarea,code,[contenteditable="true"],[data-original],[data-summary-tr],[data-summary-en]';
  const originals = new WeakMap();
  const richOriginals = new WeakMap();
  const rich = new Map();
  const richTemplates = [];
  const missing = new Set();
  const base = 'acadex.istat.language.';
  function account() {
    try { return window.parent.currentUser?.id || window.opener?.currentUser?.id || ''; }
    catch (_) { return ''; }
  }
  let key = base + (account() || 'guest');
  function read() {
    try { return localStorage.getItem(key) === 'en' ? 'en' : 'tr'; }
    catch (_) { return 'tr'; }
  }
  let language = read();
  const digits = /\d+(?:\.\d{3})*(?:,\d+)?/g;
  function decimal(token) {
    const [integer, fraction] = token.split(',');
    return integer.replace(/\./g, ',') + (fraction === undefined ? '' : '.' + fraction);
  }
  function localNumbers(s) {
    if (/^%\s*\d+(?:,\d+)?$/.test(s)) return decimal(s.slice(1).trim()) + '%';
    if (/^[−-]?\d+(?:\.\d{3})*(?:,\d+)?(?:e[+−-]?\d+)?$/i.test(s)) {
      const parts = s.split(/(e[+−-]?\d+)$/i);
      return decimal(parts[0]) + (parts[1] || '');
    }
    // A numeric text node with a unit is display-only; do not rewrite formulas or dataset labels.
    const measured = s.match(/^([−-]?\d+(?:\.\d{3})*(?:,\d+)?(?:e[+−-]?\d+)?)(\s+)(g|kg|ml|L|TL|kWh|mm|cm|m²|saat|dakika|dk|birim)$/i);
    if (measured) {
      const parts = measured[1].split(/(e[+−-]?\d+)$/i);
      const unit = {saat:'hours', dakika:'minutes', dk:'min', birim:'units'}[measured[3].toLowerCase()] || measured[3];
      return decimal(parts[0]) + (parts[1] || '') + measured[2] + unit;
    }
    return s;
  }
  const turkishWords = /\b(?:ortalama|medyan|varyans|veri|örneklem|anakütle|olasılık|güven|dağılım|soru|cevap|hesapla|frekans|sınıf|hafta|görsel|anlatım|özet|başla|yazdır|formül)\b/i;
  // Generated questions have finite source patterns but arbitrary values and sign combinations.
  // Keep their descriptive words in one place and leave mathematical symbols and values intact.
  function questionFamily(k) {
    const courseWeek = k.match(/^(Statistics for Business (?:I|II)) · (\d+)\. hafta$/);
    if (courseWeek) return courseWeek[1] + ' · Week ' + courseWeek[2];
    const springNext = k.match(/^Bahar · (\d+)\. hafta →$/);
    if (springNext) return 'Spring · Week ' + springNext[1] + ' →';
    const binomialAtLeast = k.match(/^: ([\d, ]+) ya da (\d+) → P\(X ≥ (\d+)\) = 1 − P\(X = 0\) − P\(X = 1\)\.$/);
    if (binomialAtLeast) return ': ' + binomialAtLeast[1].replace(/\s*,\s*/g, ', ') + ' or ' + binomialAtLeast[2] + ' → P(X ≥ ' + binomialAtLeast[3] + ') = 1 − P(X = 0) − P(X = 1).';
    const binomialAtMost = k.match(/^: ([\d, ]+) ya da (\d+) → P\(X ≤ (\d+)\)\.$/);
    if (binomialAtMost) return ': ' + binomialAtMost[1].replace(/\s*,\s*/g, ', ') + ' or ' + binomialAtMost[2] + ' → P(X ≤ ' + binomialAtMost[3] + ').';
    const companyLine = k.match(/^Firma ([1-3]):\s*(.*)$/);
    if (companyLine) return 'Company ' + companyLine[1] + ': ' + companyLine[2].replace(/→\s*seç$/g, '→ select').replace(digits, decimal);
    function bound(s) {
      return s.replace(/(\d+) hariç, altı/g, 'below $1, excluding $1')
        .replace(/(\d+) hariç, üstü/g, 'above $1, excluding $1')
        .replace(/(\d+) dahil ve altı/g, '$1 and below')
        .replace(/(\d+) dahil ve üstü/g, '$1 and above')
        .replace(/en az (\d+)/g, 'at least $1').replace(/en fazla (\d+)/g, 'at most $1')
        .replace(/(\d+)[’'](?:den|ten) az/g, 'less than $1')
        .replace(/(\d+)[’'](?:den|ten) fazla/g, 'more than $1');
    }
    const comparison = k.match(/^(P\(X [<>≤≥] [^)]+\)) “([^”]+)” demektir; “([^”]+)” ise (.+)\.$/);
    if (comparison) return comparison[1] + ' means “' + bound(comparison[2]) + '”; “' + bound(comparison[3]) + '” means ' + bound(comparison[4]) + '.';
    const prefixes = [
      ['|D| sıraları:', '|D| ranks:'], ['Satır en kötüleri:', 'Row minima:'],
      ['Satır en iyileri:', 'Row maxima:'], ['Sütun en iyileri:', 'Column maxima:'],
      ['Sırala:', 'Sort:'], ['Sıralı:', 'Ordered:']
    ];
    for (const [source, target] of prefixes) {
      if (k.startsWith(source) && /^[\s\d.,+−\-|→·()]+$/.test(k.slice(source.length)))
        return target + k.slice(source.length).replace(digits, decimal);
    }
    if (/^Sapmalar: [\d.,+−, ]+ → kareler: [\d.,+−, ]+\.$/.test(k))
      return k.replace('Sapmalar:', 'Deviations:').replace('→ kareler:', '→ squares:').replace(digits, decimal);
    if (/^Toplam: [\d.,+− ]+ =$/.test(k))
      return k.replace('Toplam:', 'Sum:').replace(digits, decimal);
    if (/^Tam bilgiyle: [\d.,+−× ]+ = [\d.,+−]+; EVPI =$/.test(k))
      return k.replace('Tam bilgiyle:', 'With perfect information:').replace(digits, decimal);
    if (/^Orta noktalar: [\d.,+− ]+\.$/.test(k))
      return k.replace('Orta noktalar:', 'Class midpoints:').replace(digits, decimal);
    if (/^EMV’ler: (?:Mağaza [ABC] [−\d.,]+[ ·]*)+$/.test(k))
      return k.replace('EMV’ler:', 'EMVs:').replace(/Mağaza/g, 'Store').replace(digits, decimal);
    if (/^Bayes: P\([ABC]\|K\) = P\([ABC]\)·P\(K\|[ABC]\) \/ P\(K\)\. Önce P\(K\)’yi tüm dallardan topla\.$/.test(k))
      return k.replace('Önce P(K)’yi tüm dallardan topla.', 'First sum P(K) across all branches.');
    const labels = {Ankara:'Ankara', İzmir:'İzmir', Kadın:'Women', Erkek:'Men', Çalışan:'Employees', Öğrenci:'Students'};
    const row = k.match(/^Satır: (Ankara|İzmir|Kadın|Erkek|Çalışan|Öğrenci) → evet =$/);
    if (row) return 'Row: ' + labels[row[1]] + ' → yes =';
    const conditional = k.match(/^Yalnızca (Ankara|İzmir|Kadın|Erkek|Çalışan|Öğrenci) satırına bak: evet \/ satır toplamı\.$/);
    if (conditional) return 'Look only at the ' + labels[conditional[1]] + ' row: yes / row total.';
    if (/^\(Mağaza [ABC]\)\.$/.test(k)) return k.replace('Mağaza', 'Store');
    return null;
  }
  function translate(value, context) {
    if (language === 'tr') return value;
    const k = value.trim();
    if (!k) return value;
    // The standalone word means "pie chart" only in the chart-type selector.
    if (k.toLocaleLowerCase('tr-TR') === 'pasta' && context?.closest?.('[data-gt]'))
      return value.replace(k, 'Pie chart');
    // In statistics tables, "sd" abbreviates serbestlik derecesi (degrees of
    // freedom). Do not change the same letters in user data or other contexts.
    if (k === 'sd' && context?.closest?.('table.tb')) return value.replace(k, 'df');
    // "oran" names the ratio measurement scale in the scale sorter, but a
    // statistical proportion elsewhere. A global replacement confuses both.
    if (k === 'oran' && context?.closest?.('.srt')) return value.replace(k, 'ratio');
    if (k.startsWith('💡 ')) {
      const body = k.slice('💡 '.length), translated = translate(body);
      if (translated !== body) return value.replace(k, () => '💡 ' + translated);
    }
    const values = k.match(digits) || [];
    let en = Object.hasOwn(catalog, k) ? catalog[k] : null;
    // This formula is rendered as one combined text node; translate its label and decimal marks together.
    if (en == null && /\bAlan =/.test(k)) {
      const parts = k.split(/\bAlan =/);
      en = parts[0] + 'Area =' + parts[1].replace(/(\d),(\d)/g, '$1.$2');
    }
    if (en == null && values.length) {
      const template = catalog[k.replace(digits, '{n}')];
      if (template != null) en = template.replace(/\{(\d+)\}/g, (_, i) => decimal(values[i]));
    }
    if (en == null) en = questionFamily(k);
    if (en == null) {
      if (/[çğıöşüÇĞİÖŞÜ]/.test(k) || turkishWords.test(k)) missing.add(k);
      en = localNumbers(k);
      // Workshop notes are generated from course calculations. Their formula
      // text nodes can contain several Turkish decimals, unlike data labels.
      if (context?.closest?.('.at-not')) en = en.replace(digits, decimal);
    }
    return value.replace(k, () => en);
  }
  function update(node, slot) {
    const raw = slot ? node.getAttribute(slot) : node.data;
    if (raw == null) return;
    const saved = originals.get(node);
    const prev = saved && saved[slot];
    const source = prev && prev.shown === raw ? prev.source : raw;
    const shown = translate(source, node.parentElement);
    if (raw !== shown) {
      if (slot) node.setAttribute(slot, shown);
      else node.data = shown;
    }
    if (source !== shown) {
      const slots = saved || Object.create(null);
      slots[slot] = { source, shown };
      originals.set(node, slots);
    } else if (saved) delete saved[slot];
  }
  function addRich(source, english) {
    if (source && english && source !== english) rich.set(source, english);
  }
  function updateRich(node) {
    const richContainer = node.classList?.contains('is-bal') || node.classList?.contains('at-not');
    if (!/^(P|LI)$/.test(node.tagName) && !richContainer) return false;
    if (!richContainer && !node.closest('.is-sahne .tx, .q-q, .rh-q, .bf-adim, .q-cz')) return false;
    const raw = node.innerHTML;
    const saved = richOriginals.get(node);
    if (language === 'tr' && saved && saved.shown === raw) {
      node.innerHTML = saved.source;
      richOriginals.delete(node);
      return true;
    }
    const source = saved && saved.shown === raw ? saved.source : raw;
    const secondTest = ' <small>(ikinci test: ön olasılık önceki sonuç oldu)</small>';
    const hasSecondTest = node.classList?.contains('bf-adim') && source.endsWith(secondTest);
    const core = hasSecondTest ? source.slice(0, -secondTest.length) : source;
    let english = rich.get(core);
    if (english == null) {
      for (const item of richTemplates) {
        const match = item.pattern.exec(core);
        if (match) {
          english = item.english.replace(/\{(\d+)\}/g, (_, i) => decimal(match[+i + 1]));
          break;
        }
      }
    }
    if (english == null) return false;
    if (hasSecondTest) english += ' <small>(second test: the previous result becomes the new prior probability)</small>';
    const shown = language === 'en' ? english : source;
    if (raw !== shown) node.innerHTML = shown;
    if (source !== shown) richOriginals.set(node, {source, shown: node.innerHTML});
    else richOriginals.delete(node);
    return true;
  }
  function walk(node) {
    // MutationObserver also sees children created by a rich translation.
    // Their text is already localized as part of the complete sentence.
    for (let parent = node.parentElement; parent; parent = parent.parentElement)
      if (richOriginals.has(parent)) return;
    if (node.nodeType === 3) {
      if (node.parentElement && !node.parentElement.closest(skip)) update(node, '');
      return;
    }
    if (node.nodeType !== 1 || node.closest(skip)) return;
    // Translate a complete educational sentence before its inline <b>/<span>
    // fragments are visited. Keep the original markup for exact TR round trips.
    if (updateRich(node)) return;
    for (const attr of attrNames) if (node.hasAttribute(attr)) update(node, attr);
    for (const child of node.childNodes) walk(child);
  }
  function refresh() {
    document.documentElement.lang = language;
    document.querySelectorAll('[data-stat-language]').forEach(el => { el.value = language; });
    walk(document.querySelector('title'));
    walk(document.body);
  }
  function set(lang) {
    if (!['en', 'tr'].includes(lang)) return;
    language = lang;
    try { localStorage.setItem(key, lang); } catch (_) {}
    refresh();
    window.dispatchEvent(new Event('stat-language'));
  }
  const api = window.StatLanguage = {
    get language() { return language; },
    set, translate, refresh, missing,
    english(value) { return catalog[value] || value; },
    bindGuest(id) {
      if (!id) return;
      key = base + id;
      const saved = read();
      if (saved === 'en') language = saved;
      else {
        try { if (localStorage.getItem(key) === 'tr') language = 'tr';
          else localStorage.setItem(key, language); } catch (_) {}
      }
      refresh();
      window.dispatchEvent(new Event('stat-language'));
    }
  };
  function start() {
    const template = document.createElement('template');
    for (const week of window.IST?.H || []) for (const scene of week.sahneler) {
      if (!scene.en) continue;
      template.innerHTML = scene.t;
      const source = Array.from(template.content.querySelectorAll('p,li')).map(el => el.innerHTML);
      template.innerHTML = scene.en;
      const english = Array.from(template.content.querySelectorAll('p,li')).map(el => el.innerHTML);
      if (source.length !== english.length) throw new Error('Scene translation paragraph count: ' + week.id);
      source.forEach((html, i) => addRich(html, english[i]));
    }
    for (const [source, english] of window.IST_EN_RICH_TEMPLATES || []) {
      // Normalize authored markup the same way the browser serializes live DOM.
      template.innerHTML = source;
      const escaped = template.innerHTML.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\\\{n\\\}/g, '([−-]?[\\d.,]+)');
      richTemplates.push({pattern: new RegExp('^' + escaped + '$'), english});
    }
    // Reuse the bilingual course terminology authored with each lesson.
    for (const week of window.IST?.H || []) {
      for (const scene of week.sahneler) for (const [tr, en] of scene.terim || []) {
        if (tr && en && !Object.hasOwn(catalog, tr)) catalog[tr] = en;
      }
    }
    refresh();
    document.addEventListener('change', e => { if (e.target.matches('[data-stat-language]')) api.set(e.target.value); });
    const pending = new Set();
    let scheduled = false;
    function flush() {
      scheduled = false;
      for (const node of pending) if (node.isConnected) walk(node);
      pending.clear();
    }
    const observer = new MutationObserver(records => {
      for (const m of records) {
        if (m.type === 'attributes' || m.type === 'characterData') pending.add(m.target);
        else {
          // Animations and workshops replace the contents of an existing rich
          // sentence node. Revisit that parent before its new children.
          if (richOriginals.has(m.target)) pending.add(m.target);
          for (const node of m.addedNodes) pending.add(node);
        }
      }
      if (!scheduled) { scheduled = true; requestAnimationFrame(flush); }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attrNames });
    window.addEventListener('beforeprint', refresh);
    window.addEventListener('storage', e => { if (e.key === key) { language = read(); refresh(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
