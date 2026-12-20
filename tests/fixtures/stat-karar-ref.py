# Acadex Stat · karar.js bağımsız Python başvurusu (20.12.2026)
# ÇKKV: pymcdm 1.4.1 (TOPSIS, VIKOR, entropi, CRITIC) + numpy (AHP özvektörü, DEMATEL); IRT: girth (rasch/onepl/twopl/grm MML);
# fsQCA: kaba kuvvet (bütün olası terimler × en küçük kapsama), Ragin (2008) kalibrasyon formülü. Çalıştırma: python3 tests/fixtures/stat-karar-ref.py
import json, itertools, numpy as np
from pymcdm import methods, weights
out = {}
# ---------- ÇKKV ----------
X = np.array([[250, 16, 12, 5], [200, 16, 8, 3], [300, 32, 16, 4], [275, 32, 8, 4], [225, 16, 16, 2]], float)
yon = np.array([-1, 1, 1, 1])
ew = weights.entropy_weights(X)
# CRITIC: min-max normalizasyon (yönlü), örneklem SS (n−1), Pearson r (Diakoulaki ve ark., 1995)
N = np.zeros_like(X)
for j in range(4):
    mx, mn = X[:, j].max(), X[:, j].min()
    N[:, j] = (X[:, j] - mn) / (mx - mn) if yon[j] > 0 else (mx - X[:, j]) / (mx - mn)
sd = N.std(axis=0, ddof=1); R = np.corrcoef(N.T); C = sd * (1 - R).sum(axis=1); cw = C / C.sum()
w = np.array([0.35, 0.25, 0.25, 0.15])
tp = methods.TOPSIS(normalization_function=__import__('pymcdm').normalizations.vector_normalization)(X, w, yon)
vk = methods.VIKOR(v=0.5)(X, w, yon)
# MOORA oran sistemi (Brauers ve Zavadskas, 2006), ağırlıklı
V = X / np.sqrt((X ** 2).sum(axis=0)); moora = (V * w * yon).sum(axis=1)
out['ckkv'] = dict(X=X.tolist(), yon=yon.tolist(), w=w.tolist(), entropi=ew.tolist(), critic=cw.tolist(), topsis=tp.tolist(), vikorQ=vk.tolist(), moora=moora.tolist())
# AHP: iki uzman, geometrik ortalama, temel özvektör
A1 = np.array([[1, 3, 5, 7], [1/3, 1, 3, 5], [1/5, 1/3, 1, 3], [1/7, 1/5, 1/3, 1]])
A2 = np.array([[1, 2, 4, 6], [1/2, 1, 2, 4], [1/4, 1/2, 1, 3], [1/6, 1/4, 1/3, 1]])
G = np.exp((np.log(A1) + np.log(A2)) / 2)
def ahp(A):
    v, V2 = np.linalg.eig(A); i = np.argmax(v.real); ww = np.abs(V2[:, i].real); ww /= ww.sum(); lm = v.real[i]; k = len(A); ci = (lm - k) / (k - 1)
    return dict(w=ww.tolist(), lmax=float(lm), CR=float(ci / 0.90))
out['ahp'] = dict(A1=A1.tolist(), A2=A2.tolist(), birlesik=ahp(G), u1=ahp(A1), u2=ahp(A2))
# DEMATEL: iki uzman, aritmetik ortalama, T = N (I − N)^−1
D1 = np.array([[0, 3, 2, 1], [1, 0, 3, 2], [2, 1, 0, 3], [1, 2, 1, 0]], float)
D2 = np.array([[0, 4, 1, 2], [2, 0, 2, 3], [1, 2, 0, 4], [2, 1, 2, 0]], float)
Xd = (D1 + D2) / 2; s = max(Xd.sum(1).max(), Xd.sum(0).max()); Nd = Xd / s; T = Nd @ np.linalg.inv(np.eye(4) - Nd)
out['dematel'] = dict(D1=D1.tolist(), D2=D2.tolist(), T=T.tolist(), D=T.sum(1).tolist(), R=T.sum(0).tolist(), alfa=float(T.mean()))
# ---------- IRT ----------
from girth import rasch_mml, onepl_mml, twopl_mml, grm_mml
from girth.synthetic import create_synthetic_irt_dichotomous, create_synthetic_irt_polytomous
rng = np.random.default_rng(42)
th = rng.standard_normal(500); a = np.array([0.8, 1.0, 1.2, 1.5, 0.9, 1.3, 1.1, 0.7]); b = np.array([-1.5, -0.8, -0.3, 0, 0.4, 0.8, 1.2, 1.8])
Yd = (rng.random((8, 500)) < 1 / (1 + np.exp(-a[:, None] * (th[None, :] - b[:, None])))).astype(int)
r2 = twopl_mml(Yd); r1 = onepl_mml(Yd); rr = rasch_mml(Yd)
# GRM: 5 madde, 4 kategori
ag = np.array([1.0, 1.4, 0.9, 1.6, 1.2]); bg = np.array([[-1.5, -0.3, 1.0], [-1.0, 0.0, 1.2], [-2.0, -0.5, 0.6], [-0.8, 0.3, 1.5], [-1.2, 0.2, 0.9]])
Ps = 1 / (1 + np.exp(-ag[:, None, None] * (th[None, None, :] - bg[:, :, None])))
U = rng.random((5, 500)); Yg = (U[:, None, :] < Ps).sum(axis=1) + 1  # girth: kategoriler 1..K
rg = grm_mml(Yg)
out['irt'] = dict(Yd=Yd.T.tolist(), Yg=(Yg.T - 1).tolist(), twopl=dict(a=r2['Discrimination'].tolist(), b=r2['Difficulty'].tolist()), onepl=dict(a=float(np.atleast_1d(r1['Discrimination'])[0]), b=r1['Difficulty'].tolist()), rasch=dict(b=rr['Difficulty'].tolist()),
                  grm=dict(a=rg['Discrimination'].tolist(), b=np.asarray(rg['Difficulty']).tolist()))
# ---------- fsQCA ----------
def kal(x, e, c, i):
    lo = 3 * (x - c) / (i - c) if x >= c else -3 * (c - x) / (c - e)
    return np.exp(lo) / (1 + np.exp(lo))
ham = np.array([[12, 30, 5, 70], [25, 55, 8, 40], [8, 20, 2, 85], [30, 70, 9, 35], [15, 45, 6, 60], [22, 65, 3, 50], [5, 15, 1, 90], [28, 60, 7, 30], [18, 50, 9, 45], [10, 35, 4, 80], [27, 75, 8, 20], [20, 25, 5, 65]], float)
esik = [(8, 16, 26), (20, 40, 65), (2, 5, 8), (30, 55, 80)]
Cm = np.array([[kal(r[j], *esik[j]) for j in range(4)] for r in ham])
Y = np.array([0.95, 0.80, 0.05, 0.90, 0.60, 0.70, 0.05, 0.85, 0.80, 0.20, 0.95, 0.30])
C = Cm[:, :3]  # üç koşul, sonuç Y
nec = []
for j in range(3):
    for neg in (0, 1):
        x = 1 - C[:, j] if neg else C[:, j]; m = np.minimum(x, Y)
        nec.append(dict(j=j, neg=neg, tut=float(m.sum() / Y.sum()), kap=float(m.sum() / x.sum())))
rows = []
for kod in itertools.product('01', repeat=3):
    M = np.array([min(c[j] if kod[j] == '1' else 1 - c[j] for j in range(3)) for c in C]); n = int((M > 0.5).sum())
    inc = np.minimum(M, Y).sum() / M.sum(); pri = (np.minimum(M, Y).sum() - np.minimum(M, np.minimum(Y, 1 - Y)).sum()) / (M.sum() - np.minimum(M, np.minimum(Y, 1 - Y)).sum())
    rows.append(dict(kod=''.join(kod), n=n, tut=float(inc), pri=float(pri)))
pos = [r['kod'] for r in rows if r['n'] >= 1 and r['tut'] >= 0.8]; neg = [r['kod'] for r in rows if r['n'] >= 1 and r['tut'] < 0.8]; rem = [r['kod'] for r in rows if r['n'] < 1]
def kapsar(t, k): return all(c == '-' or c == k[i] for i, c in enumerate(t))
def enkucuk(izin):
    terim = [''.join(t) for t in itertools.product('01-', repeat=3)]
    gecerli = [t for t in terim if any(kapsar(t, p) for p in pos) and all(kapsar(t, p) is False or p in izin for p in [''.join(k) for k in itertools.product('01', repeat=3)])]
    lit = lambda t: sum(c != '-' for c in t)
    for boy in range(1, 5):
        cozum = [s for s in itertools.combinations(gecerli, boy) if all(any(kapsar(t, p) for t in s) for p in pos)]
        if cozum:
            en = min(sum(lit(t) for t in s) for s in cozum); return sorted(sorted(s) for s in cozum if sum(lit(t) for t in s) == en)
out['qca'] = dict(ham=ham.tolist(), esik=esik, C=Cm.tolist(), Y=Y.tolist(), nec=nec, rows=rows, karmasik=enkucuk(set(pos)), yalin=enkucuk(set(pos) | set(rem)))
# ---------- nitel: Cohen κ (iki kodlayıcı, kod başına var/yok) ----------
K1 = [['a', 'b'], ['a'], ['c'], ['b', 'c'], ['a'], [], ['b'], ['a', 'c'], ['c'], ['a', 'b']]
K2 = [['a'], ['a'], ['c'], ['b', 'c'], ['b'], ['c'], ['b'], ['a', 'c'], ['c'], ['a', 'b']]
from sklearn.metrics import cohen_kappa_score
out['nitel'] = dict(K1=K1, K2=K2, kappa={k: float(cohen_kappa_score([k in x for x in K1], [k in x for x in K2])) for k in 'abc'})
json.dump(out, open(__file__.replace('stat-karar-ref.py', 'stat-karar.json'), 'w'), indent=1)
print('tamam')
