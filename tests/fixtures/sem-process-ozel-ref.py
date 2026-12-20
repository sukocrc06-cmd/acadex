# Bağımsız referans (20.12.2026): genel koşullu süreç modeli (PROCESS "Özel model" ve 9-12, 16-19, 21, 74).
# Tanım (Hayes, 2022 şablon mantığı): her yol (a: X→M, b: M→Y, c': X→Y, d: M_i→M_j) '', W, Z, W+Z, W*Z ya da (yalnız b) X ile düzenlenir;
# düzenleyicinin ana etkisi o denklemde bir kez yer alır. Dolaylı etki = zincir boyunca koşullu yol katsayılarının çarpımı,
# düzenleyicilerin 16/50/84. yüzdelik (ya da ort ± SS; ikili ise iki değer) bütün birleşimlerinde (sıra W, Z, X); yüzdelik bootstrap.
# statsmodels OLS/HC3, t_test; bootstrap dizinleri mulberry32 (JS ile aynı). Çıktı: tests/fixtures/sem-process-ozel.json
import os, itertools, json, numpy as np, pandas as pd, statsmodels.api as sm
here = os.path.dirname(os.path.abspath(__file__)); d = pd.read_csv(os.path.join(here, 'sem-process.csv'))
def mulberry32(seed):
    a = seed & 0xffffffff
    def nxt():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xffffffff; t = a
        t = (((t ^ (t >> 15)) * (t | 1)) & 0xffffffff); t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xffffffff)) & 0xffffffff
        return ((t ^ (t >> 14)) & 0xffffffff) / 4294967296
    return nxt
HARF = {'': [], 'W': ['W'], 'Z': ['Z'], 'W+Z': ['W', 'Z'], 'W*Z': ['W', 'Z', 'WZ'], 'X': ['X']}
HAYES = {9: {'a': 'W+Z'}, 10: {'a': 'W+Z', 'c': 'W+Z'}, 11: {'a': 'W*Z'}, 12: {'a': 'W*Z', 'c': 'W*Z'}, 16: {'b': 'W+Z'}, 17: {'b': 'W+Z', 'c': 'W+Z'}, 18: {'b': 'W*Z'}, 19: {'b': 'W*Z', 'c': 'W*Z'}, 21: {'a': 'W', 'b': 'Z'}, 74: {'b': 'X'}}
def yapi(sp):
    M = sp.get('m', [])
    if sp['model'] in HAYES:
        h = HAYES[sp['model']]; return {'a': [h.get('a', '')] * len(M), 'b': [h.get('b', '')] * len(M), 'c': h.get('c', ''), 'bag': [], 'd': {}}
    y = sp['yapi']; return {'a': y['a'], 'b': y['b'], 'c': y.get('c', ''), 'bag': [tuple(b) for b in y.get('bag', [])], 'd': y.get('d', {})}
def ad(a): return ' × '.join(a) if isinstance(a, tuple) else a
def calis(sp):
    M = sp.get('m', []); Y = yapi(sp); cov = sp.get('cov', [])
    hepsi = Y['a'] + Y['b'] + [Y['c']] + list(Y['d'].values())
    W = sp['w'] if any('W' in HARF[s] for s in hepsi) else None; Z = sp['z'] if any('Z' in HARF[s] for s in hepsi) else None
    ad_ = {'W': W, 'Z': Z, 'X': sp['x']}
    def yt(P, s):  # yol terimleri
        r = [P]
        for h in HARF[s]: r.append((P, sp['x']) if h == 'X' else (P, ad_[h]) if h in ('W', 'Z') else (P, W, Z))
        return r
    def ana(s): return [ad_[h] if h in ('W', 'Z') else (W, Z) for h in HARF[s] if h != 'X']
    D = []
    for j, mj in enumerate(M):
        t, a = list(yt(sp['x'], Y['a'][j])), list(ana(Y['a'][j]))
        for (i, q) in Y['bag']:
            if q == j: s = Y['d'][f'{i}-{j}']; t += [x for x in yt(M[i], s) if x not in t]; a += ana(s)
        for x in a:
            if x not in t: t.append(x)
        D.append((mj, t))
    t, a = list(yt(sp['x'], Y['c'])), list(ana(Y['c']))
    for i, mi in enumerate(M): t += [x for x in yt(mi, Y['b'][i]) if x not in t]; a += ana(Y['b'][i])
    for x in a:
        if x not in t: t.append(x)
    D.append((sp['y'], t))
    kul = list(dict.fromkeys([sp['x'], sp['y']] + M + [v for v in (W, Z) if v] + cov))
    df = d[kul].dropna().reset_index(drop=True).astype(float)
    if sp.get('merkez'):
        for v in set(q for _, tt in D for x in tt if isinstance(x, tuple) for q in x): df[v] = df[v] - df[v].mean()
    n = len(df); guven = sp.get('guven', 0.95)
    def X_(tt, rows=None):
        cols = [np.ones(n)] + [np.prod([df[q].values for q in x], axis=0) if isinstance(x, tuple) else df[x].values for x in tt] + [df[c].values for c in cov]
        return np.column_stack(cols)
    fit = lambda X, y: sm.OLS(y, X).fit(cov_type='HC3', use_t=True) if sp.get('hc3') else sm.OLS(y, X).fit(use_t=True)
    out = {'n': n, 'denklemler': []}; fits = []
    for yy, tt in D:
        f = fit(X_(tt), df[yy].values); fits.append(f)
        out['denklemler'].append({'y': yy, 'terim': ['sabit'] + [ad(x) for x in tt] + cov, 'b': f.params.tolist(), 'se': f.bse.tolist(), 'p': f.pvalues.tolist()})
    probe = {}
    for h in ('W', 'Z', 'X'):
        v = ad_[h] if h != 'X' else sp['x']
        if h != 'X' and not v: continue
        vals = df[v].values; u = np.unique(vals)
        probe[h] = u.tolist() if len(u) <= 2 else ([vals.mean() - vals.std(ddof=1), vals.mean(), vals.mean() + vals.std(ddof=1)] if sp.get('prob') == 'ortsd' else np.percentile(vals, [16, 50, 84]).tolist())
    def kullanilan(yollar):
        s = set()
        for (_, _, sp_) in yollar:
            for h in HARF[sp_]: s |= ({'W', 'Z'} if h == 'WZ' else {h})
        return [h for h in ('W', 'Z', 'X') if h in s]
    def izgara(harf): return [dict(zip(harf, c)) for c in itertools.product(*[probe[h] for h in harf])]
    # doğrudan etki
    fY = fits[-1]; tY = D[-1][1]; ix = lambda x: 1 + tY.index(x)
    ch = kullanilan([(None, None, Y['c'])])
    if not ch: out['dogrudan'] = {'b': float(fY.params[ix(sp['x'])]), 'se': float(fY.bse[ix(sp['x'])])}
    else:
        out['kosullu'] = []
        for v in izgara(ch):
            cvec = np.zeros(len(fY.params)); cvec[ix(sp['x'])] = 1
            for h in HARF[Y['c']]:
                if h == 'W': cvec[ix((sp['x'], W))] = v['W']
                elif h == 'Z': cvec[ix((sp['x'], Z))] = v['Z']
                else: cvec[ix((sp['x'], W, Z))] = v['W'] * v['Z']
            r = fY.t_test(cvec); ci = r.conf_int(1 - guven)[0]
            out['kosullu'].append({'deg': v, 'etki': float(r.effect[0]), 'se': float(r.sd[0][0]), 'll': float(ci[0]), 'ul': float(ci[1])})
    # zincirler (DFS: başlangıç aracısı sırayla, bağlar tanım sırasıyla)
    zin = []
    def git(z):
        zin.append(list(z))
        for (i, j) in Y['bag']:
            if i == z[-1]: git(z + [j])
    for i in range(len(M)): git([i])
    def yollar(z): return [(z[0], sp['x'], Y['a'][z[0]])] + [(j, M[z[k]], Y['d'][f'{z[k]}-{j}']) for k, j in enumerate(z[1:])] + [(len(M), M[z[-1]], Y['b'][z[-1]])]
    def hedef(bs):
        res = []; top = 0; kosulsuz = True
        def co(eq, x):
            tt = D[eq][1]; return bs[eq][1 + tt.index(x)] if x in tt else 0.0
        def theta(eq, P, s, v):
            th = co(eq, P)
            for h in HARF[s]:
                if h == 'W': th += co(eq, (P, W)) * v['W']
                elif h == 'Z': th += co(eq, (P, Z)) * v['Z']
                elif h == 'X': th += co(eq, (P, sp['x'])) * v['X']
                else: th += co(eq, (P, W, Z)) * v['W'] * v['Z']
            return th
        for z in zin:
            yl = yollar(z); harf = kullanilan(yl)
            if harf: kosulsuz = False
            for v in izgara(harf):
                val = np.prod([theta(e, P, s, v) for (e, P, s) in yl]); res.append(val)
                if not harf: top += val
            for h in harf:
                ilg = [q for q in yl if h in HARF[q[2]] or ('WZ' in HARF[q[2]] and h in ('W', 'Z'))]
                if len(ilg) != 1: continue
                q = ilg[0]
                if q[2] == 'W*Z' or any(r != q and r[2] != '' for r in yl): continue
                res.append(co(q[0], (q[1], sp['x'] if h == 'X' else ad_[h])) * np.prod([theta(e, P, s, {}) for (e, P, s) in yl if (e, P, s) != q]))
            uc = [q for q in yl if q[2] == 'W*Z']
            if len(uc) == 1 and all(r == uc[0] or r[2] == '' for r in yl):
                q = uc[0]; dg = np.prod([theta(e, P, s, {}) for (e, P, s) in yl if (e, P, s) != q]); bwz = co(q[0], (q[1], W, Z))
                res.append(bwz * dg)
                res += [(co(q[0], (q[1], W)) + bwz * zv) * dg for zv in probe['Z']]
                res += [(co(q[0], (q[1], Z)) + bwz * wv) * dg for wv in probe['W']]
        if kosulsuz and len(zin) > 1: res.append(top)
        return res
    if M:
        Xs = [(X_(tt), df[yy].values) for yy, tt in D]
        orj = hedef([f.params for f in fits])
        B = sp['B']; rnd = mulberry32(sp.get('tohum', 1) or 1); cek = []
        while len(cek) < B:
            idx = np.array([int(np.floor(rnd() * n)) for _ in range(n)]); bs = []
            for X, y in Xs:
                Xi = X[idx]
                if np.linalg.matrix_rank(Xi) < Xi.shape[1]: bs = None; break
                bs.append(np.linalg.solve(Xi.T @ Xi, Xi.T @ y[idx]))
            if bs is None: continue
            cek.append(hedef(bs))
        cek = np.array(cek); j = max(1, int(np.floor(B * (1 - guven) / 2 + 1e-9))); s = np.sort(cek, axis=0)
        out['hedef'] = [{'v': float(orj[i]), 'bootSE': float(cek[:, i].std(ddof=1)), 'll': float(s[j - 1, i]), 'ul': float(s[min(B - 1, B - j), i])} for i in range(len(orj))]
    return out
SP = {
 'N': {'model': 11, 'x': 'X', 'y': 'Y', 'm': ['M1'], 'w': 'W', 'z': 'C', 'B': 600, 'tohum': 12, 'merkez': True},
 'O': {'model': 21, 'x': 'X', 'y': 'Y', 'm': ['M1', 'M2'], 'w': 'W', 'z': 'D', 'B': 600, 'tohum': 13},
 'P': {'model': 74, 'x': 'X', 'y': 'Y', 'm': ['M1'], 'cov': ['C'], 'B': 600, 'tohum': 14},
 'Q': {'model': 0, 'x': 'X', 'y': 'Y', 'm': ['M1', 'M2'], 'w': 'W', 'z': 'C', 'yapi': {'a': ['', 'Z'], 'b': ['W+Z', ''], 'c': 'W*Z', 'bag': [[0, 1]], 'd': {'0-1': 'W'}}, 'B': 500, 'tohum': 15, 'hc3': True, 'guven': 0.9},
 'R': {'model': 18, 'x': 'X', 'y': 'Y', 'm': ['M2'], 'w': 'W', 'z': 'D', 'B': 500, 'tohum': 16, 'prob': 'ortsd', 'merkez': True},
 'S': {'model': 10, 'x': 'X', 'y': 'Y', 'm': ['M1', 'M2'], 'w': 'D', 'z': 'C', 'B': 400, 'tohum': 17},
}
R = {k: {'tanim': v, 'ref': calis(v)} for k, v in SP.items()}
R['_not'] = 'Bağımsız referans (statsmodels OLS/HC3 use_t, t_test; numpy percentile tip 7; bootstrap dizinleri mulberry32, Hayes yüzdelik GA). Veri sem-process.csv (benzetim).'
json.dump(R, open(os.path.join(here, 'sem-process-ozel.json'), 'w'), ensure_ascii=False)
print({k: (v['ref']['n'], len(v['ref'].get('hedef', []))) for k, v in R.items() if k != '_not'})
