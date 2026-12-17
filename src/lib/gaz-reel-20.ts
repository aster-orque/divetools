/** Gaz réels à 20 °C, partagé par « Trimix au stick » et « Trimix au double stick » (mêmes coefficients que les modèles). */
/* ── Gaz réels : viriel en densité molaire ρ (mol/L), à 20 °C ──
 * Z = 1 + Bm·ρ + Cm·ρ² + Dm·ρ³. Coefficients ajustés sur GERG-2008 (CoolProp) pour tous les mélanges
 * O2/He/N2 de 0 à 330 bar : écart max sur Z 0,25 %. Indices : 0 = O2, 1 = He, 2 = N2. */
export const RT20 = 0.0831446 * 293.15
export const PATM = 1.01325
export type X = number[]
// prettier-ignore
const VIR = {
  pairs: [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2]],
  trip: [[0, 0, 0], [0, 0, 1], [0, 0, 2], [0, 1, 1], [0, 1, 2], [0, 2, 2], [1, 1, 1], [1, 1, 2], [1, 2, 2], [2, 2, 2]],
  quad: [[0, 0, 0, 0], [0, 0, 0, 1], [0, 0, 0, 2], [0, 0, 1, 1], [0, 0, 1, 2], [0, 0, 2, 2], [0, 1, 1, 1], [0, 1, 1, 2], [0, 1, 2, 2], [0, 2, 2, 2], [1, 1, 1, 1], [1, 1, 1, 2], [1, 1, 2, 2], [1, 2, 2, 2], [2, 2, 2, 2]],
  sol: [
    -0.0161287, 0.0235874, -0.0106257, 0.0112211, 0.0217992, -0.00557242, 0.000792902, 0.000875396, 0.000843696, -0.000415449, 0.00108286,
    0.000858282, 0.000372308, 2.62309e-05, 0.000529256, 0.00115121, 2.90489e-05, 1.8635e-05, 3.45092e-05, -6.46745e-06, 1.56662e-05, 4.30948e-05,
    6.68877e-05, -3.42806e-06, 1.56652e-05, 5.20109e-05, -1.75401e-05, 8.97377e-06, 3.0258e-05, 2.80662e-05, 5.24668e-05,
  ],
}
const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1))
/** Coefficient multinomial × produit des fractions. */
function multi(t: number[], x: X) {
  const cnt: Record<number, number> = {}
  t.forEach((i) => { cnt[i] = (cnt[i] || 0) + 1 })
  let m = fact(t.length)
  Object.values(cnt).forEach((v) => { m /= fact(v) })
  return t.reduce((a, i) => a * x[i], m)
}
function virial(x: X): [number, number, number] {
  let k = 0, B = 0, C = 0, D = 0
  VIR.pairs.forEach((t) => { B += VIR.sol[k++] * multi(t, x) })
  VIR.trip.forEach((t) => { C += VIR.sol[k++] * multi(t, x) })
  VIR.quad.forEach((t) => { D += VIR.sol[k++] * multi(t, x) })
  return [B, C, D]
}
export function zOf(rho: number, x: X) { const [B, C, D] = virial(x); return 1 + B * rho + C * rho * rho + D * rho * rho * rho }
/** Pression absolue (bar). */
export const pOf = (rho: number, x: X) => rho * RT20 * zOf(rho, x)
/** Densité molaire à pAbs (Newton, départ gaz parfait). */
export function rhoOf(pAbs: number, x: X) {
  const [B, C, D] = virial(x)
  let r = pAbs / RT20
  for (let i = 0; i < 40; i++) {
    const f = r * RT20 * (1 + B * r + C * r * r + D * r * r * r) - pAbs
    const df = RT20 * (1 + 2 * B * r + 3 * C * r * r + 4 * D * r * r * r)
    const dr = f / df
    r -= dr
    if (Math.abs(dr) < 1e-12) break
  }
  return r
}
