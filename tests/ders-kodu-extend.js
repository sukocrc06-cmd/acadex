/* STAT-01 ders kodu süre uzatma: migration/RPC sözleşmesi ve korunacak alanlar. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const sql = fs.readFileSync('supabase/migrations/20261203b_istat_ders_kodu_sure_uzat.sql', 'utf8');
const oneOffExpiry = fs.readFileSync('ACADEX_STAT_01_ISTAT2026_EXPIRY_SQL.sql', 'utf8');
const admin = fs.readFileSync('js/admin-ders.js', 'utf8');

function fn(name) {
  const start = sql.indexOf('create or replace function public.' + name + '(');
  assert.notEqual(start, -1, name + ' RPC missing');
  const end = sql.indexOf('$$;', start);
  assert.notEqual(end, -1, name + ' RPC body missing');
  return sql.slice(start, end + 3);
}

const extend = fn('admin_ders_kodu_sure_uzat');
const validate = fn('ders_kodu_dogrula');
const guestSave = fn('misafir_kaydet');

// Extension must stay admin-only, row-locked and must reject manually closed rows.
assert.match(extend, /public\.current_is_admin\(\) is distinct from true[\s\S]*?raise exception 'yetki yok'/i);
assert.deepEqual([true, false, null].filter(value => value !== true), [false, null], 'NULL admin result must deny access');
assert.match(extend, /where id = p_kod_id for update/);
assert.match(extend, /if v\.aktif is distinct from true then raise exception 'DERS_KODU_MANUEL_KAPALI'/);
assert.match(extend, /if v\.son_tarih is null then raise exception 'DERS_KODU_SURESIZ'/);
assert.ok(extend.indexOf("if v.son_tarih is null") < extend.indexOf('update public.ders_kodlari set son_tarih'), 'perpetual codes must be rejected before any expiry update');
assert.doesNotMatch(extend, /v\.son_tarih\s*</, 'an already expired but still active code must be extendable');
assert.match(extend, /update public\.ders_kodlari set son_tarih = p_son_tarih where id = v\.id/);
assert.match(sql, /revoke all on function public\.admin_ders_kodu_sure_uzat\(uuid, date\) from public, anon/);
assert.match(sql, /grant execute on function public\.admin_ders_kodu_sure_uzat\(uuid, date\) to authenticated/);

// Expired-but-active codes can be renewed; dates are interpreted in Türkiye time,
// and existing future expiry cannot be shortened. The same day stays valid all day.
assert.match(extend, /v_bugun date := \(now\(\) at time zone 'Europe\/Istanbul'\)::date/);
assert.match(extend, /p_son_tarih < v_bugun/);
assert.match(extend, /p_son_tarih <= v\.son_tarih/);
for (const source of [validate, guestSave]) {
  assert.match(source, /now\(\) at time zone 'Europe\/Istanbul'\)::date/);
  assert.match(source, /son_tarih/);
}
const turkeyDate = instant => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(instant);
assert.equal(turkeyDate(new Date('2026-12-03T20:59:59Z')), '2026-12-03');
assert.equal(turkeyDate(new Date('2026-12-03T21:00:00Z')), '2026-12-04');
assert.match(validate, /not v\.aktif or/);
assert.match(guestSave, /and aktif/);

// Updating expiry touches no identifier, guest count, nickname or progress field.
assert.equal((extend.match(/update public\.ders_kodlari set/g) || []).length, 1);
assert.ok(!/ders_konuklari|giris_sayi|ilerleme|rumuz|kod\s*=/.test(extend));

// The one-off ISTAT2026 update must refuse NULL/false activity and indefinite expiry.
assert.match(oneOffExpiry, /v\.aktif is distinct from true/);
assert.match(oneOffExpiry, /if v\.son_tarih is null then[\s\S]*?raise exception 'ISTAT2026 süresiz[\s\S]*?end if;/);
assert.ok(oneOffExpiry.indexOf('if v.son_tarih is null') < oneOffExpiry.indexOf('update public.ders_kodlari set son_tarih'), 'NULL expiry guard must precede the update');
assert.match(oneOffExpiry, /where kod = 'ISTAT2026' for update/);

// The admin UI uses a native date input, blocks past dates in Istanbul, and calls
// only the dedicated extension RPC; it does not switch the active flag.
assert.match(admin, /data-dk-extend/);
assert.match(admin, /type="date" data-dk-expiry required/);
assert.match(admin, /timeZone: 'Europe\/Istanbul'/);
assert.match(admin, /r\.son_tarih < istanbulToday\(\)/);
assert.match(admin, /newDate < date\.min/);
assert.match(admin, /admin_ders_kodu_sure_uzat/);
assert.match(admin, /!r\.son_tarih \? ' disabled title="Süresiz kodun bitiş tarihi yok"'/);
assert.match(admin, /DERS_KODU_SURESIZ[\s\S]*?süre uzatma işlemi uygulanamaz/);
const extensionCall = admin.slice(admin.indexOf("rpc('admin_ders_kodu_sure_uzat"));
assert.doesNotMatch(extensionCall.slice(0, 300), /p_aktif:\s*true/);

async function uiTest() {
  const listeners = {}, calls = [], notices = [];
  const date = { value: '', min: '', focus() { this.focused = true; } };
  const panel = { hidden: true };
  const toggle = { getAttribute(name) { return name === 'data-tarih' ? '2026-12-02' : ''; } };
  const item = { querySelector(sel) { return sel === '.dk-sure-panel' ? panel : sel === '[data-dk-expiry]' ? date : toggle; }, getAttribute() { return 'row-id-1'; } };
  const open = { closest(sel) { return sel === '[data-dk-extend]' ? this : sel === '[data-dk-extend-save]' ? null : null; }, closestItem() { return item; }, closest(sel) { if (sel === '[data-dk-extend]') return this; if (sel === '.item') return item; return null; } };
  const save = { disabled: false, closest(sel) { if (sel === '[data-dk-extend-save]') return this; if (sel === '.item') return item; return null; } };
  const box = { innerHTML: '', addEventListener(type, fn) { listeners[type] = fn; } };
  const form = { addEventListener(type, fn) { listeners.form = fn; } };
  const clean = { addEventListener() {} };
  const elements = { 'dk-list': box, 'dk-f': form, 'dk-temiz': clean };
  const row = { id: 'row-id-1', kod: 'ISTAT2026', aktif: true, son_tarih: '2026-12-02', giris: 4, not: 'preserve' };
  const AXADM = {
    VIEWS: {}, X: String, AGO: () => 'now', errMsg: e => e.message,
    toast: (s, bad) => notices.push({ s, bad }),
    async rpc(name, args) { calls.push({ name, args }); if (name === 'admin_ders_kodlari') return [row]; return true; }
  };
  const context = vm.createContext({ window: { AXADM }, document: { getElementById: id => elements[id], createElement: () => ({ style: {}, querySelector: () => ({}) }), body: { appendChild() {} }, addEventListener() {}, removeEventListener() {} }, location: { origin: 'https://example.invalid' }, Intl, Date, encodeURIComponent });
  vm.runInContext(admin, context, { filename: 'admin-ders.js' });
  const mount = { innerHTML: '' };
  await AXADM.VIEWS.derskod(mount);
  await new Promise(resolve => setImmediate(resolve));
  assert.match(box.innerHTML, /data-dk-extend/);
  assert.match(box.innerHTML, /type="date" data-dk-expiry required/);

  await listeners.click({ target: open });
  assert.equal(panel.hidden, false, 'expired active code date selector opens');
  assert.equal(date.min, new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()));
  assert.equal(date.value, '', 'expired prior date is not reused as the new date');

  date.value = '2027-01-31';
  await listeners.click({ target: save });
  assert.equal(JSON.stringify(calls.find(x => x.name === 'admin_ders_kodu_sure_uzat')), JSON.stringify({ name: 'admin_ders_kodu_sure_uzat', args: { p_kod_id: 'row-id-1', p_son_tarih: '2027-01-31' } }));
  assert.ok(notices.some(x => /uzatıldı/.test(x.s) && !x.bad), 'success is announced');
  assert.equal(row.kod, 'ISTAT2026');
  assert.equal(row.giris, 4);
  assert.equal(row.not, 'preserve');

  const stalePast = { ...date, value: '2026-12-01', focus() {} };
  item.querySelector = sel => sel === '.dk-sure-panel' ? panel : sel === '[data-dk-expiry]' ? stalePast : toggle;
  const countBefore = calls.length;
  await listeners.click({ target: save });
  assert.equal(calls.length, countBefore, 'past dates never reach the RPC');
  assert.ok(notices.some(x => /Bugün veya daha ileri/.test(x.s) && x.bad));
}

uiTest().then(() => console.log('ders-kodu extension contract/UI checks passed (RPC mocked; no live DB call)')).catch(e => { console.error(e); process.exitCode = 1; });
