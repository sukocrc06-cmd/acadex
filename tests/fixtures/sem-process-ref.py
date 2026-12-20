# Bağımsız referans: statsmodels OLS/HC3 + numpy/scipy; bootstrap dizinleri mulberry32 ile (JS ile aynı)
import os, numpy as np, pandas as pd, json, statsmodels.api as sm
from scipy import stats, optimize
d = pd.read_csv(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sem-process.csv'))
def mulberry32(seed):
    a = seed & 0xffffffff
    def nxt():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xffffffff
        t = a
        t = (((t ^ (t >> 15)) * (t | 1)) & 0xffffffff)
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xffffffff)) & 0xffffffff
        return ((t ^ (t >> 14)) & 0xffffffff) / 4294967296
    return nxt
ILK, IKI, DW = [7, 8, 58, 59], [14, 15, 58, 59], [1, 5, 8, 15, 59]  # 20.12.2026: 2, 3, 5, 59 eklendi
def denk(sp):
    m, M, w = sp['model'], sp.get('m', []), sp.get('w')
    if m == 1: return [(sp['y'], [sp['x'], w, (sp['x'], w)])]
    z = sp.get('z')
    if m == 2: return [(sp['y'], [sp['x'], w, z, (sp['x'], w), (sp['x'], z)])]
    if m == 3: return [(sp['y'], [sp['x'], w, z, (sp['x'], w), (sp['x'], z), (w, z), (sp['x'], w, z)])]
    D = []
    for i, mi in enumerate(M):
        t = [sp['x']] + (M[:i] if m == 6 else []) + ([w, (sp['x'], w)] if m in ILK else [])
        D.append((mi, t))
    ty = [sp['x']] + M + ([w] if m in (5, 8, 14, 15, 58, 59) else []) + ([(sp['x'], w)] if m in (5, 8, 15, 59) else []) + ([(mi, w) for mi in M] if m in IKI else [])
    D.append((sp['y'], ty)); return D
def tasarim(df, yy, terim, cov):
    X = np.column_stack([np.ones(len(df))] + [np.prod([df[q].values for q in a], axis=0) if isinstance(a, tuple) else df[a].values for a in terim] + [df[c].values for c in cov])
    return X, df[yy].values
def ad(a): return ' × '.join(a) if isinstance(a, tuple) else a
def calis(sp):
    m = sp['model']; M = sp.get('m', []); w = sp.get('w'); cov = sp.get('cov', [])
    kul = [sp['x'], sp['y']] + M + ([w] if w else []) + ([sp['z']] if sp.get('z') else []) + cov
    df = d[kul].dropna().reset_index(drop=True).astype(float)
    D = denk(sp)
    if sp.get('merkez'):
        urun = set(v for _, t in D for a in t if isinstance(a, tuple) for v in a)
        for a in urun: df[a] = df[a] - df[a].mean()
    n = len(df); guven = sp.get('guven', 0.95); hc3 = sp.get('hc3', False)
    fit = lambda X, y: sm.OLS(y, X).fit(cov_type='HC3', use_t=True) if hc3 else sm.OLS(y, X).fit(use_t=True)
    out = {'n': n, 'denklemler': []}; fits = []
    for yy, t in D:
        X, y = tasarim(df, yy, t, cov); f = fit(X, y); fits.append((f, t))
        k = X.shape[1]; R = np.zeros((k - 1, k)); R[:, 1:] = np.eye(k - 1)
        wt = f.wald_test(R, use_f=True, scalar=True)
        ci = f.conf_int(1 - guven)
        et = []
        for j, a in enumerate(t):
            if isinstance(a, tuple):
                keep = [q for q in range(k) if q != j + 1]
                r2r = sm.OLS(y, X[:, keep]).fit().rsquared
                w1 = f.wald_test(np.eye(k)[[j + 1]], use_f=True, scalar=True)
                et.append({'terim': ad(a), 'R2chng': f.rsquared - r2r, 'F': float(w1.fvalue), 'p': float(w1.pvalue)})
        out['denklemler'].append({'y': yy, 'b': f.params.tolist(), 'se': f.bse.tolist(), 't': f.tvalues.tolist(), 'p': f.pvalues.tolist(), 'll': ci[:, 0].tolist(), 'ul': ci[:, 1].tolist(), 'R2': f.rsquared, 'MSE': f.mse_resid, 'F': float(wt.fvalue), 'pF': float(wt.pvalue), 'df2': int(f.df_resid), 'etkilesim': et})
    # düzenleyici değerleri
    wv = None
    if w:
        wvals = df[w].values; u = np.unique(wvals)
        if len(u) <= 2: wv = u.tolist()
        elif sp.get('prob') == 'ortsd': mu, s = wvals.mean(), wvals.std(ddof=1); wv = [mu - s, mu, mu + s]
        else: wv = np.percentile(wvals, [16, 50, 84]).tolist()
    out['wler'] = wv
    if m in DW:
        f, t = fits[-1]; ix = 1 + t.index(sp['x']); iw = 1 + t.index((sp['x'], w)); k = len(f.params)
        def kos(val):
            c = np.zeros(k); c[ix] = 1; c[iw] = val; r = f.t_test(c); ci = r.conf_int(1 - guven)[0]
            return {'w': val, 'etki': float(r.effect[0]), 'se': float(r.sd[0][0]), 'p': float(r.pvalue), 'll': float(ci[0]), 'ul': float(ci[1])}
        out['kosullu'] = [kos(v) for v in wv]
        if m == 1 and len(np.unique(df[w])) > 2:
            tc = stats.t.ppf(1 - (1 - guven) / 2, f.df_resid); lo, hi = df[w].min(), df[w].max()
            g = lambda v: abs(kos(v)['etki'] / kos(v)['se']) - tc
            izg = np.linspace(lo, hi, 2001); vals = [g(v) for v in izg]; kok = []
            for a, b2, va, vb in zip(izg[:-1], izg[1:], vals[:-1], vals[1:]):
                if va == 0: kok.append(a)
                elif va * vb < 0: kok.append(optimize.brentq(g, a, b2, xtol=1e-12))
            out['jn'] = [{'w': r, 'alt': float((df[w] < r).mean() * 100), 'ust': float((df[w] > r).mean() * 100)} for r in kok]
    if m in (2, 3):
        f, t = fits[-1]; k = len(f.params); zz = sp['z']; zvals = df[zz].values; uz = np.unique(zvals)
        if len(uz) <= 2: zv = uz.tolist()
        elif sp.get('prob') == 'ortsd': mu, s0 = zvals.mean(), zvals.std(ddof=1); zv = [mu - s0, mu, mu + s0]
        else: zv = np.percentile(zvals, [16, 50, 84]).tolist()
        ix = lambda a: 1 + t.index(a); out['kosullu'] = []
        for wv_ in wv:
            for zv_ in zv:
                c = np.zeros(k); c[ix(sp['x'])] = 1; c[ix((sp['x'], w))] = wv_; c[ix((sp['x'], zz))] = zv_
                if m == 3: c[ix((sp['x'], w, zz))] = wv_ * zv_
                r = f.t_test(c); ci = r.conf_int(1 - guven)[0]
                out['kosullu'].append({'w': wv_, 'z': zv_, 'etki': float(r.effect[0]), 'se': float(r.sd[0][0]), 'p': float(r.pvalue), 'll': float(ci[0]), 'ul': float(ci[1])})
    if m in (4, 6):
        X = np.column_stack([np.ones(n), df[sp['x']].values] + [df[c].values for c in cov]); f = fit(X, df[sp['y']].values)
        out['toplam'] = {'b': float(f.params[1]), 'se': float(f.bse[1]), 'p': float(f.pvalues[1])}
    # bootstrap (Model 1 dışı)
    if m not in (1, 2, 3):
        def hedef(bs):
            yD = len(D) - 1; co = lambda di, a: bs[di][1 + D[di][1].index(a)]
            if m in (4, 5):
                v = [co(i, sp['x']) * co(yD, mi) for i, mi in enumerate(M)]; return v + ([sum(v)] if len(M) > 1 else [])
            if m == 6:
                res = []; nM = len(M)
                for mask in range(1, 1 << nM):
                    yol = [M[i] for i in range(nM) if mask & (1 << i)]
                    v = co(M.index(yol[0]), sp['x'])
                    for j in range(1, len(yol)): v *= co(M.index(yol[j]), yol[j - 1])
                    v *= co(yD, yol[-1]); res.append((len(yol) * 100 + mask, v))
                res.sort(); vv = [r[1] for r in res]; return vv + [sum(vv)]
            res = []
            for i, mi in enumerate(M):
                a1 = co(i, sp['x']); a3 = co(i, (sp['x'], w)) if m in ILK else 0; b1 = co(yD, mi); b3 = co(yD, (mi, w)) if m in IKI else 0
                res += [(a1 + a3 * v) * (b1 + b3 * v) for v in wv]
                if m not in (58, 59): res.append(a3 * b1 if m in ILK else a1 * b3)
            return res
        Xs = [tasarim(df, yy, t, cov) for yy, t in D]
        orj = hedef([np.linalg.lstsq(X, y, rcond=None)[0] for X, y in Xs])
        B = sp['B']; rnd = mulberry32(sp.get('tohum', 1) or 1); cek = []
        while len(cek) < B:
            idx = np.array([int(np.floor(rnd() * n)) for _ in range(n)])
            bs = []
            for X, y in Xs:
                Xi = X[idx]
                if np.linalg.matrix_rank(Xi) < Xi.shape[1]: bs = None; break
                bs.append(np.linalg.solve(Xi.T @ Xi, Xi.T @ y[idx]))
            if bs is None: continue
            cek.append(hedef(bs))
        cek = np.array(cek); j = max(1, int(np.floor(B * (1 - guven) / 2 + 1e-9)))  # 600·0,1/2 kayan noktada 29,999…
        s = np.sort(cek, axis=0)
        out['hedef'] = [{'v': float(orj[i]), 'bootSE': float(cek[:, i].std(ddof=1)), 'll': float(s[j - 1, i]), 'ul': float(s[min(B - 1, B - j), i])} for i in range(len(orj))]
    return out
SP = {
 'A': {'model': 1, 'x': 'X', 'y': 'Y', 'w': 'W', 'cov': ['C']},
 'B': {'model': 1, 'x': 'X', 'y': 'Y', 'w': 'D', 'hc3': True, 'merkez': True},
 'C': {'model': 4, 'x': 'X', 'y': 'Y', 'm': ['M1', 'M2'], 'cov': ['C'], 'B': 1000, 'tohum': 7},
 'D': {'model': 6, 'x': 'X', 'y': 'Y', 'm': ['M1', 'M2'], 'B': 1000, 'tohum': 3},
 'E': {'model': 7, 'x': 'X', 'y': 'Y', 'm': ['M1'], 'w': 'W', 'B': 1000, 'tohum': 11, 'merkez': True},
 'F': {'model': 8, 'x': 'X', 'y': 'Y', 'm': ['M1', 'M2'], 'w': 'W', 'B': 600, 'tohum': 5, 'guven': 0.9},
 'G': {'model': 14, 'x': 'X', 'y': 'Y', 'm': ['M1'], 'w': 'D', 'B': 800, 'tohum': 2},
 'H': {'model': 15, 'x': 'X', 'y': 'Y', 'm': ['M1'], 'w': 'W', 'B': 800, 'tohum': 9, 'prob': 'ortsd', 'hc3': True},
 'I': {'model': 58, 'x': 'X', 'y': 'Y', 'm': ['M1'], 'w': 'W', 'B': 800, 'tohum': 4, 'cov': ['C']},
 'J': {'model': 2, 'x': 'X', 'y': 'Y', 'w': 'W', 'z': 'D', 'cov': ['C']},
 'K': {'model': 3, 'x': 'X', 'y': 'Y', 'w': 'W', 'z': 'M2', 'merkez': True, 'hc3': True},
 'L': {'model': 5, 'x': 'X', 'y': 'Y', 'm': ['M1', 'M2'], 'w': 'W', 'B': 600, 'tohum': 8},
 'M': {'model': 59, 'x': 'X', 'y': 'Y', 'm': ['M1'], 'w': 'D', 'B': 600, 'tohum': 6, 'cov': ['C']},
}
R = {k: {'tanim': v, 'ref': calis(v)} for k, v in SP.items()}
R['_not'] = 'Bağımsız referans (statsmodels 0.15 OLS/HC3 use_t, wald_test, t_test; numpy percentile tip 7; scipy brentq ile JN; bootstrap dizinleri mulberry32, Hayes yüzdelik GA). tests/fixtures/sem-process.csv benzetim verisi (numpy, tohum 20261219), gerçek çalışma değil.'
json.dump(R, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sem-process.json'), 'w'), ensure_ascii=False)
print({k: (v['ref']['n'], len(v['ref'].get('hedef', []))) for k, v in R.items() if k != '_not'})
print(R['A']['ref']['jn'], R['A']['ref']['kosullu'][0])
