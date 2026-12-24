'use strict';
/* geliştirme kümesinin tamamı (mühürlü kabul kümesinden AYRI) */
module.exports = [].concat(require('./dev-mevcut-tr.js'), require('./dev-mevcut-en.js'), require('./dev-eksik.js'), require('./dev-diger.js'), (() => { try { return require('./dev-kismi-ek.js'); } catch (e) { return []; } })());
