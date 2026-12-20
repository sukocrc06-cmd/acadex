# Acadex Power Faz 1 · bağımsız referans (scipy.stats nct/ncx2/norm/chi2 + brentq) — Acadex kodundan bağımsız yazıldı.
# Ayrıca "gpower": G*Power kılavuzu ve Faul ve ark. (2009) makalesindeki yayımlanmış örnek çıktılar (elle aktarıldı).
import os, json, math, numpy as np
from scipy import stats as S
from scipy.optimize import brentq
K = os.path.dirname(os.path.abspath(__file__))
ARE = {'normal': 3 / math.pi, 'lojistik': math.pi ** 2 / 9, 'laplace': 1.5, 'minare': 108 / 125}
def tpow(d, df, a, k):
    if k == 2: c = S.t.isf(a / 2, df); return S.nct.sf(c, df, d) + S.nct.cdf(-c, df, d)
    c = S.t.isf(a, df); return S.nct.sf(c, df, d) if d >= 0 else S.nct.cdf(-c, df, d)
def zpow(m, s, a, k):
    if k == 2: c = S.norm.isf(a / 2); return S.norm.sf((c - m) / s) + S.norm.cdf((-c - m) / s)
    c = S.norm.isf(a); return S.norm.sf((c - m) / s) if m >= 0 else S.norm.cdf((-c - m) / s)
def psi1(ab, ac, bc): return bc * (1 - ab**2 - ac**2) - .5 * ab * ac * (1 - ab**2 - ac**2 - bc**2)
def psi2(ab, cd, ac, ad, bc, bd): return .5 * ((ac - ab*bc)*(bd - bc*cd) + (ad - ac*cd)*(bc - ab*ac) + (ac - ad*cd)*(bd - ab*ad) + (ad - ab*bd)*(bc - bd*cd))
def guc(id, p):
    a, k = p['alfa'], p.get('kuyruk', 2); N = p.get('N'); n1, n2 = p.get('n1'), p.get('n2')
    if id == 't_bagimsiz': return tpow(p['d'] * math.sqrt(n1*n2/(n1+n2)), n1+n2-2, a, k)
    if id in ('t_bag', 't_ort1'): e = p.get('dz', p.get('d')); return tpow(e * math.sqrt(N), N - 1, a, k)
    if id == 't_nb': r = p['r']; return tpow(math.copysign(math.sqrt(r*r*N/(1-r*r)), r), N - 2, a, k)
    if id == 't_egim1': rho = p['b']*p['sx']/p['sy']; sig = p['sy']*math.sqrt(1-rho**2); return tpow(math.sqrt(N)*p['sx']*(p['b']-p['b0'])/sig, N-2, a, k)
    if id == 't_egim2': return tpow(p['fark']/(p['s']*math.sqrt(1/(n1*p['sx1']**2)+1/(n2*p['sx2']**2))), n1+n2-4, a, k)
    if id == 't_regk': return tpow(math.sqrt(p['f2']*N), N-p['p']-1, a, k)
    if id in ('w_ort1', 'w_bag'): kk = ARE[p['ana']]; e = p.get('dz', p.get('d')); return tpow(e*math.sqrt(N*kk), N*kk-1, a, k)
    if id == 'w_mwu': kk = ARE[p['ana']]; return tpow(p['d']*math.sqrt(kk*n1*n2/(n1+n2)), (n1+n2)*kk-2, a, k)
    if id == 't_genel': return tpow(p['ncp'], p['df'], a, k)
    if id == 'k_uyum': c = S.chi2.isf(a, p['sd']); return S.ncx2.sf(c, p['sd'], p['w']**2*N)
    if id == 'k_genel': c = S.chi2.isf(a, p['df']); return S.ncx2.sf(c, p['df'], p['ncp'])
    if id == 'k_var':
        df, r = N-1, p['oranv']
        if k == 2: return S.chi2.cdf(S.chi2.ppf(a/2, df)/r, df) + S.chi2.sf(S.chi2.isf(a/2, df)/r, df)
        return S.chi2.sf(S.chi2.isf(a, df)/r, df) if r > 1 else S.chi2.cdf(S.chi2.ppf(a, df)/r, df)
    if id == 'z_r2': return zpow(p['q']/math.sqrt(1/(n1-3)+1/(n2-3)), 1, a, k)
    if id == 'z_rbag':
        ab, ac, bc = p['rab'], p['rac'], p['rbc']; c0 = psi1(ab, ab, bc)/(1-ab*ab)**2; c1 = psi1(ab, ac, bc)/((1-ab*ab)*(1-ac*ac)); q = math.atanh(ac)-math.atanh(ab)
        return zpow(q*math.sqrt(N-3)/math.sqrt(2-2*c0), math.sqrt((2-2*c1)/(2-2*c0)), a, k)
    if id == 'z_rbag0':
        ab, cd = p['rab'], p['rcd']; o = (p['rac'], p['rad'], p['rbc'], p['rbd']); c0 = psi2(ab, ab, *o)/(1-ab*ab)**2; c1 = psi2(ab, cd, *o)/((1-ab*ab)*(1-cd*cd)); q = math.atanh(cd)-math.atanh(ab)
        return zpow(q*math.sqrt(N-3)/math.sqrt(2-2*c0), math.sqrt((2-2*c1)/(2-2*c0)), a, k)
    if id == 'z_genel': return zpow(p['m1'], p['s1'], a, k)
rng = np.random.default_rng(20261220)
VAKA = []
def ekle(id, p): VAKA.append({'id': id, 'p': p, 'guc': float(guc(id, p))})
for _ in range(6):
    a = float(rng.choice([.01, .05, .1])); k = int(rng.choice([1, 2]))
    n1, n2 = int(rng.integers(5, 300)), int(rng.integers(5, 300)); N = int(rng.integers(12, 500)); d = float(np.round(rng.uniform(.1, 1.2), 3)) * float(rng.choice([1, -1]))
    ekle('t_bagimsiz', dict(alfa=a, kuyruk=k, n1=n1, n2=n2, d=d)); ekle('t_bag', dict(alfa=a, kuyruk=k, N=N, dz=d)); ekle('t_ort1', dict(alfa=a, kuyruk=k, N=N, d=d))
    ekle('t_nb', dict(alfa=a, kuyruk=k, N=N, r=round(d/3, 3))); ekle('t_egim1', dict(alfa=a, kuyruk=k, N=N, b=round(d/4, 3), b0=0.05, sx=1.3, sy=2.1))
    ekle('t_egim2', dict(alfa=a, kuyruk=k, n1=n1, n2=n2, fark=abs(d)/3, s=.9, sx1=1.1, sx2=.8)); ekle('t_regk', dict(alfa=a, kuyruk=k, N=N, f2=abs(d)/8, p=4))
    for ana in ARE: ekle('w_ort1', dict(alfa=a, kuyruk=k, N=N, d=d, ana=ana)); ekle('w_mwu', dict(alfa=a, kuyruk=k, n1=n1, n2=n2, d=d, ana=ana))
    ekle('w_bag', dict(alfa=a, kuyruk=k, N=N, dz=d, ana='normal')); ekle('t_genel', dict(alfa=a, kuyruk=k, ncp=d*3, df=N/3))
    ekle('k_uyum', dict(alfa=a, N=N, w=abs(d)/4, sd=int(rng.integers(1, 12)))); ekle('k_genel', dict(alfa=a, ncp=abs(d)*12, df=3.5))
    ekle('k_var', dict(alfa=a, kuyruk=k, N=N, oranv=float(rng.choice([.5, .7, 1.4, 2.0])))); ekle('z_r2', dict(alfa=a, kuyruk=k, n1=n1, n2=n2, q=d/2))
    ekle('z_rbag', dict(alfa=a, kuyruk=k, N=N, rac=.45, rab=.2, rbc=float(rng.choice([.1, .3, .5])))); ekle('z_rbag0', dict(alfa=a, kuyruk=k, N=N, rcd=.5, rab=.25, rac=.3, rad=.2, rbc=.25, rbd=.35)); ekle('z_genel', dict(alfa=a, kuyruk=k, m1=d*2, s1=1.2))
# G*Power yayımlanmış çıktılar (kılavuz bölüm 12, 15–17, 20; Faul ve ark., 2009)
GP = [
  {'id': 't_bagimsiz', 'tur': 'apriori', 'p': dict(d=.5, alfa=.05, hedef=.95, kuyruk=2, oran=1), 'n1': 105, 'n2': 105, 'ncp': 3.622844, 'kritik': 1.971435, 'df': 208, 'kaynak': 'G*Power kılavuzu, iki bağımsız ortalama'},
  {'id': 't_nb', 'tur': 'apriori', 'p': dict(r=.25, alfa=.05, hedef=.95, kuyruk=1), 'N': 164, 'ncp': 3.306559, 'kritik': 1.654314, 'df': 162, 'guc': .950308, 'kaynak': 'G*Power kılavuzu bölüm 16'},
  {'id': 't_egim1', 'tur': 'posthoc', 'p': dict(b=-.0667, b0=0, sx=7.5, sy=4, N=100, alfa=.05, kuyruk=2), 'N': 100, 'ncp': -1.260522, 'kritik': 1.984467, 'df': 98, 'guc': .238969, 'kaynak': 'G*Power kılavuzu bölüm 12 (Dupont ve Plummer, 1998)'},
  {'id': 't_egim1', 'tur': 'apriori', 'p': dict(b=.2, b0=.4, sx=1, sy=1, alfa=.05, hedef=.95, kuyruk=1), 'N': 262, 'kaynak': 'Faul ve ark. (2009)'},
  {'id': 't_egim2', 'tur': 'apriori', 'p': dict(fark=.01592, s=.5578413, sx1=9.02914, sx2=11.86779, oran=1.571428, alfa=.05, hedef=.8, kuyruk=2), 'n1': 163, 'n2': 256, 'kritik': 1.965697, 'df': 415, 'ncp': 2.811598, 'guc': .800980, 'tol': 1e-3, 'kaynak': 'G*Power kılavuzu bölüm 17 (girdiler 4–7 anlamlı basamakla yayımlanmış)'},
  {'id': 't_egim2', 'tur': 'posthoc', 'p': dict(fark=.57, s=.8, sx1=1, sx2=1, n1=30, n2=30, alfa=.05, kuyruk=1), 'guc': .860165, 'kaynak': 'Faul ve ark. (2009)'},
  {'id': 't_regk', 'tur': 'posthoc', 'p': dict(f2=.15, p=3, N=60, alfa=.05, kuyruk=2), 'guc': .838477, 'kaynak': 'Faul ve ark. (2009)'},
  {'id': 't_regk', 'tur': 'posthoc', 'p': dict(f2=.15, p=3, N=60, alfa=.05, kuyruk=1), 'guc': .906347, 'kaynak': 'Faul ve ark. (2009)'},
  {'id': 'z_rbag', 'tur': 'apriori', 'p': dict(rac=.27, rab=.17, rbc=.17, alfa=.05, hedef=.95, kuyruk=1), 'N': 1663, 'kaynak': 'Faul ve ark. (2009)'},
  {'id': 'z_rbag', 'tur': 'apriori', 'p': dict(rac=.27, rab=.17, rbc=.8, alfa=.05, hedef=.95, kuyruk=1), 'N': 408, 'kaynak': 'Faul ve ark. (2009)'}
]
# a priori / duyarlılık / ölçüt / uzlaşma referansı: scipy ile bağımsız çözüm
def apriori(id, p, iki):
    if iki:
        g = lambda n1: guc(id, dict(p, n1=n1, n2=p['oran']*n1)) - p['hedef']; lo = max(4, 4/p['oran']) + 1e-9; hi = 8
        while g(hi) < 0: hi *= 2
        n1s = brentq(g, lo, hi, xtol=1e-12); n1, n2 = math.ceil(n1s - 1e-9), math.ceil(p['oran']*n1s - 1e-9)
        while guc(id, dict(p, n1=n1, n2=n2)) < p['hedef']: n1 += 1; n2 = math.ceil(p['oran']*n1 - 1e-9)
        return {'n1': n1, 'n2': n2}
    N = 3
    while guc(id, dict(p, N=N)) < p['hedef']: N += 1
    return {'N': N}
COZ = []
for id, p, iki in [('t_bagimsiz', dict(d=.35, alfa=.05, hedef=.9, kuyruk=2, oran=1.5), 1), ('t_bag', dict(dz=.3, alfa=.01, hedef=.8, kuyruk=1), 0), ('w_mwu', dict(d=.6, ana='laplace', alfa=.05, hedef=.8, kuyruk=2, oran=2), 1), ('k_uyum', dict(w=.2, sd=3, alfa=.05, hedef=.8), 0), ('z_r2', dict(q=.25, alfa=.05, hedef=.9, kuyruk=2, oran=1), 1), ('k_var', dict(oranv=.6, alfa=.05, hedef=.9, kuyruk=1), 0)]:
    COZ.append({'id': id, 'tur': 'apriori', 'p': p, **apriori(id, p, iki)})
for id, p, ek, ar in [('t_bagimsiz', dict(alfa=.05, hedef=.8, kuyruk=2, n1=40, n2=60), 'd', (1e-6, 5)), ('t_nb', dict(alfa=.05, hedef=.9, kuyruk=1, N=80), 'r', (1e-6, .9999)), ('k_uyum', dict(alfa=.05, hedef=.95, N=150, sd=4), 'w', (1e-6, 5)), ('z_rbag', dict(alfa=.05, hedef=.8, kuyruk=2, N=300, rab=.2, rbc=.4), 'rac', (.2+1e-9, .95))]:
    COZ.append({'id': id, 'tur': 'duyarlilik', 'p': p, 'etki': brentq(lambda e: guc(id, dict(p, **{ek: e})) - p['hedef'], *ar, xtol=1e-14)})
for id, p in [('t_ort1', dict(d=.4, hedef=.8, kuyruk=2, N=40)), ('k_genel', dict(ncp=8, df=2, hedef=.7))]:
    COZ.append({'id': id, 'tur': 'olcut', 'p': p, 'alfa': brentq(lambda a: guc(id, dict(p, alfa=a)) - p['hedef'], 1e-12, 1-1e-9, xtol=1e-15)})
for id, p in [('t_bagimsiz', dict(d=.5, q=1, kuyruk=2, n1=50, n2=50)), ('z_genel', dict(m1=1.5, s1=1, q=4, kuyruk=1))]:
    COZ.append({'id': id, 'tur': 'uzlasma', 'p': p, 'alfa': brentq(lambda a: (1 - guc(id, dict(p, alfa=a)))/a - p['q'], 1e-14, 1-1e-12, xtol=1e-16)})
DAGILIM = {'nct': [[t, v, d, S.nct.cdf(t, v, d), S.nct.sf(t, v, d)] for t, v, d in [(1.97, 208, 3.6228), (-1.98, 98, -1.26), (2.5, 5, .5), (.3, 3, 4), (10, 40, 12), (-2, 10, 1), (1.65, 162, 3.3), (40, 30, 38), (2.2, 7.5, -1.5), (0, 12, 2)]],
  'ncx2': [[x, v, l, S.ncx2.cdf(x, v, l), S.ncx2.sf(x, v, l)] for x, v, l in [(3.84, 1, 5), (20, 10, 3), (100, 30, 80), (5, 4, .1), (.5, 2, 1), (300, 50, 200)]],
  'ncf': [[x, a, b, l, S.ncf.sf(x, a, b, l)] for x, a, b, l in [(2.5, 3, 40, 10), (4, 1, 20, 7), (1.2, 10, 100, 30)]],
  'qt': [[a, v, S.t.isf(a, v)] for a, v in [(.025, 208), (.05, 5), (.0005, 3), (.4, 30), (1e-6, 12.5)]],
  'qn': [[p, S.norm.ppf(p)] for p in [1e-10, .025, .5, .975, .99999]],
  'qc': [[a, v, S.chi2.isf(a, v), S.chi2.ppf(a, v)] for a, v in [(.05, 1), (.001, 20), (.975, 9), (.5, 3.5)]]}
json.dump({'dagilim': DAGILIM, '_not': 'Bağımsız referans: scipy %s (nct, ncx2, norm, chi2, brentq). "gpower" alanı G*Power 3.1 kılavuzu ve Faul ve ark. (2009) yayımlanmış örnekleri.' % __import__('scipy').__version__, 'vaka': VAKA, 'gpower': GP, 'coz': COZ}, open(os.path.join(K, 'power-ref.json'), 'w'), ensure_ascii=False, indent=0)
print(len(VAKA), len(GP), len(COZ)); print(COZ)
