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
    # --- F ailesi (Faz 2) ---
    def fpow(lam, d1, d2): c = S.f.isf(a, d1, d2); return S.ncf.sf(c, d1, d2, lam)
    if id == 'f_anova1': return fpow(p['f']**2*N, p['k']-1, N-p['k'])
    if id == 'f_anova_ozel': return fpow(p['f']**2*N, p['df1'], N-p['k'])
    if id == 'f_ancova': return fpow(p['f']**2*N, p['df1'], N-p['k']-p['cov'])
    if id in ('f_rm_ara', 'f_rm_ic', 'f_rm_etk'):
        f2, kk, m, rho, mod = p['f']**2, p['k'], p['m'], p['rho'], p['mod']; e = p.get('eps', 1)
        if id == 'f_rm_ara': d1, d2 = kk-1, N-kk; lam = f2*N*m/(1+(m-1)*rho) if mod == 'gpower' else f2*N
        else:
            d1 = (1 if id == 'f_rm_ic' else kk-1)*(m-1)*e; d2 = (N-kk)*(m-1)*e
            lam = f2*N*m*e/(1-rho) if mod == 'gpower' else (f2*N*d1 if mod == 'spss' else f2*N*e)
        return fpow(lam, d1, d2)
    if id == 'f_hot1': return fpow(p['D']**2*N, p['p'], N-p['p'])
    if id == 'f_hot2': return fpow(p['D']**2*n1*n2/(n1+n2), p['p'], n1+n2-p['p']-1)
    def pil(f2V, pp, q, ve): s_ = min(pp, q); return fpow(N*s_*f2V, pp*q, s_*(ve-pp+s_))
    if id == 'f_manova': return pil(p['f2V'], p['p'], p['k']-1, N-p['k'])
    if id == 'f_manova_ozel': return pil(p['f2V'], p['p'], p['q'], N-p['k'])
    if id == 'f_rmm_ara': return pil(p['f2V'], 1, p['k']-1, N-p['k'])
    if id == 'f_rmm_ic': return pil(p['f2V'], p['m']-1, 1, N-p['k'])
    if id == 'f_rmm_etk': return pil(p['f2V'], p['m']-1, p['k']-1, N-p['k'])
    if id == 'f_r2': return fpow(p['f2']*N, p['p'], N-p['p']-1)
    if id == 'f_r2artis': return fpow(p['f2']*N, p['q'], N-p['p']-1)
    if id == 'f_genel': return fpow(p['ncp'], p['df1'], p['df2'])
    if id == 'f_var2':
        d1, d2, r = n2-1, n1-1, p['oranv']
        if k == 2: return S.f.cdf(S.f.ppf(a/2, d1, d2)/r, d1, d2) + S.f.sf(S.f.isf(a/2, d1, d2)/r, d1, d2)
        return S.f.sf(S.f.isf(a, d1, d2)/r, d1, d2) if r > 1 else S.f.cdf(S.f.ppf(a, d1, d2)/r, d1, d2)
# --- Faz 3: kesin testler ve genelleştirilmiş regresyon (bağımsız: scipy.stats binom/fisher_exact/barnard_exact, mpmath, quad) ---
import mpmath as mp
from scipy.integrate import quad
from scipy.stats import fisher_exact, barnard_exact, multivariate_normal as MVN
def r_cdf(x, rho, n):
    mp.mp.dps = 30
    f = lambda r: (n-2)*mp.gamma(n-1)*(1-rho**2)**((n-1)/2.)*(1-r*r)**((n-4)/2.)/(mp.sqrt(2*mp.pi)*mp.gamma(n-mp.mpf(1)/2)*(1-rho*r)**(n-mp.mpf(3)/2))*mp.hyp2f1(.5, .5, n-.5, (1+rho*r)/2)
    return float(mp.quad(f, [-1, x]))
def r_inv(p, rho, n): return brentq(lambda x: r_cdf(x, rho, n) - p, -0.999999, 0.999999, xtol=1e-12)
def binkrit(n, p0, a, yon):
    f = S.binom.pmf(np.arange(n+1), n, p0); lo, hi = -1, n+1; aa = a/2 if yon == 'iki' else a
    if yon != 'alt':
        s = 0
        for x in range(n, -1, -1):
            if s + f[x] > aa + 1e-15: break
            s += f[x]; hi = x
    if yon != 'ust':
        s = 0
        for x in range(n+1):
            if s + f[x] > aa + 1e-15: break
            s += f[x]; lo = x
    return lo, hi
def binpow(n, p0, p1, a, k):
    lo, hi = binkrit(n, p0, a, 'iki' if k == 2 else ('ust' if p1 > p0 else 'alt'))
    return S.binom.cdf(lo, n, p1) + (S.binom.sf(hi-1, n, p1) if hi <= n else 0)
def guc3(id, p):
    a, k = p.get('alfa'), p.get('kuyruk', 2); N = p.get('N'); n1, n2 = p.get('n1'), p.get('n2')
    if id == 'e_r':
        up = p['r'] > p['r0']
        if k == 2: lo, hi = r_inv(a/2, p['r0'], N), r_inv(1-a/2, p['r0'], N); return r_cdf(lo, p['r'], N) + 1 - r_cdf(hi, p['r'], N)
        if up: return 1 - r_cdf(r_inv(1-a, p['r0'], N), p['r'], N)
        return r_cdf(r_inv(a, p['r0'], N), p['r'], N)
    if id == 'e_regrast':
        m = p['p']; v = (N-1)/2; b = (N-m-1)/2
        def cdf(x, r2):
            if r2 == 0: return S.beta.cdf(x, m/2, b)
            ks = np.arange(0, 4000); w = S.nbinom.pmf(ks, v, 1-r2); return float(np.sum(w*S.beta.cdf(x, m/2+ks, b)))
        def inv(q, r2): return brentq(lambda x: cdf(x, r2) - q, 1e-12, 1-1e-12, xtol=1e-14)
        up = p['rho2'] > p['rho02']
        if up: return 1 - cdf(inv(1-a, p['rho02']), p['rho2'])
        return cdf(inv(a, p['rho02']), p['rho2'])
    if id == 'e_binom': return binpow(N, p['p0'], p['p0']+p['g'], a, k)
    if id == 'e_isaret': return binpow(N, .5, .5+p['g'], a, k)
    if id == 'e_genel': return binpow(N, p['p0'], p['p1'], a, k)
    if id == 'e_mcnemar':
        p1 = p['OR']/(1+p['OR']); return float(sum(S.binom.pmf(nd, N, p['piD'])*binpow(nd, .5, p1, a, k) for nd in range(N+1)))
    if id == 'e_fisher':
        g = 0
        for x1 in range(n1+1):
            for x2 in range(n2+1):
                alt = 'two-sided' if k == 2 else ('less' if p['p2'] > p['p1'] else 'greater')
                if fisher_exact([[x1, x2], [n1-x1, n2-x2]], alternative=alt)[1] <= a*(1+1e-12): g += S.binom.pmf(x1, n1, p['p1'])*S.binom.pmf(x2, n2, p['p2'])
        return g
    if id == 'e_kosulsuz':
        g = 0
        for x1 in range(n1+1):
            for x2 in range(n2+1):
                alt = 'two-sided' if k == 2 else ('less' if p['p2'] > p['p1'] else 'greater')
                if barnard_exact([[x1, x2], [n1-x1, n2-x2]], alternative=alt, n=64).pvalue <= a*(1+1e-9): g += S.binom.pmf(x1, n1, p['p1'])*S.binom.pmf(x2, n2, p['p2'])
        return g
    if id == 'z_oran2':
        pb = (n1*p['p1']+n2*p['p2'])/(n1+n2); s0 = math.sqrt(pb*(1-pb)*(1/n1+1/n2)); s1 = math.sqrt(p['p1']*(1-p['p1'])/n1+p['p2']*(1-p['p2'])/n2); return zpow((p['p2']-p['p1'])/s0, s1/s0, a, k)
    if id in ('z_lojistik', 'z_poisson'):
        if id == 'z_lojistik': b0 = math.log(p['p0']/(1-p['p0'])); b1 = math.log(p['p1']/(1-p['p1'])) - b0; vf = lambda e: math.exp(-abs(e))/(1+math.exp(-abs(e)))**2
        else: b0 = math.log(p['expb0']*p['t']); b1 = math.log(p['expb1']); vf = math.exp
        def V(bb1):
            if p['xdag'] == 'ikili': I = sum(w*vf(b0+bb1*x)*np.array([[1, x], [x, x*x]]) for x, w in [(0, 1-p['xpi']), (1, p['xpi'])])
            else: I = np.array([[quad(lambda x: S.norm.pdf(x, p['xort'], p['xss'])*vf(b0+bb1*x)*x**(i+j), p['xort']-14*p['xss'], p['xort']+14*p['xss'], epsabs=1e-14, epsrel=1e-13, limit=200)[0] for j in (0, 1)] for i in (0, 1)])
            return np.linalg.inv(I)[1, 1]
        V1 = V(b1); V0 = V(0) if id == 'z_poisson' and p['yontem'] == 'signorini' else V1; Ne = N*(1-p['R2'])
        return zpow(b1*math.sqrt(Ne/V0), math.sqrt(V1/V0), a, k)
    if id == 'z_tetra':
        def var(r):
            pa, pb = p['pa'], p['pb']; h, kk = S.norm.ppf(pa), S.norm.ppf(pb); p11 = MVN(mean=[0, 0], cov=[[1, r], [r, 1]]).cdf([h, kk])
            f2 = math.exp(-(h*h-2*r*h*kk+kk*kk)/(2*(1-r*r)))/(2*math.pi*math.sqrt(1-r*r)); s = math.sqrt(1-r*r)
            g = np.array([1/f2, -(S.norm.cdf((kk-r*h)/s))/f2, -(S.norm.cdf((h-r*kk)/s))/f2]); P = np.array([p11, pa-p11, pb-p11, 1-pa-pb+p11]); C = np.diag(P)-np.outer(P, P)
            A = np.array([[1, 0, 0, 0], [1, 1, 0, 0], [1, 0, 1, 0]]); return g @ A @ C @ A.T @ g
        v0, v1 = var(p['r0']), var(p['r']); return zpow((p['r']-p['r0'])/math.sqrt(v0/N), math.sqrt(v1/v0), a, k)
    if id == 't_kesisim':
        se = p['s']*math.sqrt(1/n1+p['mx1']**2/(n1*p['sx1']**2)+1/n2+p['mx2']**2/(n2*p['sx2']**2)); return tpow(p['fark']/se, n1+n2-4, a, k)
def guc5(id, p):
    a = p.get('alfa'); N = p.get('N'); n1, n2 = p.get('n1'), p.get('n2')
    if id == 'sem_rmsea':
        n = N-1; l0 = n*p['df']*p['e0']**2; la = n*p['df']*p['ea']**2
        if p['ea'] > p['e0']:
            c = S.ncx2.isf(a, p['df'], l0) if l0 > 0 else S.chi2.isf(a, p['df']); return S.ncx2.sf(c, p['df'], la)
        c = S.ncx2.ppf(a, p['df'], l0); return S.ncx2.cdf(c, p['df'], la)
    if id == 'sem_fark':
        dfd = p['dfA']-p['dfB']; lam = (N-1)*(p['dfA']*p['eA']**2-p['dfB']*p['eB']**2); return S.ncx2.sf(S.chi2.isf(a, dfd), dfd, lam)
    if id == 'pls_kok': return zpow(abs(p['pmin'])*math.sqrt(N), 1, a, p.get('kuyruk', 1))
    if id in ('t_tost2', 't_tost1'):
        k = 1/n1+1/n2 if id == 't_tost2' else 1/N; df = n1+n2-2 if id == 't_tost2' else N-1; tc = S.t.isf(a, df); D_ = p['sinir']; d = p['d']
        # bağımsız: s ~ σ·√(χ²_df/df) üzerinden quad
        f = lambda s_: max(0.0, S.norm.cdf((D_-tc*s_*math.sqrt(k)-d)/math.sqrt(k))-S.norm.cdf((-D_+tc*s_*math.sqrt(k)-d)/math.sqrt(k)))*S.chi.pdf(s_*math.sqrt(df), df)*math.sqrt(df)
        return quad(f, 0, D_/(tc*math.sqrt(k)), limit=200, epsabs=1e-13, epsrel=1e-11)[0]
_guc12 = guc
def guc(id, p): return guc5(id, p) if id in ('sem_rmsea', 'sem_fark', 'pls_kok', 't_tost2', 't_tost1') else guc3(id, p) if id[:2] == 'e_' or id in ('z_oran2', 'z_lojistik', 'z_poisson', 'z_tetra', 't_kesisim') else _guc12(id, p)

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
for _ in range(4):
    a = float(rng.choice([.01, .05, .1])); k = int(rng.choice([1, 2])); N = int(rng.integers(40, 400)); n1, n2 = int(rng.integers(10, 200)), int(rng.integers(10, 200)); f = float(np.round(rng.uniform(.1, .5), 3))
    ekle('f_anova1', dict(alfa=a, N=N, f=f, k=int(rng.integers(2, 8)))); ekle('f_anova_ozel', dict(alfa=a, N=N, f=f, df1=3, k=8)); ekle('f_ancova', dict(alfa=a, N=N, f=f, df1=2, k=3, cov=2))
    for mod in ('gpower', 'spss', 'cohen'):
        ekle('f_rm_ara', dict(alfa=a, N=N, f=f, k=3, m=4, rho=.4, mod=mod)); ekle('f_rm_ic', dict(alfa=a, N=N, f=f, k=2, m=4, rho=.6, eps=.8, mod=mod)); ekle('f_rm_etk', dict(alfa=a, N=N, f=f, k=3, m=3, rho=.3, eps=.75, mod=mod))
    ekle('f_hot1', dict(alfa=a, N=N, D=f*2, p=3)); ekle('f_hot2', dict(alfa=a, n1=n1, n2=n2, D=f*2, p=4)); ekle('f_manova', dict(alfa=a, N=N, f2V=f*f, k=4, p=3)); ekle('f_manova_ozel', dict(alfa=a, N=N, f2V=f*f, k=6, p=3, q=2))
    ekle('f_rmm_ara', dict(alfa=a, N=N, f2V=f*f, k=3, m=4)); ekle('f_rmm_ic', dict(alfa=a, N=N, f2V=f*f, k=2, m=5)); ekle('f_rmm_etk', dict(alfa=a, N=N, f2V=f*f, k=3, m=4))
    ekle('f_r2', dict(alfa=a, N=N, f2=f*f, p=5)); ekle('f_r2artis', dict(alfa=a, N=N, f2=f*f, q=2, p=6)); ekle('f_genel', dict(alfa=a, ncp=f*40, df1=3.5, df2=55.5))
    ekle('f_var2', dict(alfa=a, kuyruk=k, n1=n1, n2=n2, oranv=float(rng.choice([.6, 1.5, 2.2]))))
rng3 = np.random.default_rng(20261221)
for _ in range(3):
    a = float(rng3.choice([.01, .05, .1])); k = int(rng3.choice([1, 2]))
    ekle('e_r', dict(alfa=a, kuyruk=k, N=int(rng3.integers(8, 120)), r=float(rng3.choice([.1, .45, -.3])), r0=float(rng3.choice([0, .2]))))
    ekle('e_regrast', dict(alfa=a, kuyruk=1, N=int(rng3.integers(30, 150)), rho2=float(rng3.choice([.05, .15, .3])), rho02=float(rng3.choice([0, .1])), p=int(rng3.integers(2, 6))))
    ekle('e_binom', dict(alfa=a, kuyruk=k, N=int(rng3.integers(10, 200)), p0=.4, g=float(rng3.choice([.1, -.15, .2])))); ekle('e_isaret', dict(alfa=a, kuyruk=k, N=int(rng3.integers(10, 200)), g=float(rng3.choice([.1, -.12]))))
    ekle('e_genel', dict(alfa=a, kuyruk=k, N=int(rng3.integers(10, 200)), p0=.3, p1=float(rng3.choice([.4, .2]))))
    ekle('e_mcnemar', dict(alfa=a, kuyruk=k, kural='esit', N=int(rng3.integers(20, 150)), OR=float(rng3.choice([.3, 2.5])), piD=float(rng3.choice([.2, .45]))))
    ekle('e_fisher', dict(alfa=a, kuyruk=k, n1=int(rng3.integers(5, 22)), n2=int(rng3.integers(5, 22)), p1=.2, p2=float(rng3.choice([.6, .7]))))
    ekle('e_kosulsuz', dict(alfa=a, kuyruk=k, n1=int(rng3.integers(5, 12)), n2=int(rng3.integers(5, 12)), p1=.2, p2=float(rng3.choice([.6, .8]))))
    ekle('z_oran2', dict(alfa=a, kuyruk=k, n1=int(rng3.integers(20, 200)), n2=int(rng3.integers(20, 200)), p1=.3, p2=float(rng3.choice([.45, .2]))))
    for xd in ('ikili', 'normal'):
        ekle('z_lojistik', dict(alfa=a, kuyruk=k, N=int(rng3.integers(100, 900)), p0=.2, p1=float(rng3.choice([.3, .12])), R2=float(rng3.choice([0, .3])), xdag=xd, xpi=.4, xort=.5, xss=1.3))
        for y in ('signorini', 'wald'): ekle('z_poisson', dict(alfa=a, kuyruk=k, N=int(rng3.integers(100, 900)), expb0=.7, expb1=float(rng3.choice([1.25, .8])), t=1.5, R2=float(rng3.choice([0, .2])), xdag=xd, xpi=.3, xort=0, xss=1, yontem=y))
    ekle('z_tetra', dict(alfa=a, kuyruk=k, N=int(rng3.integers(50, 600)), r=float(rng3.choice([.3, -.2])), r0=0., pa=.6, pb=.45))
    ekle('t_kesisim', dict(alfa=a, kuyruk=k, n1=int(rng3.integers(20, 200)), n2=int(rng3.integers(20, 200)), fark=.4, s=1.1, mx1=1, mx2=2.5, sx1=1, sx2=1.4))
rng5 = np.random.default_rng(20261222)
for _ in range(4):
    a = float(rng5.choice([.01, .05, .1]))
    ekle('sem_rmsea', dict(alfa=a, N=int(rng5.integers(80, 800)), df=int(rng5.integers(5, 150)), e0=.05, ea=float(rng5.choice([.08, .1, .02, .01]))))
    ekle('sem_rmsea', dict(alfa=a, N=int(rng5.integers(80, 800)), df=int(rng5.integers(5, 150)), e0=0., ea=float(rng5.choice([.03, .05]))))
    ekle('sem_fark', dict(alfa=a, N=int(rng5.integers(100, 900)), dfA=30, dfB=27, eA=.06, eB=float(rng5.choice([.03, .05]))))
    ekle('pls_kok', dict(alfa=a, N=int(rng5.integers(30, 400)), pmin=float(rng5.choice([.1, .2, .3])), kuyruk=int(rng5.choice([1, 2]))))
    ekle('t_tost2', dict(alfa=a, n1=int(rng5.integers(20, 150)), n2=int(rng5.integers(20, 150)), sinir=float(rng5.choice([.3, .5, .8])), d=float(rng5.choice([0, .1]))))
    ekle('t_tost1', dict(alfa=a, N=int(rng5.integers(20, 200)), sinir=float(rng5.choice([.3, .5])), d=float(rng5.choice([0, .05]))))
# Monte Carlo aracılık: bağımsız numpy benzetimi (farklı üreteç; karşılaştırma Monte Carlo hatası içinde)
def mc_med(a_, b_, c_, N, R, yontem, alfa, seed):
    g = np.random.default_rng(seed); anl = 0
    for _ in range(R):
        X = g.standard_normal(N); M = a_*X + math.sqrt(1-a_*a_)*g.standard_normal(N); Y = c_*X + b_*M + math.sqrt(1-(c_*c_+b_*b_+2*a_*b_*c_))*g.standard_normal(N)
        A1 = np.c_[np.ones(N), X]; ba, ra = np.linalg.lstsq(A1, M, rcond=None)[:2]; sea = math.sqrt(ra[0]/(N-2)*np.linalg.inv(A1.T@A1)[1, 1])
        A2 = np.c_[np.ones(N), X, M]; bb, rb = np.linalg.lstsq(A2, Y, rcond=None)[:2]; seb = math.sqrt(rb[0]/(N-3)*np.linalg.inv(A2.T@A2)[2, 2])
        if yontem == 'ortak': ok = abs(ba[1]/sea) > S.t.isf(alfa/2, N-2) and abs(bb[2]/seb) > S.t.isf(alfa/2, N-3)
        else: ok = abs(ba[1]*bb[2]/math.sqrt(ba[1]**2*seb**2+bb[2]**2*sea**2)) > S.norm.isf(alfa/2)
        anl += ok
    return anl/R
MC = [{'p': dict(a=a_, b=a_, c=c_, yontem=y, N=N, alfa=.05), 'guc': mc_med(a_, a_, c_, N, 4000, y, .05, 7)} for a_, c_, N, y in [(.39, 0, 75, 'ortak'), (.14, 0, 530, 'ortak'), (.26, .2, 150, 'sobel'), (.59, 0, 36, 'ortak')]]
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
  {'id': 'z_rbag', 'tur': 'apriori', 'p': dict(rac=.27, rab=.17, rbc=.8, alfa=.05, hedef=.95, kuyruk=1), 'N': 408, 'kaynak': 'Faul ve ark. (2009)'},
  {'id': 'f_anova1', 'tur': 'apriori', 'p': dict(f=.25, k=10, alfa=.05, hedef=.95), 'N': 390, 'ncp': 24.375, 'kritik': 1.904538, 'df': 9, 'guc': .952363, 'kaynak': 'G*Power kılavuzu bölüm 10 (eşit gruplar: N, k\'nın katı)'},
  {'id': 'f_anova1', 'tur': 'uzlasma', 'p': dict(f=.25, k=10, N=200, q=1), 'alfa': .159194, 'kritik': 1.476210, 'guc': .840806, 'kaynak': 'G*Power kılavuzu bölüm 10, uzlaşma'},
  {'id': 'f_anova_ozel', 'tur': 'posthoc', 'p': dict(f=.7066856, df1=2, k=36, N=108, alfa=.05), 'ncp': 53.935690, 'kritik': 3.123907, 'kaynak': 'Kılavuz bölüm 11, A ana etkisi'},
  {'id': 'f_anova_ozel', 'tur': 'posthoc', 'p': dict(f=.2450722, df1=4, k=36, N=108, alfa=.05), 'ncp': 6.486521, 'kritik': 2.498919, 'guc': .475635, 'kaynak': 'Kılavuz bölüm 11, A × B'},
  {'id': 'f_anova_ozel', 'tur': 'posthoc', 'p': dict(f=.3288016, df1=12, k=36, N=108, alfa=.05), 'ncp': 11.675933, 'kritik': 1.889242, 'guc': .513442, 'kaynak': 'Kılavuz bölüm 11, A × B × C'},
  {'id': 'f_anova_ozel', 'tur': 'apriori', 'p': dict(f=.1, df1=8, k=30, alfa=.05, hedef=.95), 'N': 2283, 'kritik': 1.942507, 'guc': .950078, 'kaynak': 'Kılavuz bölüm 11, A × C (N grup sayısının katı değil)'},
  {'id': 'f_anova_ozel', 'tur': 'posthoc', 'p': dict(f=.475164, df1=1, k=4, N=20, alfa=.05), 'ncp': 4.515617, 'kritik': 4.493998, 'guc': .514736, 'kaynak': 'Kılavuz bölüm 11, doğrusal eğilim karşıtlığı'},
  {'id': 'f_r2', 'tur': 'posthoc', 'p': dict(f2=.1111111, p=5, N=95, alfa=.05), 'ncp': 10.555555, 'kritik': 2.316858, 'guc': .673586, 'kaynak': 'Kılavuz bölüm 13'},
  {'id': 'f_r2', 'tur': 'posthoc', 'p': dict(f2=1/3, p=1, N=12, alfa=.05), 'guc': .439627, 'kaynak': 'Kılavuz bölüm 13, nokta çift serili denkliği'},
  {'id': 'f_r2', 'tur': 'apriori', 'p': dict(f2=1, p=3, alfa=.05, hedef=.95), 'N': 22, 'kaynak': 'Faul ve ark. (2009)'},
  {'id': 'f_r2artis', 'tur': 'posthoc', 'p': dict(f2=.0714286, q=4, p=9, N=90, alfa=.01), 'ncp': 6.428574, 'kritik': 3.563110, 'df': 4, 'guc': .241297, 'kaynak': 'Kılavuz bölüm 14'},
  {'id': 'f_r2artis', 'tur': 'apriori', 'p': dict(f2=.0714286, q=4, p=9, alfa=.01, hedef=.8), 'N': 242, 'kaynak': 'Kılavuz bölüm 14, a priori'},
  {'id': 'f_var2', 'tur': 'apriori', 'p': dict(oranv=1.5, oran=1, kuyruk=2, alfa=.05, hedef=.8), 'n1': 193, 'n2': 193, 'kritik': 1.328085, 'df': 192, 'guc': .800105, 'kaynak': 'Kılavuz bölüm 15'},
  {'id': 'f_var2', 'tur': 'apriori', 'p': dict(oranv=1.5, oran=2, kuyruk=2, alfa=.05, hedef=.8), 'n1': 148, 'n2': 295, 'kaynak': 'Kılavuz bölüm 15, tahsis oranı 2'},
  {'id': 'f_rm_ic', 'tur': 'posthoc', 'p': dict(f=.2572, k=3, m=3, rho=.3, eps=1, mod='gpower', N=90, alfa=.05), 'kritik': 3.048, 'df': 2, 'guc': .997, 'tol': 5e-4, 'kaynak': 'Faul ve ark. (2007), grup içi (3 basamak)'},
  {'id': 'f_rm_etk', 'tur': 'posthoc', 'p': dict(f=.1532, k=3, m=3, rho=.3, eps=1, mod='gpower', N=90, alfa=.05), 'guc': .653, 'tol': 5e-4, 'kaynak': 'Faul ve ark. (2007), etkileşim'},
  {'id': 'f_rm_ara', 'tur': 'posthoc', 'p': dict(f=.172, k=3, m=3, rho=.3, mod='gpower', N=90, alfa=.05), 'guc': .488, 'tol': 1e-3, 'kaynak': 'Faul ve ark. (2007), gruplar arası'},
  {'id': 'f_rm_ara', 'tur': 'posthoc', 'p': dict(f=.25, k=2, m=10, rho=.5, mod='gpower', N=20, alfa=.05), 'guc': .30, 'tol': 5e-3, 'kaynak': 'Faul ve ark. (2007), k = 2, m = 10'},
  {'id': 'f_rm_ic', 'tur': 'posthoc', 'p': dict(f=.25, k=2, m=10, rho=.5, eps=1, mod='gpower', N=20, alfa=.05), 'ncp': 25, 'df': 9, 'guc': .95, 'tol': 5e-3, 'kaynak': 'Faul ve ark. (2007), k = 2, m = 10'},
  {'id': 'f_rm_ic', 'tur': 'apriori', 'p': dict(f=(.05/.95)**.5, k=1, m=3, rho=.5, eps=1, mod='gpower', alfa=.05, hedef=.8), 'N': 33, 'kaynak': 'PAMLj karşılaştırması: kısmi η² = .05, G*Power varsayılanı'},
  {'id': 'f_rm_ic', 'tur': 'apriori', 'p': dict(f=(.05/.95)**.5, k=1, m=3, rho=.5, eps=1, mod='cohen', alfa=.05, hedef=.8), 'N': 185, 'kaynak': 'PAMLj karşılaştırması: "as in Cohen 1988"'},
  {'id': 'f_rm_ic', 'tur': 'apriori', 'p': dict(f=.2525, k=1, m=3, rho=.5, eps=1, mod='spss', alfa=.05, hedef=.8), 'N': 78, 'kaynak': 'PAMLj karşılaştırması: "as in SPSS" (f = .2525)'},
  {'id': 'f_rmm_ic', 'tur': 'posthoc', 'p': dict(f2V=.1791/(1-.1791), k=3, m=3, N=90, alfa=.05), 'guc': .980, 'tol': 5e-4, 'kaynak': 'Faul ve ark. (2007), Pillai V = .1791'},
  {'id': 'f_hot1', 'tur': 'posthoc', 'p': dict(D=.380, p=2, N=100, alfa=.05), 'guc': .9282, 'tol': 5e-4, 'kaynak': 'Faul ve ark. (2007), Hotelling T² (Δ 3 basamak)'},
  {'id': 't_bagimsiz', 'tur': 'apriori', 'p': dict(d=.5, alfa=.05, hedef=.95, kuyruk=1, oran=1), 'n1': 88, 'n2': 88, 'kaynak': 'Faul ve ark. (2007), tek yönlü'},
  {'id': 'e_r', 'tur': 'apriori', 'p': dict(r=.65, r0=.6, kuyruk=2, alfa=.05, hedef=.95), 'N': 1928, 'guc': .950028, 'kritik': .627920, 'kaynak': 'Kılavuz bölüm 3'},
  {'id': 'e_r', 'tur': 'posthoc', 'p': dict(r=.3, r0=.8, kuyruk=2, alfa=.05, N=8), 'guc': .482927, 'kaynak': 'Kılavuz bölüm 3, N = 8'},
  {'id': 'e_regrast', 'tur': 'posthoc', 'p': dict(rho2=.1, rho02=0, p=5, N=95, kuyruk=1, alfa=.05), 'guc': .662627, 'kritik': .115170, 'kaynak': 'Kılavuz bölüm 7'},
  {'id': 'e_regrast', 'tur': 'posthoc', 'p': dict(rho2=.4, rho02=.3, p=5, N=100, kuyruk=1, alfa=.05), 'guc': .346482, 'kritik': .456625, 'kaynak': 'Kılavuz bölüm 7, ρ₀² = .30'},
  {'id': 'e_regrast', 'tur': 'apriori', 'p': dict(rho2=.05, rho02=.2, p=5, kuyruk=1, alfa=.05, hedef=.9), 'N': 153, 'guc': .901051, 'kritik': .132309, 'kaynak': 'Kılavuz bölüm 7, alt kuyruk'},
  {'id': 'e_binom', 'tur': 'posthoc', 'p': dict(g=.15, p0=.65, N=20, kuyruk=1, alfa=.05), 'guc': .411449, 'gercekAlfa': .044376, 'kritik': 17, 'kaynak': 'Kılavuz bölüm 4'},
  {'id': 'e_mcnemar', 'tur': 'posthoc', 'p': dict(OR=.25, piD=.4, N=50, kuyruk=1, alfa=.05, kural='esit'), 'guc': .839343, 'gercekAlfa': .032578, 'tol': 2e-5, 'kaynak': 'Kılavuz bölüm 5, tek yönlü (G*Power toplamı kipten dışa kesiyor: 1,4e−5 fark)'},
  {'id': 'e_mcnemar', 'tur': 'posthoc', 'p': dict(OR=.25, piD=.4, N=50, kuyruk=2, alfa=.05, kural='kucuk'), 'guc': .798241, 'kaynak': 'Kılavuz bölüm 5, iki yönlü küçük kuyruk'},
  {'id': 'e_mcnemar', 'tur': 'posthoc', 'p': dict(OR=.25, piD=.4, N=75, kuyruk=2, alfa=.05, kural='kucuk'), 'guc': .930639, 'kaynak': 'Kılavuz bölüm 5'},
  {'id': 'e_mcnemar', 'tur': 'posthoc', 'p': dict(OR=.25, piD=.4, N=100, kuyruk=2, alfa=.05, kural='kucuk'), 'guc': .980441, 'kaynak': 'Kılavuz bölüm 5'},
  {'id': 'e_mcnemar', 'tur': 'posthoc', 'p': dict(OR=.25, piD=.4, N=125, kuyruk=2, alfa=.05, kural='kucuk'), 'guc': .994839, 'kaynak': 'Kılavuz bölüm 5'},
  {'id': 'e_mcnemar', 'tur': 'posthoc', 'p': dict(OR=.25, piD=.4, N=150, kuyruk=2, alfa=.05, kural='kucuk'), 'guc': .998658, 'kaynak': 'Kılavuz bölüm 5'},
  {'id': 'z_lojistik', 'tur': 'uzlasma', 'p': dict(p1=.7, p0=.3, R2=.4, xdag='ikili', xpi=.1, xort=0, xss=1, N=1386, kuyruk=2, q=1), 'kritik': 3.454879, 'tol': 2e-6, 'kaynak': 'Faul ve ark. (2009), lojistik (Demidenko, varyans düzeltmesiz)'},
  {'id': 'z_poisson', 'tur': 'apriori', 'p': dict(expb1=1.3, expb0=.85, t=1, R2=0, xdag='ikili', xpi=.5, xort=0, xss=1, yontem='signorini', kuyruk=1, alfa=.05, hedef=.95), 'N': 697, 'kaynak': 'Faul ve ark. (2009), Poisson (Signorini)'},
  {'id': 'z_poisson', 'tur': 'apriori', 'p': dict(expb1=1.3, expb0=.85, t=1, R2=0, xdag='ikili', xpi=.5, xort=0, xss=1, yontem='wald', kuyruk=1, alfa=.05, hedef=.95), 'N': 655, 'kaynak': 'Faul ve ark. (2009), Poisson (Demidenko)'},
  {'id': 'w_bag', 'tur': 'posthoc', 'p': dict(dz=.5, ana='normal', kuyruk=1, alfa=0.008080933, N=101), 'ncp': 4.9103945, 'kritik': 2.4487178, 'guc': .9924504, 'tol': 1e-6, 'kaynak': 'G*Power çıktısı (ResearchGate öğretici PDF): Wilcoxon eşleştirilmiş, A.R.E., sd = N·k − 1 = 95.4478955'},
  {'id': 'w_bag', 'tur': 'apriori', 'p': dict(dz=.5, ana='normal', kuyruk=1, alfa=0.008080933, hedef=0.9919191), 'N': 101, 'kaynak': 'Aynı G*Power çıktısı, a priori'},
  {'id': 'f_rm_ic', 'tur': 'apriori', 'p': dict(f=.25, k=1, m=3, rho=.5, eps=1, mod='gpower', alfa=.05, hedef=.8), 'N': 28, 'ncp': 10.5, 'kritik': 3.168246, 'df': 2, 'guc': .8124546, 'kaynak': 'G*Power çıktısı (PMC4032680 Tablo 2): tekrarlı ölçümler, grup içi'},
  {'id': 'sem_rmsea', 'tur': 'apriori', 'p': dict(ea=.01, e0=.05, df=2, alfa=.05, hedef=.8), 'N': 2382, 'kaynak': 'MacCallum, Browne ve Sugawara (1996) Tablo 4, yakın olmayan uyum, sd 2'},
  {'id': 'sem_rmsea', 'tur': 'apriori', 'p': dict(ea=.01, e0=.05, df=10, alfa=.05, hedef=.8), 'N': 750, 'kaynak': 'MacCallum ve ark. (1996), sd 10'},
  {'id': 'sem_rmsea', 'tur': 'apriori', 'p': dict(ea=.01, e0=.05, df=20, alfa=.05, hedef=.8), 'N': 474, 'kaynak': 'MacCallum ve ark. (1996), sd 20'},
  {'id': 'sem_rmsea', 'tur': 'apriori', 'p': dict(ea=.01, e0=.05, df=40, alfa=.05, hedef=.8), 'N': 307, 'kaynak': 'MacCallum ve ark. (1996), sd 40'},
  {'id': 'sem_rmsea', 'tur': 'apriori', 'p': dict(ea=.01, e0=.05, df=100, alfa=.05, hedef=.8), 'N': 178, 'kaynak': 'MacCallum ve ark. (1996), sd 100'},
  {'id': 'sem_rmsea', 'tur': 'apriori', 'p': dict(ea=.08, e0=.05, df=10, alfa=.05, hedef=.8), 'N': 782, 'kaynak': 'MacCallum ve ark. (1996), yakın uyum, sd 10'},
  {'id': 'sem_rmsea', 'tur': 'apriori', 'p': dict(ea=.08, e0=.05, df=100, alfa=.05, hedef=.8), 'N': 132, 'kaynak': 'MacCallum ve ark. (1996), yakın uyum, sd 100'},
  {'id': 'sem_rmsea', 'tur': 'apriori', 'p': dict(ea=.08, e0=.05, df=2, alfa=.05, hedef=.8), 'N': 3488, 'Ntol': 8, 'kaynak': 'MacCallum ve ark. (1996), yakın uyum, sd 2 (tablo yaklaşık değerle hesaplanmış: 3494)'},
  {'id': 'pls_kok', 'tur': 'apriori', 'p': dict(pmin=.197, kuyruk=1, alfa=.05, hedef=.8), 'N': 160, 'kaynak': 'Kock ve Hadaya (2018), p_min = .197'},
  {'id': 'z_tetra', 'tur': 'apriori', 'p': dict(r=.334, r0=0, pa=.602, pb=.582, kuyruk=1, alfa=.05, hedef=.95), 'N': 229, 'Ntol': 1, 'kaynak': 'Faul ve ark. (2009), tetrakorik (Brown-Benedetti varyansı; bizim delta yöntemi N* = 229,04 → 230)'}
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
    while not (guc(id, dict(p, N=N)) >= p['hedef']): N += 1   # nan (sd ≤ 0) = yetersiz
    return {'N': N}
COZ = []
for id, p, iki in [('t_bagimsiz', dict(d=.35, alfa=.05, hedef=.9, kuyruk=2, oran=1.5), 1), ('t_bag', dict(dz=.3, alfa=.01, hedef=.8, kuyruk=1), 0), ('w_mwu', dict(d=.6, ana='laplace', alfa=.05, hedef=.8, kuyruk=2, oran=2), 1), ('k_uyum', dict(w=.2, sd=3, alfa=.05, hedef=.8), 0), ('z_r2', dict(q=.25, alfa=.05, hedef=.9, kuyruk=2, oran=1), 1), ('k_var', dict(oranv=.6, alfa=.05, hedef=.9, kuyruk=1), 0), ('f_rm_etk', dict(f=.2, k=3, m=4, rho=.5, eps=.8, mod='gpower', alfa=.05, hedef=.9), 0), ('f_manova', dict(f2V=.05, k=3, p=4, alfa=.05, hedef=.8), 0), ('f_hot2', dict(D=.6, p=3, alfa=.05, hedef=.9, oran=1.5), 1)]:
    COZ.append({'id': id, 'tur': 'apriori', 'p': p, **apriori(id, p, iki)})
for id, p, ek, ar in [('t_bagimsiz', dict(alfa=.05, hedef=.8, kuyruk=2, n1=40, n2=60), 'd', (1e-6, 5)), ('t_nb', dict(alfa=.05, hedef=.9, kuyruk=1, N=80), 'r', (1e-6, .9999)), ('k_uyum', dict(alfa=.05, hedef=.95, N=150, sd=4), 'w', (1e-6, 5)), ('z_rbag', dict(alfa=.05, hedef=.8, kuyruk=2, N=300, rab=.2, rbc=.4), 'rac', (.2+1e-9, .95)), ('f_rm_ic', dict(alfa=.05, hedef=.8, N=40, k=1, m=4, rho=.5, eps=1, mod='spss'), 'f', (1e-6, 3)), ('f_r2artis', dict(alfa=.05, hedef=.8, N=120, q=2, p=5), 'f2', (1e-8, 5))]:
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
# --- Faz 4: etki büyüklüğü hesaplayıcıları (bağımsız formüller) ve hesap makinesi ---
BEL = []
def bel(an, y, g, v): BEL.append({'an': an, 'y': y, 'g': g, 'deger': float(v)})
bel('d', 'ort', dict(m1=10, m2=12.5, s1=4, s2=5, n1=0, n2=0), 2.5/math.sqrt((16+25)/2))
bel('d', 'ort', dict(m1=10, m2=12.5, s1=4, s2=5, n1=20, n2=35), 2.5/math.sqrt((19*16+34*25)/53))
bel('d', 't', dict(t=2.4, n1=25, n2=30), 2.4*math.sqrt(1/25+1/30)); bel('d', 'r', dict(r=.3), 2*.3/math.sqrt(1-.09)); bel('d', 'or', dict(**{'or': 2.5}), math.log(2.5)*math.sqrt(3)/math.pi); bel('d', 'eta', dict(eta2=.06), 2*math.sqrt(.06/.94))
bel('d1', 'ort', dict(m=103, m0=100, s=15), .2); bel('d1', 't', dict(t=2.2, N=40), 2.2/math.sqrt(40))
bel('dz', 'ort', dict(m1=10, m2=11.2, s1=2, s2=2.5, r=.6), 1.2/math.sqrt(4+6.25-2*.6*2*2.5)); bel('dz', 'fark', dict(md=1.1, sd=2.3), 1.1/2.3); bel('dz', 't', dict(t=3, N=36), .5); bel('dz', 'dav', dict(d=.5, r=.7), .5/math.sqrt(2*.3))
bel('r', 'd', dict(d=.8, n1=40, n2=60), .8/math.sqrt(.64+100**2/(40*60))); bel('r', 'r2', dict(r2=.16), .4); bel('r', 't', dict(t=2.5, sd=40), 2.5/math.sqrt(6.25+40))
m_ = np.array([2, 3, 2, 5.]); n_ = np.array([5, 6, 6, 5.]); mu = (m_*n_).sum()/n_.sum()
bel('f', 'ort', dict(ort='2, 3, 2, 5', s=2, n='5, 6, 6, 5'), math.sqrt(((m_-mu)**2*n_).sum()/n_.sum())/2)
bel('f', 'ort', dict(ort='1.5, 2, 3, 4', s=2, n=''), math.sqrt(((np.array([1.5, 2, 3, 4])-2.625)**2).mean())/2)
bel('f', 'eta', dict(eta2=.06), math.sqrt(.06/.94)); bel('f', 'F', dict(F=4, df1=2, df2=60), math.sqrt((8/68)/(1-8/68)))
bel('f2', 'R2', dict(R2=.1), .1/.9); bel('f2', 'artis', dict(R2t=.3, R2i=.25), .0714286); bel('f2', 'kismi', dict(pr2=.0666667), .0666667/(1-.0666667)); bel('f2', 'F', dict(F=4, df1=3, df2=96), .125)
bel('w', 'oran', dict(p0='0.25, 0.25, 0.25, 0.25', p1='0.4, 0.2, 0.2, 0.2'), math.sqrt(((.15)**2+3*(.05)**2)/.25))
P_ = np.array([[.3, .2], [.1, .4]]); ri = P_.sum(1); cj = P_.sum(0); bel('w', 'tablo', dict(t='0.3, 0.2; 0.1, 0.4'), math.sqrt((((P_-np.outer(ri, cj))**2)/np.outer(ri, cj)).sum()))
bel('w', 'V', dict(V=.2, r=3, c=4), .2*math.sqrt(2)); bel('w', 'x2', dict(x2=10, N=200), math.sqrt(.05))
bel('q', 'r', dict(r1=.5, r2=.3), math.atanh(.5)-math.atanh(.3)); bel('f2V', 'V', dict(V=.1791, s=1), .1791/(1-.1791)); bel('f2V', 'eta', dict(eta2=.1), .1/.9)
Sg = np.array([[56.79, 11.98], [11.98, 29.28]]); dm = np.array([1.88, 1.88]); bel('D', 'mah', dict(m='1.88, 1.88', S='56.79, 11.98; 11.98, 29.28'), math.sqrt(dm @ np.linalg.solve(Sg, dm)))
bel('oranv', 'ss', dict(s1=1.2, s0=1), 1.44); bel('g', 'p', dict(p=.65, p0=.5), .15); bel('OR', 'p', dict(p12=.08, p21=.32), .25)
bel('p2', 'or', dict(p1=.3, **{'or': 2}), (2*.3/.7)/(1+2*.3/.7)); bel('p2', 'rr', dict(p1=.3, rr=1.5), .45); bel('p1', 'or', dict(p0=.1, **{'or': 1.5}), (1.5*.1/.9)/(1+1.5*.1/.9)); bel('expb1', 'oran', dict(l1=1.105, l0=.85), 1.3); bel('rho2', 'R2', dict(R2=.1), .1)
HES = [['normal', 'cdf', 1.96, {}, S.norm.cdf(1.96)], ['normal', 'ters', .975, {}, S.norm.ppf(.975)], ['t', 'ust', 2.1, {'sd': 20}, S.t.sf(2.1, 20)], ['t', 'ters', .95, {'sd': 12}, S.t.ppf(.95, 12)], ['nt', 'cdf', 2, {'sd': 15, 'δ': 1.5}, S.nct.cdf(2, 15, 1.5)],
  ['x2', 'ters', .95, {'sd': 4}, S.chi2.ppf(.95, 4)], ['nx2', 'ust', 9.49, {'sd': 4, 'λ': 6}, S.ncx2.sf(9.49, 4, 6)], ['F', 'ters', .95, {'sd1': 3, 'sd2': 40}, S.f.ppf(.95, 3, 40)], ['nF', 'ust', 2.84, {'sd1': 3, 'sd2': 40, 'λ': 10}, S.ncf.sf(2.84, 3, 40, 10)],
  ['binom', 'cdf', 7, {'n': 20, 'π': .4}, S.binom.cdf(7, 20, .4)], ['binom', 'pdf', 7, {'n': 20, 'π': .4}, S.binom.pmf(7, 20, .4)], ['r', 'cdf', .2, {'ρ': .3, 'N': 30}, r_cdf(.2, .3, 30)]]
HES = [[a, b, c, d, float(e)] for a, b, c, d, e in HES]
json.dump({'mc': MC, 'belirle': BEL, 'hesap': HES, 'dagilim': DAGILIM, '_not': 'Bağımsız referans: scipy %s (nct, ncx2, norm, chi2, brentq). "gpower" alanı G*Power 3.1 kılavuzu ve Faul ve ark. (2009) yayımlanmış örnekleri.' % __import__('scipy').__version__, 'vaka': VAKA, 'gpower': GP, 'coz': COZ}, open(os.path.join(K, 'power-ref.json'), 'w'), ensure_ascii=False, indent=0)
print(len(VAKA), len(GP), len(COZ)); print(COZ)
