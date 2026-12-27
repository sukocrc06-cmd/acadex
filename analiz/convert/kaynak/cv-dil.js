/* ACADEX CONVERT · arayüz dili (cv-dil.js), 27.12.2026: T('Türkçe', 'English'). Seçim tanıtım sayfasıyla ortak: acadex.analiz.dil, ?lang=en */
const DIL = (() => { let d = 'tr'; try { d = localStorage.getItem('acadex.analiz.dil') || 'tr'; const p = new URLSearchParams(location.search).get('lang'); if (p === 'en' || p === 'tr') d = p; } catch (e) { /* depolama kapalı */ } return d === 'en' ? 'en' : 'tr'; })();
const T = (tr, en) => (DIL === 'en' ? en : tr);
/* motor/ içindeki betiği bir kez yükle */
const betik = (() => { const M = {}; return (yol, ad) => (window[ad] ? Promise.resolve(window[ad]) : (M[yol] = M[yol] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = PDF.KOK + yol; s.onload = () => ok(window[ad]); s.onerror = () => { delete M[yol]; s.remove(); no(new Error(T('Gerekli dosya indirilemedi. Bağlantınızı kontrol edin.', 'A required file could not be downloaded. Check your connection.'))); }; document.head.appendChild(s); }))); })();
