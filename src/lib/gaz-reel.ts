/**
 * Compressibilité des mélanges O2 / He / N2 : développement du viriel en densité, ajusté sur GERG-2008
 * (CoolProp 8), −15…55 °C, 1…360 bar, toutes compositions (écart max 0,24 % sur Z).
 * Porté à l'identique des modèles « Trimix pressions partielles » et « Trimix par la masse », qui
 * partagent les mêmes coefficients.
 *   Z = 1 + Σ_k ρ^k · Σ_(i≤j≤…) x_i·x_j… · Σ_t c · (300/T)^t      (x = [He, O2, N2], ρ en mol/L)
 */
const ZSPEC = [[1, 2, 3], [2, 3, 3], [3, 4, 3], [4, 4, 2]] as const
// prettier-ignore
const ZCOEF = [
  0.0103951154, 0.00385045817, -0.00317028096, 0.0225047049, -0.00438305999, 0.00575107337, 0.0216458785, -0.00340001942, 0.00404262542, 0.0354283344,
  -0.038272816, -0.0121617253, 0.0392054407, -0.0381769745, -0.0107221104, 0.0439147979, -0.0392471822, -0.00952543525, -0.000443563134,
  0.000827012799, 0.000149421719, 0.00199216597, -0.00282319466, -7.99241548e-05, 0.000720713079, -0.000349708517, -0.000476763452, -0.000337003626,
  0.00201389121, -0.000560742565, -0.000265729421, 0.00249199151, -0.000909014924, 2.01370346e-05, 0.000699439428, -0.000425295388, 0.000773936525,
  -0.00115636881, 0.00123834744, 0.000833084987, -0.000936358543, 0.00106282544, 0.00100318458, -0.00100596593, 0.00101734049, 0.000942464816,
  2.52676858e-05, 0.000540874272, 2.56780898e-05, -9.41527831e-05, 1.10066888e-05, 4.70697067e-05, 0.00025285576, -9.36997565e-05, -3.28901715e-05,
  1.67610077e-05, 2.77428366e-05, -0.000133425385, -4.27201136e-05, 0.000113636713, -0.000103059728, -7.6972456e-06, 6.73651698e-05, 4.29270889e-07,
  0.000127939712, -3.99668779e-05, 6.7891817e-05, -5.64320603e-05, -6.88494089e-06, 5.22816503e-05, -7.89943183e-05, 2.21164646e-05, 3.21353842e-05,
  -9.5710676e-05, 5.58543423e-05, 2.93525073e-05, -3.68664391e-05, 3.91614414e-05, 6.27781713e-05, 1.72613176e-05, -5.87955901e-05, 6.56996378e-05,
  9.13120315e-06, -5.33193202e-05, 6.82503158e-05, 1.12887212e-05, -5.55808497e-05, 7.17730433e-05, 1.6418349e-05, -5.97273481e-05, 5.80909867e-05,
  -3.32783665e-05, -2.94552151e-05, 1.91898246e-06, 4.77992446e-07, -1.76626539e-05, 7.50618136e-06, 3.56883924e-06, -3.36082558e-06, 2.05705043e-05,
  -1.42790766e-05, 1.20020452e-05, -8.02403141e-06, -7.98179137e-06, 3.79922243e-06, -4.22074782e-06, 3.68408503e-06, -1.64649406e-06, 1.563607e-06,
  4.25258097e-06, -2.99683037e-06, 4.23755998e-06, -3.76273018e-06, -2.96672604e-06, 3.28242472e-06, -2.78070312e-06, 3.30488744e-06, -2.72997976e-06,
  3.59431829e-06, -3.81988167e-06, 4.58136747e-06, -5.93843448e-07, 3.22155401e-06,
]
/** Constante des gaz parfaits (J/mol/K). */
export const RG = 8.314462618
/** Composition molaire [He, O2, N2]. */
export type Comp = readonly number[]

function combos(n: number, k: number, start = 0, cur: number[] = [], out: number[][] = []) {
  if (cur.length === k) { out.push(cur.slice()); return out }
  for (let i = start; i < n; i++) { cur.push(i); combos(n, k, i, cur, out); cur.pop() }
  return out
}
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1))
function perms(c: number[]) {
  const cnt: Record<number, number> = {}
  c.forEach((i) => { cnt[i] = (cnt[i] || 0) + 1 })
  return Object.values(cnt).reduce((a, v) => a / fact(v), fact(c.length))
}
const TERMS: [number, number[], number, number][] = []
ZSPEC.forEach(([k, nc, nt]) => combos(3, nc).forEach((c) => TERMS.push([k, c, perms(c), nt])))

/** Z à partir de la densité molaire rho (mol/L), T en K. */
export function zRho(x: Comp, T: number, rho: number) {
  let z = 1, j = 0
  const tau = 300 / T
  for (const [k, c, mult, nt] of TERMS) {
    let m = mult
    for (const i of c) m *= x[i]
    const rk = Math.pow(rho, k)
    let tp = 1
    for (let t = 0; t < nt; t++) { z += ZCOEF[j++] * m * tp * rk; tp *= tau }
  }
  return z
}
/** Densité molaire (mol/L) à P bar et T K, par Newton. */
export function molarDensity(x: Comp, P: number, T: number) {
  if (P <= 0) return 0
  const Pa = P * 1e5, f = (r: number) => r * 1000 * zRho(x, T, r) * RG * T - Pa
  let r = Pa / (1000 * RG * T)
  for (let it = 0; it < 50; it++) {
    const h = 1e-6 * Math.max(r, 1e-3), d = (f(r + h) - f(r - h)) / (2 * h), st = f(r) / d
    r -= st
    if (Math.abs(st) < 1e-12 * Math.max(r, 1)) break
  }
  return r
}
/** Facteur de compressibilité du mélange (fO2, fHe, reste N2) à P bar et Tc °C. */
export function zMixture(P: number, fO2: number, fHe: number, Tc?: number) {
  if (!(P > 0)) return 1
  const T = (Tc == null ? 20 : Tc) + 273.15, x = [Math.max(0, fHe), Math.max(0, fO2), Math.max(0, 1 - fO2 - fHe)]
  const r = molarDensity(x, P, T)
  return r > 0 ? (P * 1e5) / (r * 1000 * RG * T) : 1
}
