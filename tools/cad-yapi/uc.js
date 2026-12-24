/* tools/cad-yapi/uc.js: cad/yapi/uc.js paketini üretir (three.js 0.160.0 + three-mesh-bvh 0.7.3, tek ES modülü, kendi sunucumuzdan).
   Site bu dosyaya bağımlı değildir; yalnız sürüm yükseltirken ya da uc.src.js'e yeni bir dışa aktarım eklerken çalıştır:
     npm i --no-save three@0.160.0 three-mesh-bvh@0.7.3 esbuild
     node tools/cad-yapi/uc.js */
'use strict';
const path = require('node:path');
require('esbuild').buildSync({ entryPoints: [path.join(__dirname, 'uc.src.js')], bundle: true, minify: true, format: 'esm', legalComments: 'eof', charset: 'utf8', outfile: path.join(__dirname, '../../cad/yapi/uc.js') });
console.log('cad/yapi/uc.js yazıldı');
