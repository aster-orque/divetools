/**
 * Capacité du bailout (remontée en circuit ouvert depuis le fond) : logique pure, portée à l'identique du
 * modèle `bailout.html`. Aucune formule, constante ni arrondi n'a été modifié ; seuls les libellés des
 * phases sont passés dans les dictionnaires.
 */
import type { StepSpec } from '@/components/tool-ui'

export const SIZES = [3, 4, 5, 6, 7, 8.5, 10, 11.1, 12, 15, 18] as const
export const pabs = (d: number) => 1 + d / 10
/** Facteur de compressibilité Z (≈ 15 °C). Air / nitrox : table ; hélium : quasi linéaire. Mélange : moyenne pondérée. */
const ZAIR = [[0, 1], [50, 0.995], [100, 0.995], [150, 1.01], [200, 1.035], [250, 1.065], [300, 1.105], [400, 1.19]] as const
function zAir(P: number) {
  for (let k = 1; k < ZAIR.length; k++) if (P <= ZAIR[k][0]) {
    const [p0, z0] = ZAIR[k - 1], [p1, z1] = ZAIR[k]
    return z0 + ((z1 - z0) * (P - p0)) / (p1 - p0)
  }
  return ZAIR[ZAIR.length - 1][1]
}
const zMix = (P: number, he: number) => (1 - he / 100) * zAir(P) + (he / 100) * (1 + 0.00048 * P)
/** Litres de gaz détendu par litre de bloc à la pression P. */
export const perL = (P: number, he: number) => P / zMix(P, he)
/** Pression nécessaire dans un bloc de S litres pour en sortir `lit` litres et garder `res` bar. */
export function barFor(lit: number, S: number, res: number, he: number) {
  const target = lit / S + perL(res, he)
  let lo = 0, hi = 1000
  for (let n = 0; n < 60; n++) { const m = (lo + hi) / 2; if (perL(m, he) < target) lo = m; else hi = m }
  return hi
}

export type BailKey = 'dmax' | 'v' | 'sac' | 'coef' | 'react' | 'sacCalm' | 'o2' | 'he' | 'p' | 'res' | 'o2b' | 'sw' | 'pb' | 'resb'
export type BailState = Record<BailKey, number> & { calm: boolean; relay: boolean; stops: Record<number, number>; deep: boolean; tab: 1 | 2 }
export type PhaseKind = 'react' | 'asc' | 'stop'
export type Phase = { kind: PhaseKind; from: number; to: number; depth: number; t: number; P: number; sac: number; L: number; gas: 1 | 2 }

export function bailout(i: BailState) {
  const { dmax, v } = i
  const sw = i.relay ? Math.min(i.sw, dmax) : -1 // bascule sur le relais (−1 = pas de relais)
  const phases: Phase[] = []
  let calm = false
  const sacNow = () => (i.calm && calm ? i.sacCalm : i.sac)
  const add = (kind: PhaseKind, from: number, to: number, t: number, gas: 1 | 2) => {
    if (t <= 1e-9) return
    const dm = (from + to) / 2, P = pabs(dm), sac = sacNow(), L = sac * P * t
    phases.push({ kind, from, to, depth: dm, t, P, sac, L, gas })
  }
  const gasAt = (d: number): 1 | 2 => (sw >= 0 && d <= sw + 1e-9 ? 2 : 1)
  add('react', dmax, dmax, i.react, gasAt(dmax))
  const all = Object.keys(i.stops).map(Number).filter((d) => i.stops[d] > 0)
  const stops = all.filter((d) => d > 0 && d < dmax).sort((a, b) => b - a)
  const ignored = all.filter((d) => d >= dmax)
  const legTo = (from: number, to: number) => { // remontée, coupée à la bascule
    if (sw > to && sw < from) { legTo(from, sw); legTo(sw, to); return }
    add('asc', from, to, (from - to) / v, gasAt(from))
  }
  let cur = dmax
  for (const d of stops) {
    legTo(cur, d)
    add('stop', d, d, i.stops[d], gasAt(d))
    calm = true
    cur = d
  }
  legTo(cur, 0)
  const raw = phases.reduce((s, p) => s + p.L, 0)
  const time = phases.reduce((s, p) => s + p.t, 0)
  const mk = (g: 1 | 2, o2: number, he: number, p: number, res: number) => {
    const rawG = phases.filter((x) => x.gas === g).reduce((s, x) => s + x.L, 0), total = rawG * i.coef
    const usable = perL(p, he) - perL(res, he) // litres par litre de bloc
    const size = res < p ? total / usable : Infinity
    const best = SIZES.find((s) => s >= size - 1e-9) ?? null
    const bySize = SIZES.map((s) => { const bar = barFor(total, s, res, he); return { size: s as number, bar, ok: bar <= p + 1e-6 } })
    return { g, o2, he, p, res, raw: rawG, total, size, best, bySize, used: rawG > 0 }
  }
  const gases = [mk(1, i.o2, i.he, i.p, i.res)]
  if (sw >= 0) gases.push(mk(2, i.o2b, 0, i.pb, i.resb))
  const dens = (o2: number, he: number, d: number) => pabs(d) * ((o2 / 100) * 1.429 + (he / 100) * 0.179 + (1 - o2 / 100 - he / 100) * 1.251)
  const top1 = sw >= 0 ? sw : 0
  return {
    phases, raw, time, total: raw * i.coef, gases, ignored, sw,
    pp1Max: (i.o2 / 100) * pabs(dmax), pp1Top: (i.o2 / 100) * pabs(top1),
    pp2Sw: sw >= 0 ? (i.o2b / 100) * pabs(sw) : 0,
    dens1: dens(i.o2, i.he, dmax),
  }
}
export type BailResult = ReturnType<typeof bailout>
export type GasNeed = BailResult['gases'][number]

/** Paliers proposés : tous les 3 m, jusqu'à 90 m ; affichés par défaut jusqu'à SHALLOW. */
export const STOP_DEPTHS = Array.from({ length: 30 }, (_, i) => (i + 1) * 3)
export const SHALLOW = 21
export const SHOWN_SIZES = [3, 5, 7, 10, 11.1, 12, 15, 18] as const
export const QUICK = {
  sac: [20, 25, 30, 40, 50], coef: [1, 1.2, 1.5, 2], p: [200, 232, 300], pb: [200, 232], o2: [21, 28, 32, 18, 15], o2b: [50, 80, 100],
} as const
/** Hélium associé aux trimix rapides. */
export const QUICK_HE: Record<number, number> = { 18: 45, 15: 55 }

export const DEFAULT_STATE: BailState = {
  dmax: 40, v: 10, sac: 30, coef: 1.5, react: 1, calm: false, sacCalm: 18,
  o2: 21, he: 0, p: 200, res: 0, relay: false, o2b: 50, sw: 21, pb: 200, resb: 0,
  stops: { 3: 5, 6: 3, 9: 1 }, deep: false, tab: 1,
}
export const STORAGE_KEY = 'bailout-v2'
export const SPECS: Record<BailKey, StepSpec> = {
  dmax: { min: 3, max: 120, step: 1 },
  v: { min: 1, max: 20, step: 1, dec: 1, minDec: 0 },
  sac: { min: 5, max: 90, step: 1, dec: 1, minDec: 0 },
  coef: { min: 1, max: 3, step: 0.1, dec: 1 },
  react: { min: 0, max: 10, step: 0.5, dec: 1, minDec: 0 },
  sacCalm: { min: 5, max: 90, step: 1, dec: 1, minDec: 0 },
  o2: { min: 8, max: 100, step: 1 },
  he: { min: 0, max: 80, step: 1 },
  p: { min: 50, max: 300, step: 10 },
  res: { min: 0, max: 150, step: 10 },
  o2b: { min: 21, max: 100, step: 1 },
  sw: { min: 3, max: 60, step: 3 },
  pb: { min: 50, max: 300, step: 10 },
  resb: { min: 0, max: 150, step: 10 },
}

export function sanitizeState(raw: unknown): BailState | null {
  const r = raw as (Partial<Record<keyof BailState, unknown>>) | null
  if (!r || typeof r.dmax !== 'number') return null
  const out: BailState = { ...DEFAULT_STATE, stops: {} }
  for (const k of Object.keys(SPECS) as BailKey[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(SPECS[k].max, Math.max(SPECS[k].min, v))
  }
  if (out.o2 + out.he > 100) out.he = 100 - out.o2
  out.calm = !!r.calm; out.relay = !!r.relay; out.deep = !!r.deep; out.tab = r.tab === 2 && out.relay ? 2 : 1
  const st = (r.stops ?? {}) as Record<number, unknown>
  for (const d of STOP_DEPTHS) { const v = st[d]; if (typeof v === 'number' && v > 0) out.stops[d] = Math.min(240, v) }
  return out
}
