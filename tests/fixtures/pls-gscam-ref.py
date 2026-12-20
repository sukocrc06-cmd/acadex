# GSCA_M bağımsız referansı: cSEM calculateWeightsGSCAm (Hwang, Takane ve Jung, 2017 eki) adımlarının numpy çevirisi.
# Veri: pls-gscam.csv (benzetim: üç ortak faktör, dörder gösterge, yükler .8/.7/.6/.75, yollar A→B .5, B→C .4; tohumlu).
# Rank kaybı (ilk adımda Γ ⊂ uzay(Z)) için U tamamlaması Γ'ya ve öteki sütunlara dik rastgele vektörlerle; yakınsayan çözüm tamamlamadan bağımsız.
import os, json, numpy as np, pandas as pd
here = os.path.dirname(os.path.abspath(__file__)); d = pd.read_csv(os.path.join(here, 'pls-gscam.csv')); X = ((d - d.mean()) / d.std()).values; N, J = X.shape; P = 3
Wp = np.zeros((J, P))
for k in range(J): Wp[k, k // 4] = 1
rng = np.random.default_rng(1)
C = Wp.T.copy(); Bs = np.zeros((P, P)); Bs[0, 1] = 1; Bs[1, 2] = 1; B = Bs.copy(); W = Wp.copy(); Z = X / np.sqrt(N - 1); Ip = np.eye(P); G = Z @ W; D = np.eye(J)
def uniq(G, D):
    Q, _ = np.linalg.qr(G); M3 = Z @ D - Q @ (Q.T @ Z @ D); u, s, vt = np.linalg.svd(M3, full_matrices=False); bad = s < 1e-8 * s.max()
    for k in np.where(bad)[0]:
        r = rng.standard_normal(N); B_ = np.hstack([Q, u[:, ~bad], u[:, :k]]); r -= B_ @ np.linalg.lstsq(B_, r, rcond=None)[0]; u[:, k] = r / np.linalg.norm(r)
    U = u @ vt; return U, np.diag(np.diag(U.T @ Z))
U, D = uniq(G, D); A = np.hstack([C, B]); est = A[A != 0]; est0 = est + 1; it = 0
while np.abs(est0 - est).sum() > 1e-12 and it < 2000:
    it += 1; est0 = est; Xm = Z - U @ D; WW = C.T @ np.linalg.inv(C @ C.T + (Ip - B) @ (Ip - B).T)
    for p in range(P):
        idx = np.where(Wp[:, p] != 0)[0]; w = WW[idx, p]; w = w / np.linalg.norm(Xm[:, idx] @ w); W[idx, p] = w; G[:, p] = Xm[:, idx] @ w
    V = G.T @ G
    for y in range(P):
        x = np.where(Bs[:, y] != 0)[0]
        if len(x): B[x, y] = np.linalg.solve(V[np.ix_(x, x)], V[x, y])
    cov = G.T @ Xm
    for k in range(J):
        x = np.where(Wp[k, :] != 0)[0]; C[x, k] = np.linalg.solve(V[np.ix_(x, x)], cov[x, k])
    U, D = uniq(G, D); A = np.hstack([C, B]); est = A[A != 0]
R = Z.T @ Z; Ws = [W[Wp[:, p] != 0, p] / np.sqrt(W[Wp[:, p] != 0, p] @ R[np.ix_(Wp[:, p] != 0, Wp[:, p] != 0)] @ W[Wp[:, p] != 0, p]) for p in range(P)]
json.dump({'kaynak': 'numpy çevirisi (cSEM calculateWeightsGSCAm adımları), yakınsama 1e-12', 'iter': it, 'yuk': C[C != 0].tolist(), 'yol': B[Bs != 0].tolist(), 'agirlik': np.concatenate(Ws).tolist(), 'essizlik': np.diag(D).tolist()}, open(os.path.join(here, 'pls-gscam.json'), 'w'), indent=1)
print(it, np.round(C[C != 0], 4), np.round(B[Bs != 0], 4))
