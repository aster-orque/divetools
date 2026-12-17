/**
 * Gonflage trimix au stick (hélium pur au manomètre, puis nitrox fabriqué au compresseur) : logique pure,
 * portée à l'identique du modèle `trimix-stick.html`. Aucune formule, constante ni arrondi n'a été modifié.
 * Pressions en bar relatifs (manomètre), pourcentages en %.
 */
import type { StepSpec } from '@/components/tool-ui'
import { PATM, RT20, pOf, rhoOf } from '@/lib/gaz-reel-20'
import type { X } from '@/lib/gaz-reel-20'

export const STICK_MIN = 21
export const STICK_DEF = 36 // 36 % par défaut, 40 % si compresseur adapté
export type ModelKind = 'real' | 'ideal'
export type IssueCode = 'nan' | 'start-sum' | 'target-sum' | 'p2-low' | 'he-excess' | 'no-room' | 'o2-excess' | 'n2-excess' | 'stick-low' | 'stick-high'
export type StickInput = { p1: number; o1: number; h1: number; p2: number; o2: number; h2: number; c: number; max: number; model: ModelKind }
export type StickPlan = {
  model: ModelKind; issue: IssueCode | null; ok: boolean
  /** Quantité finale en bar parfait (mode correction perso). */
  T: number
  dHe: number; dHeGauge: number; dHeRaw: number; pHe: number; dO2: number; dN2: number; dNx: number
  stick: number; stickRaw: number
  /** Hélium ajouté en mol par litre de bloc (gaz réels) et correction équivalente en %. */
  molHe: number; cEq: number
  expected: { o2: number; he: number; n2: number } | null
}
const blank = (model: ModelKind, issue: IssueCode): StickPlan => ({ model, issue, ok: false, T: NaN, dHe: NaN, dHeGauge: NaN, dHeRaw: NaN, pHe: NaN, dO2: NaN, dN2: NaN, dNx: NaN, stick: NaN, stickRaw: NaN, molHe: NaN, cEq: NaN, expected: null })

/** Gaz parfaits, avec correction hélium c (%) : 1 bar « vrai » d'hélium se lit (1 + c) bar. */
export function compute(inp: StickInput): StickPlan {
  const P1 = inp.p1, o1 = inp.o1 / 100, h1 = inp.h1 / 100, P2 = inp.p2, o2 = inp.o2 / 100, h2 = inp.h2 / 100, c = (inp.c || 0) / 100
  const n1 = 1 - o1 - h1, n2 = 1 - o2 - h2
  if (![P1, o1, h1, P2, o2, h2, c].every(Number.isFinite)) return blank('ideal', 'nan')
  if (n1 < -1e-9) return blank('ideal', 'start-sum')
  if (n2 < -1e-9) return blank('ideal', 'target-sum')
  if (P2 <= P1) return blank('ideal', 'p2-low')
  const T = (P2 + c * h1 * P1) / (1 + c * h2) // gaz réel en fin de gonflage
  const dHe = h2 * T - h1 * P1, dO2 = o2 * T - o1 * P1, dN2 = n2 * T - n1 * P1
  const pHe = P1 + Math.max(0, dHe) * (1 + c)
  const dHeRaw = h2 * P2 - h1 * P1, dNxIdeal = P2 - P1 - dHeRaw
  const dNx = P2 - pHe // pression lue ajoutée au stick
  const stickRaw = dNxIdeal > 0 ? (100 * (o2 * P2 - o1 * P1)) / dNxIdeal : NaN
  const stick = dNx > 0 ? (100 * dO2) / dNx : NaN
  // Comme le modèle, la première anomalie rencontrée est celle qu'on explique
  const issue: IssueCode | null = dHe < -1e-9 ? 'he-excess' : dNx <= 1e-9 ? 'no-room' : dO2 < -1e-9 || dN2 < -1e-9 ? (dO2 < 0 ? 'o2-excess' : 'n2-excess')
    : stick < STICK_MIN - 1e-9 ? 'stick-low' : stick > (inp.max || STICK_DEF) + 1e-9 ? 'stick-high' : null
  const f = stick / 100
  const molO2 = o1 * P1 + f * Math.max(dNx, 0), molHe = h1 * P1 + Math.max(dHe, 0), molN2 = n1 * P1 + (1 - f) * Math.max(dNx, 0)
  const tot = molO2 + molHe + molN2
  return { model: 'ideal', issue, ok: !issue, T, dHe, dHeGauge: dHe * (1 + c), dHeRaw, pHe, dO2, dN2, dNx, stick, stickRaw, molHe: NaN, cEq: NaN, expected: tot > 0 ? { o2: (100 * molO2) / tot, he: (100 * molHe) / tot, n2: (100 * molN2) / tot } : null }
}

const norm = (v: X): X => { const t = v[0] + v[1] + v[2]; return t > 0 ? v.map((a) => a / t) : [0, 0, 1] }

/** Plan en gaz réels : on compte les moles par litre de bloc, pas les bars. */
export function computeReal(inp: StickInput): StickPlan {
  const P1 = inp.p1, P2 = inp.p2
  const x1 = [inp.o1 / 100, inp.h1 / 100, 1 - inp.o1 / 100 - inp.h1 / 100]
  const x2 = [inp.o2 / 100, inp.h2 / 100, 1 - inp.o2 / 100 - inp.h2 / 100]
  if (![P1, P2, ...x1, ...x2].every(Number.isFinite)) return blank('real', 'nan')
  if (x1[2] < -1e-9) return blank('real', 'start-sum')
  if (x2[2] < -1e-9) return blank('real', 'target-sum')
  if (P2 <= P1) return blank('real', 'p2-low')
  const n1 = rhoOf(P1 + PATM, x1), n2 = rhoOf(P2 + PATM, x2)
  const m1 = x1.map((f) => f * n1), m2 = x2.map((f) => f * n2)
  const addHe = m2[1] - m1[1], dO2 = m2[0] - m1[0], dN2 = m2[2] - m1[2]
  const mA = [m1[0], m1[1] + Math.max(addHe, 0), m1[2]]
  const pHe = pOf(mA[0] + mA[1] + mA[2], norm(mA)) - PATM
  const dNx = P2 - pHe, dHeGauge = pHe - P1
  const ideal = compute({ ...inp, c: 0 })
  const stick = dO2 + dN2 > 0 ? (100 * dO2) / (dO2 + dN2) : NaN
  const issue: IssueCode | null = addHe < -1e-9 ? 'he-excess' : dNx <= 1e-9 || dO2 + dN2 <= 1e-12 ? 'no-room' : dO2 < -1e-9 || dN2 < -1e-9 ? (dO2 < 0 ? 'o2-excess' : 'n2-excess')
    : stick < STICK_MIN - 1e-9 ? 'stick-low' : stick > (inp.max || STICK_DEF) + 1e-9 ? 'stick-high' : null
  return {
    model: 'real', issue, ok: !issue, T: NaN, dHe: dHeGauge, dHeGauge, dHeRaw: ideal.dHe, pHe, dO2, dN2, dNx, stick, stickRaw: ideal.stick, molHe: addHe,
    cEq: ideal.dHe > 0.5 ? 100 * (dHeGauge / ideal.dHe - 1) : NaN, expected: { o2: x2[0] * 100, he: x2[1] * 100, n2: x2[2] * 100 },
  }
}
export const plan = (inp: StickInput) => (inp.model === 'real' ? computeReal(inp) : compute(inp))

/** Rattrapage : % stick qui garde l'O2 voulu à partir de la pression lue après hélium, et mélange obtenu. */
export function recover(inp: StickInput, pRead: number): { stick: number; o2: number; he: number } | null {
  const P1 = inp.p1, P2 = inp.p2, o1 = inp.o1 / 100, h1 = inp.h1 / 100, o2 = inp.o2 / 100
  if (!(pRead > P1) || !(pRead < P2)) return null
  if (inp.model === 'real') {
    const x1 = [o1, h1, 1 - o1 - h1], n1 = rhoOf(P1 + PATM, x1)
    // hélium réellement ajouté : moles telles que la pression après hélium = lecture
    let lo = 0, hi = 50
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2, m = [o1 * n1, h1 * n1 + mid, x1[2] * n1]
      if (pOf(m[0] + m[1] + m[2], norm(m)) - PATM > pRead) hi = mid
      else lo = mid
    }
    const mA = [o1 * n1, h1 * n1 + lo, x1[2] * n1], sA = mA[0] + mA[1] + mA[2]
    const final = (f: number) => { // mélange final pour un stick f, à P2
      let a = sA, b = a + 60
      for (let i = 0; i < 80; i++) {
        const t = (a + b) / 2, add = t - sA, m = [mA[0] + f * add, mA[1], mA[2] + (1 - f) * add]
        if (pOf(t, norm(m)) - PATM > P2) b = t
        else a = t
      }
      const add = a - sA
      return norm([mA[0] + f * add, mA[1], mA[2] + (1 - f) * add])
    }
    let fl = 0, fh = 1
    for (let i = 0; i < 60; i++) { const fm = (fl + fh) / 2; if (final(fm)[0] > o2) fh = fm; else fl = fm }
    const x = final(fl)
    return { stick: 100 * fl, o2: 100 * x[0], he: 100 * x[1] }
  }
  const c = (inp.c || 0) / 100, heAdd = (pRead - P1) / (1 + c), T = P2 - c * heAdd, nx = T - P1 - heAdd
  if (nx <= 0) return null
  return { stick: (100 * (o2 * T - o1 * P1)) / nx, o2: 100 * o2, he: (100 * (h1 * P1 + heAdd)) / T }
}

/** Vidange : plus haute pression (multiple de `step`, sous P1) d'où le plan devient faisable. */
export function findBleed(inp: StickInput, step = 10): { p: number; plan: StickPlan } | null {
  for (let p = Math.floor((inp.p1 - 1e-9) / step) * step; p >= 0; p -= step) {
    const r = plan({ ...inp, p1: p })
    if (r.ok) return { p, plan: r }
  }
  return null
}
export const FIXABLE: readonly IssueCode[] = ['he-excess', 'no-room', 'o2-excess', 'n2-excess', 'stick-low', 'stick-high']

/** Repères de plongée (eau de mer, 10 m par bar). END : O2 et N2 narcotiques. */
export function depths(o2pct: number, hepct: number, ppMax: number, ppMin: number) {
  const fo2 = o2pct / 100, fn2 = 1 - fo2 - hepct / 100
  const mod = Math.floor((ppMax / fo2 - 1) * 10)
  return { mod, minD: Math.max(0, Math.ceil((ppMin / fo2 - 1) * 10)), end: Math.max(0, Math.round(((mod / 10 + 1) * (fo2 + fn2) - 1) * 10)) }
}
export function verdict(meas: { o2: number; he: number }, want: { o2: number; he: number }): 'ok' | 'mid' | 'low' {
  const d = Math.max(Math.abs(meas.o2 - want.o2), Math.abs(meas.he - want.he))
  return d <= 1 + 1e-9 ? 'ok' : d <= 2 + 1e-9 ? 'mid' : 'low'
}
/** Litres de gaz à 1 atm, 20 °C, par mole. */
const L_MOL = RT20 / PATM
export const heLitres = (r: StickPlan, vol: number) => (r.model === 'real' ? r.molHe * vol * L_MOL : (r.dHe * vol) / 1.01325)
/** Correction hélium (%) suggérée par un écart d'analyse. */
export const suggestC = (base: number, want: number, meas: number) => Math.round(100 * (((1 + base / 100) * want) / Math.max(meas, 0.1) - 1))

export const MIXES = [[21, 35], [18, 45], [15, 55], [25, 25], [10, 70]] as const
export const CORRECTIONS = [-5, 0, 5, 10] as const
export type StickKey = 'vol' | 'p1' | 'o1' | 'h1' | 'p2' | 'o2' | 'h2' | 'c'
export type ReadKey = 'mo2' | 'mhe' | 'pRead'
export type StickState = Record<StickKey, number> & Record<ReadKey, number | null> & { model: ModelKind; max: 36 | 40 }
export const DEFAULT_STATE: StickState = { vol: 12, p1: 0, o1: 21, h1: 0, p2: 200, o2: 21, h2: 35, model: 'real', c: 0, max: 36, mo2: null, mhe: null, pRead: null }
export const STORAGE_KEY = 'trimix-stick-v1'
export const SPECS: Record<StickKey, StepSpec> = {
  vol: { min: 1, max: 50, step: 0.5, dec: 1, minDec: 0 },
  p1: { min: 0, max: 300, step: 10 }, o1: { min: 0, max: 100, step: 1 }, h1: { min: 0, max: 100, step: 1 },
  p2: { min: 10, max: 300, step: 10 }, o2: { min: 5, max: 100, step: 1 }, h2: { min: 0, max: 95, step: 1 }, c: { min: -20, max: 20, step: 1 },
}
export const READ_SPECS: Record<ReadKey, StepSpec> = { mo2: { min: 0, max: 100, step: 0.1, dec: 1 }, mhe: { min: 0, max: 100, step: 0.1, dec: 1 }, pRead: { min: 0, max: 300, step: 1 } }
export function sanitizeState(raw: unknown): StickState | null {
  const r = raw as Partial<StickState> | null
  if (!r || typeof r !== 'object') return null
  const out: StickState = { ...DEFAULT_STATE }
  const ok = (v: unknown, s: StepSpec): v is number => typeof v === 'number' && Number.isFinite(v) && v >= s.min && v <= s.max
  for (const k of Object.keys(SPECS) as StickKey[]) { const v = r[k]; if (ok(v, SPECS[k])) out[k] = v }
  for (const k of Object.keys(READ_SPECS) as ReadKey[]) { const v = r[k]; if (ok(v, READ_SPECS[k])) out[k] = v }
  if (r.model === 'ideal') out.model = 'ideal'
  if (r.max === 40) out.max = 40
  return out
}
