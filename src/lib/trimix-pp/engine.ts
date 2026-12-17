/**
 * Gonflage trimix en pressions partielles (O2 pur, He pur, complément air/nitrox) : logique pure, portée à
 * l'identique du modèle `trimix-pp.html`. Aucune formule, constante ni arrondi n'a été modifié.
 *
 * Unité de quantité : le « bar parfait » a = P / Z, qui s'additionne exactement.
 *   He à ajouter = a2·fHe2 − a1·fHe1
 *   Complément   = (a2·fN2₂ − a1·fN2₁) / (1 − fO2c)
 *   O2 pur       = (a2·fO2₂ − a1·fO2₁) − fO2c·Complément
 */
import type { StepSpec } from '@/components/tool-ui'
import { zMixture } from '@/lib/gaz-reel'

const EPS = 1e-6
export type Gas = 'o2' | 'he' | 'top'
export type Order = 'he-o2' | 'o2-he'
export type ModelKind = 'real' | 'ideal' | 'perso'
/** real → Z du viriel à T °C ; sinon Z = 1 + c·fHe (c = 0 : gaz parfait). */
export type GasModel = { real: boolean; T: number; c: number }
type Parts = { O2: number; He: number; N2: number }
export type Query = { p1: number; o1: number; h1: number; p2: number; o2: number; h2: number; fc: number; order?: Order; real?: boolean; T?: number; c?: number }

export const Z = zMixture
const zOf = (m: GasModel, P: number, fO2: number, fHe: number) => (m.real ? Z(P, fO2, fHe, m.T) : 1 + (m.c || 0) * Math.max(0, fHe))
/** Quantité (bar parfait) d'un mélange lu P bar. */
export const amount = (m: GasModel, P: number, fO2: number, fHe: number) => P / zOf(m, P, fO2, fHe)
/** Lecture manomètre d'une quantité a (bar parfait). */
export function pressure(m: GasModel, a: number, fO2: number, fHe: number) {
  if (!(a > 0)) return 0
  let P = a
  for (let i = 0; i < 60; i++) { const n = a * zOf(m, P, fO2, fHe); if (Math.abs(n - P) < 1e-10) return n; P = n }
  return P
}
const total = (s: Parts) => s.O2 + s.He + s.N2
const gaugeOf = (m: GasModel, s: Parts) => { const a = total(s); return a > 0 ? pressure(m, a, s.O2 / a, s.He / a) : 0 }
export function parts(m: GasModel, P: number, fO2: number, fHe: number): Parts {
  const a = amount(m, P, fO2, fHe)
  return { O2: a * fO2, He: a * fHe, N2: a * Math.max(0, 1 - fO2 - fHe) }
}
const modelOf = (q: Query): GasModel => ({ real: !!q.real, T: q.T == null ? 20 : q.T, c: q.real ? 0 : q.c || 0 })

export type CheckCode = 'nan' | 'mix1' | 'mix2' | 'p2' | 'p1' | 'p1high' | 'fc'
export function check(q: Query): CheckCode | null {
  if ([q.p1, q.o1, q.h1, q.p2, q.o2, q.h2, q.fc].some((x) => !isFinite(x))) return 'nan'
  if (q.o1 < 0 || q.h1 < 0 || q.o1 + q.h1 > 1 + EPS) return 'mix1'
  if (q.o2 < 0 || q.h2 < 0 || q.o2 + q.h2 > 1 + EPS) return 'mix2'
  if (q.p2 <= 0) return 'p2'
  if (q.p1 < 0) return 'p1'
  if (q.p1 > q.p2 + EPS) return 'p1high'
  if (q.fc < 0.2 || q.fc > 0.4 + EPS) return 'fc'
  return null
}

const ORDERS: Record<Order, Gas[]> = { 'o2-he': ['o2', 'he', 'top'], 'he-o2': ['he', 'o2', 'top'] }
function addGas(st: Parts, g: Gas, a: number, fc: number): Parts {
  const n = { ...st }
  if (g === 'o2') n.O2 += a
  if (g === 'he') n.He += a
  if (g === 'top') { n.O2 += fc * a; n.N2 += (1 - fc) * a }
  return n
}
export type FillStep = { gas: Gas; add: number; addGauge: number; before: number; after: number }
/** Étapes dans l'ordre choisi, avec la lecture du manomètre avant et après chacune. */
export function steps(m: GasModel, s: Parts, add: Record<Gas, number>, fc: number, order?: Order): FillStep[] {
  let st: Parts = { ...s }
  return (ORDERS[order ?? 'he-o2'] || ORDERS['he-o2']).map((g) => {
    const a = Math.max(0, add[g])
    const before = gaugeOf(m, st)
    st = addGas(st, g, a, fc)
    const after = gaugeOf(m, st)
    return { gas: g, add: a, addGauge: after - before, before, after }
  })
}

/** Pression de départ maximale (même mélange résiduel) qui rend le gonflage faisable ; null si même vide ne suffit pas. */
export function bleedTo(q: Query): number | null {
  const m = modelOf(q), fc = q.fc
  const t = parts(m, q.p2, q.o2, q.h2)
  const n1 = 1 - q.o1 - q.h1, r = fc / (1 - fc)
  const a1 = amount(m, q.p1, q.o1, q.h1)
  let amax = Infinity, amin = 0
  if (q.h1 > EPS) amax = Math.min(amax, t.He / q.h1) // He ≥ 0
  if (n1 > EPS) amax = Math.min(amax, t.N2 / n1) // complément ≥ 0
  const k = q.o1 - r * n1, rhs = t.O2 - r * t.N2 // O2 ≥ 0 ⇔ rhs − a·k ≥ 0
  if (k > EPS) amax = Math.min(amax, rhs / k)
  else if (k < -EPS) amin = Math.max(amin, rhs / k)
  else if (rhs < -EPS) return null
  if (amax < -EPS || amin > amax + EPS || amin > a1 + EPS) return null
  return Math.max(0, Math.floor(pressure(m, Math.min(amax, a1), q.o1, q.h1) + 1e-9))
}

export type Solution =
  | { kind: 'bad'; reason: CheckCode }
  | { kind: 'neg'; neg: Gas[]; bleed: number | null }
  | { kind: 'ok'; add: Record<Gas, number>; steps: FillStep[]; z1: number; z2: number }
export function solve(q: Query): Solution {
  const err = check(q)
  if (err) return { kind: 'bad', reason: err }
  const m = modelOf(q), fc = q.fc
  const s = parts(m, q.p1, q.o1, q.h1), t = parts(m, q.p2, q.o2, q.h2)
  const top = (t.N2 - s.N2) / (1 - fc)
  const he = t.He - s.He
  const o2 = t.O2 - s.O2 - fc * top
  const add = { o2, he, top }
  const neg = (['o2', 'he', 'top'] as const).filter((g) => add[g] < -EPS)
  if (neg.length) return { kind: 'neg', neg, bleed: bleedTo(q) }
  return { kind: 'ok', add, steps: steps(m, s, add, fc, q.order), z1: zOf(m, q.p1, q.o1, q.h1), z2: zOf(m, q.p2, q.o2, q.h2) }
}

/** Ce que donne vraiment (gaz réel) un plan calculé en gaz parfait, suivi au manomètre à la lettre. */
export function idealInReality(q: Query) {
  const ideal = solve({ ...q, real: false, c: 0 })
  if (ideal.kind !== 'ok') return null
  const m: GasModel = { real: true, T: q.T == null ? 20 : q.T, c: 0 }
  let st = parts(m, q.p1, q.o1, q.h1)
  for (const s of ideal.steps) {
    if (s.add <= EPS) continue
    const target = s.after
    if (gaugeOf(m, st) >= target) continue
    let lo = 0, hi = target * 2
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (gaugeOf(m, addGas(st, s.gas, mid, q.fc)) < target) lo = mid; else hi = mid }
    st = addGas(st, s.gas, lo, q.fc)
  }
  const a = total(st)
  return { fO2: st.O2 / a, fHe: st.He / a, P: gaugeOf(m, st) }
}

// ── Repères de plongée (pression ambiante ≈ prof/10 + 1, eau de mer) ──
export const mod = (fO2: number, pp: number) => (pp / fO2 - 1) * 10
export const minDepth = (fO2: number, pp = 0.16) => Math.max(0, (pp / fO2 - 1) * 10)
/** END à la profondeur d, O2 et N2 comptés narcotiques, He non. */
export const end = (d: number, fHe: number) => (d + 10) * (1 - fHe) - 10
/** Masse volumique du gaz respiré à la profondeur d (g/L, gaz parfait, 20 °C). */
export const density = (d: number, fO2: number, fHe: number) => {
  const M = fO2 * 31.998 + fHe * 4.0026 + Math.max(0, 1 - fO2 - fHe) * 28.014
  return ((d / 10 + 1) * 1e5 * M) / (8.314462 * 293.15) / 1000
}
/** Mélange conseillé (en %) pour une profondeur, une END et une ppO2 max. Null si impossible. */
export function findMix(fd: number, fe: number, pp: number) {
  const fo = Math.floor((pp / (fd / 10 + 1)) * 100), fh = Math.max(0, Math.ceil((1 - (fe + 10) / (fd + 10)) * 100))
  return fo + fh > 100 || fo < 5 ? null : { fo, fh }
}

export const MIXES = [[21, 35], [18, 45], [15, 55], [12, 65], [10, 70], [30, 30]] as const
export type PpKey = 'p1' | 'o1' | 'h1' | 'vol' | 'o2' | 'h2' | 'p2' | 'fc' | 'c' | 'T' | 'ao' | 'ah' | 'fd' | 'fe' | 'pHe' | 'pO2' | 'pTop'
export type PpState = Record<PpKey, number> & { model: ModelKind; order: Order; pp: number }
export const DEFAULT_STATE: PpState = { p1: 0, o1: 21, h1: 0, vol: 24, o2: 21, h2: 35, p2: 200, fc: 21, model: 'real', c: 8, T: 20, order: 'he-o2', ao: 21, ah: 35, fd: 60, fe: 30, pp: 1.4, pHe: 0, pO2: 0, pTop: 0 }
export const STORAGE_KEY = 'trimix-pp-v2'
const one = (min: number, max: number, step: number): StepSpec => ({ min, max, step, dec: 1, minDec: 0 })
export const SPECS: Record<PpKey, StepSpec> = {
  p1: one(0, 300, 5), o1: one(0, 100, 1), h1: one(0, 100, 1), vol: one(1, 100, 1),
  o2: one(5, 100, 1), h2: one(0, 95, 1), p2: one(10, 300, 5), fc: one(21, 40, 1),
  c: one(0, 20, 1), T: one(0, 40, 1), ao: one(0, 100, 0.5), ah: one(0, 100, 0.5),
  fd: one(10, 150, 1), fe: one(0, 50, 1), pHe: one(0, 200, 1), pO2: one(0, 100, 1), pTop: one(0, 50, 0.5),
}
export function sanitizeState(raw: unknown): PpState | null {
  const r = raw as Partial<PpState> | null
  if (!r || typeof r !== 'object') return null
  const out: PpState = { ...DEFAULT_STATE }
  for (const k of Object.keys(SPECS) as PpKey[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(SPECS[k].max, Math.max(SPECS[k].min, v))
  }
  if (r.model === 'ideal' || r.model === 'perso') out.model = r.model
  if (r.order === 'o2-he') out.order = r.order
  if (r.pp === 1.2 || r.pp === 1.3) out.pp = r.pp
  return out
}
