/**
 * Trimix au double stick (O2 et He purs injectés à l'aspiration du compresseur) : logique pure,
 * portée à l'identique du modèle `trimix-stick-double.html`. Aucune formule, constante ni arrondi n'a été modifié.
 * L'air, l'O2 et l'He forment un flux de composition fixe, réglé avec deux oxymètres.
 */
import type { StepSpec } from '@/components/tool-ui'
import { PATM, RT20, rhoOf } from '@/lib/gaz-reel-20'

/** Fraction d'O2 de l'air (l'oxymètre est étalonné à 20,9 % sur l'air). */
export const AIR_O2 = 0.209
const EPS = 1e-6
export type Method = 'n' | 'h'
export type ModelKind = 'real' | 'ideal'
export type Gas3 = { o: number; h: number; n: number }
export type ErrKey = 'mix0' | 'mix1' | 'dp' | 'he' | 'n2' | 'o2' | 'lean' | 'lim2'
export type BlendInput = { p0: number; o0: number; h0: number; p1: number; o1: number; h1: number; lim: number; model: ModelKind }
export type Blend = {
  real: boolean; P0: number; P1: number; dP: number; pp0: Gas3; pp1: Gas3; add: Gas3
  air: number; o2: number; he: number; heliair: number; stream: Gas3 | null; oxy2: number | null
  n: { oxy1: number | null; ok: boolean }; h: { oxy1: number | null; ok: boolean }
  err: { k: ErrKey; bleed: boolean }[]; ok: boolean; lim: number
}

/** Quantité de gaz en « bar équivalent » : moles par litre × RT (gaz parfait à 20 °C, absolu). */
export const barEq = (pGauge: number, o: number, h: number) => rhoOf(pGauge + PATM, [o, h, 1 - o - h]) * RT20

export function blendDS(s: BlendInput): Blend {
  const lim = s.lim, real = s.model !== 'ideal'
  const sumOk = s.o0 + s.h0 <= 100 + 1e-9 && s.o1 + s.h1 <= 100 + 1e-9
  // Gaz réels : bar équivalents absolus (le bloc « vide » contient 1 atm de son gaz)
  const P0 = real && sumOk ? barEq(s.p0, s.o0 / 100, s.h0 / 100) : s.p0
  const P1 = real && sumOk ? barEq(s.p1, s.o1 / 100, s.h1 / 100) : s.p1
  const f0 = { o: s.o0 / 100, h: s.h0 / 100, n: 1 - s.o0 / 100 - s.h0 / 100 }
  const f1 = { o: s.o1 / 100, h: s.h1 / 100, n: 1 - s.o1 / 100 - s.h1 / 100 }
  const pp0 = { o: P0 * f0.o, h: P0 * f0.h, n: P0 * f0.n }, pp1 = { o: P1 * f1.o, h: P1 * f1.h, n: P1 * f1.n }
  const dP = P1 - P0
  const add = { o: pp1.o - pp0.o, h: pp1.h - pp0.h, n: pp1.n - pp0.n }
  const air = add.n / (1 - AIR_O2) // tout l'azote vient de l'air
  const o2 = add.o - AIR_O2 * air // O2 pur en plus de celui de l'air
  const he = add.h
  const stream = dP > 0 ? { o: (add.o / dP) * 100, h: (add.h / dP) * 100, n: (add.n / dP) * 100 } : null
  // Méthode N : O2 en premier, l'oxymètre 1 lit le nitrox. Héliair : He en premier, il lit l'héliair.
  const nOxy1 = air + o2 > EPS ? ((AIR_O2 * air + o2) / (air + o2)) * 100 : null
  const hOxy1 = air + he > EPS ? ((AIR_O2 * air) / (air + he)) * 100 : null
  const oxy2 = stream ? stream.o : null

  const err: Blend['err'] = []
  if (f0.n < -EPS) err.push({ k: 'mix0', bleed: false })
  if (f1.n < -EPS) err.push({ k: 'mix1', bleed: false })
  if (!err.length) {
    if (s.p1 <= s.p0 || dP <= EPS) err.push({ k: 'dp', bleed: false })
    else {
      if (add.h < -EPS) err.push({ k: 'he', bleed: true })
      if (add.n < -EPS) err.push({ k: 'n2', bleed: true })
      if (add.o < -EPS) err.push({ k: 'o2', bleed: true })
      else if (add.n >= -EPS && o2 < -EPS) err.push({ k: 'lean', bleed: s.p0 > 0 })
      if (oxy2 != null && oxy2 > lim + EPS) err.push({ k: 'lim2', bleed: s.p0 > 0 })
    }
  }
  const okBase = err.length === 0, nOk = okBase && (nOxy1 == null || nOxy1 <= lim + EPS), hOk = okBase
  return { real, P0, P1, dP, pp0, pp1, add, air, o2, he, heliair: air + he, stream, oxy2, n: { oxy1: nOxy1, ok: nOk }, h: { oxy1: hOxy1, ok: hOk }, err, ok: nOk || hOk, lim }
}

/** Pression max à garder dans le bloc pour que le mélange soit faisable, par pas de 10 bar. */
export function bleedTo(s: BlendInput): { p: number; r: Blend } | null {
  for (let p = Math.floor((s.p0 - EPS) / 10) * 10; p >= 0; p -= 10) {
    const r = blendDS({ ...s, p0: p })
    if (r.ok) return { p, r }
  }
  return null
}

/** Inverse : composition du flux (fractions 0–1) à partir des deux lectures. */
export function streamFromReadings(m: Method, x1: number, x2: number, noO2: boolean, noHe: boolean) {
  const A = AIR_O2
  let fa: number, fo: number, fh: number
  if (noHe) { fh = 0; fa = (1 - x2) / (1 - A); fo = 1 - fa }
  else if (noO2) { fo = 0; fa = x2 / A; fh = 1 - fa }
  else if (m === 'n') { fh = 1 - x2 / x1; fa = (x2 / x1 - x2) / (1 - A); fo = 1 - fa - fh }
  else { fa = (1 - x2) / (A * (1 / x1 - 1)); fh = fa * (A / x1 - 1); fo = 1 - fa - fh }
  return { o: A * fa + fo, h: fh }
}

export type Precision = { o: [number, number]; h: [number, number]; dO: number; dH: number }
/** Fourchette du mélange final si chaque oxymètre est réglé à ±tol points près. */
export function precision(s: BlendInput, r: Blend, m: Method, tol = 0.5): Precision | null {
  const oxy1 = r[m].oxy1
  if (!r.stream || r.oxy2 == null || oxy1 == null) return null
  const noO2 = r.o2 <= 1e-6, noHe = r.he <= 1e-6
  let o: [number, number] = [Infinity, -Infinity], h: [number, number] = [Infinity, -Infinity]
  for (const d1 of [-tol, tol]) for (const d2 of [-tol, tol]) {
    const x2 = (r.oxy2 + d2) / 100, x1 = noO2 || noHe ? x2 : (oxy1 + d1) / 100
    const f = streamFromReadings(m, x1, x2, noO2, noHe)
    const fo = ((r.pp0.o + f.o * r.dP) / r.P1) * 100, fh = ((r.pp0.h + f.h * r.dP) / r.P1) * 100
    o = [Math.min(o[0], fo), Math.max(o[1], fo)]
    h = [Math.min(h[0], fh), Math.max(h[1], fh)]
  }
  return { o, h, dO: Math.max(s.o1 - o[0], o[1] - s.o1), dH: Math.max(s.h1 - h[0], h[1] - s.h1) }
}

/** Mélanges faisables les plus proches (même O2 en changeant l'He, même He en changeant l'O2). */
export function nearMixes(s: BlendInput) {
  const out: { o1: number; h1: number }[] = [], seen = new Set<string>()
  const scan = (vary: 'o1' | 'h1') => {
    for (let d = 1; d <= 60; d++) for (const sg of [1, -1]) {
      const c = { ...s, [vary]: s[vary] + sg * d }
      if (c.o1 < 5 || c.h1 < 0 || c.o1 + c.h1 > 100) continue
      if (blendDS(c).ok) {
        const k = `${c.o1}/${c.h1}`
        if (!seen.has(k)) { seen.add(k); out.push({ o1: c.o1, h1: c.h1 }) }
        return
      }
    }
  }
  scan('h1')
  scan('o1')
  return out
}

/** Méthode conseillée : la plus précise sur le mélange final parmi celles qui marchent. */
export function choose(s: BlendInput, r: Blend) {
  const pr = { n: r.n.ok ? precision(s, r, 'n') : null, h: r.h.ok ? precision(s, r, 'h') : null }
  const score = (m: Method) => { const p = pr[m]; return p ? p.dO + p.dH : Infinity }
  const reco: Method | null = r.n.ok && r.h.ok ? (score('n') < score('h') - 0.2 ? 'n' : 'h') : r.n.ok ? 'n' : r.h.ok ? 'h' : null
  return { pr, reco }
}

export const mod = (pp: number, o: number) => Math.floor((pp / (o / 100) - 1) * 10 + 1e-9)
export const minDepth = (o: number) => Math.max(0, Math.ceil((0.16 / (o / 100) - 1) * 10 - 1e-9))
export const endAtMod = (o: number, h: number) => Math.max(0, (mod(1.4, o) + 10) * (1 - h / 100) - 10)
/** Litres de gaz libre par unité de quantité. */
export const litresPer = (r: Blend, vol: number) => (r.real ? vol / PATM : vol)

export const MIXES = [[21, 35], [18, 45], [15, 55], [12, 60], [10, 70], [30, 30]] as const
export const PRESSURES = [200, 230, 250] as const
export type DoubleKey = 'p0' | 'o0' | 'h0' | 'p1' | 'o1' | 'h1' | 'vol'
export type DoubleState = Record<DoubleKey, number> & { lim: 36 | 40; model: ModelKind; meth: Method | null }
export const DEFAULT_STATE: DoubleState = { p0: 0, o0: 21, h0: 0, p1: 200, o1: 18, h1: 45, vol: 12, lim: 36, model: 'real', meth: null }
export const STORAGE_KEY = 'trimix-stick-double-v1'
export const SPECS: Record<DoubleKey, StepSpec> = {
  p0: { min: 0, max: 300, step: 10 }, o0: { min: 0, max: 100, step: 1 }, h0: { min: 0, max: 100, step: 1 },
  p1: { min: 10, max: 300, step: 10 }, o1: { min: 5, max: 100, step: 1 }, h1: { min: 0, max: 95, step: 1 }, vol: { min: 1, max: 50, step: 1 },
}
export function sanitizeState(raw: unknown): DoubleState | null {
  const r = raw as Partial<DoubleState> | null
  if (!r || typeof r !== 'object') return null
  const out: DoubleState = { ...DEFAULT_STATE }
  for (const k of Object.keys(SPECS) as DoubleKey[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v) && v >= SPECS[k].min && v <= SPECS[k].max) out[k] = v
  }
  if (r.lim === 40) out.lim = 40
  if (r.model === 'ideal') out.model = 'ideal'
  if (r.meth === 'n' || r.meth === 'h') out.meth = r.meth
  return out
}
