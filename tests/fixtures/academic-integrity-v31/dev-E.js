'use strict';
/* v3.1 GELİŞTİRME E: kapsam (istenen bileşen) — türev aileleri OK, gerçek eksik kritik. Biçim: _ai-olc degerleE ({id, lang, note, slides, req:[[ad, 'OK'|'EKSIK']]}). */
module.exports = [
  { id: 'e1', lang: 'en', note: 'Water resources management.', slides: [['Managing Water Resources', ['Allocation and quality.']], ['Wrap up', ['Main points.']]], req: [['Water resources management', 'OK']] },
  { id: 'e2', lang: 'en', note: 'Project management.', slides: [['Project Management Basics', ['Planning and tracking.']], ['Wrap up', ['Main points.']]], req: [['Project management', 'OK'], ['Risk register', 'EKSIK']] },
  { id: 'e3', lang: 'en', note: 'Waste management.', slides: [['How Waste Is Managed', ['Collection and sorting.']], ['Wrap up', ['Main points.']]], req: [['Waste management', 'OK']] },
  { id: 'e4', lang: 'en', note: 'Mismanagement cases.', slides: [['Managing a Budget', ['Planning and control.']], ['Wrap up', ['Main points.']]], req: [['Mismanagement', 'EKSIK']] },
  { id: 'e5', lang: 'en', note: 'Water treatment.', slides: [['Drip Irrigation', ['Emitters and lines.']], ['Wrap up', ['Main points.']]], req: [['Water treatment', 'EKSIK']] },
  { id: 'e6', lang: 'en', note: 'General principles.', slides: [['Generation of Power', ['Turbines.']], ['Wrap up', ['Main points.']]], req: [['General principles', 'EKSIK']] },
];
