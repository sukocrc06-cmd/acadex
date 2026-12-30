/* Convert parçalarının beklediği ortak adlar (burada arayüz Türkçedir) */
const DIL = 'tr', T = (tr) => tr;
const betik = (() => { const M = {}; return (yol, ad) => (window[ad] ? Promise.resolve(window[ad]) : (M[yol] = M[yol] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = /^(https?:|latince\/|\.\.\/)/.test(yol) ? yol : PDF.KOK + yol; s.onload = () => ok(window[ad]); s.onerror = () => { delete M[yol]; s.remove(); no(new Error('Gerekli dosya indirilemedi. Bağlantını kontrol et.')); }; document.head.appendChild(s); }))); })();
