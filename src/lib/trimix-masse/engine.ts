/**
 * Gonflage trimix par la masse (pesée sur balance) : logique pure, portée à l'identique du modèle
 * `trimix-masse.html`. Aucune formule, constante ni arrondi n'a été modifié.
 * Composants suivis : He, O2, N2 (l'argon de l'air est compté avec l'azote). Gaz réels : voir lib/gaz-reel.ts.
 */
import type { StepSpec } from '@/components/tool-ui'
import { RG as R, molarDensity, zRho } from '@/lib/gaz-reel'
import type { Comp } from '@/lib/gaz-reel'

/** Masses molaires (g/mol). */
export const M = { he: 4.0026, o2: 31.999, n2: 28.0134, air: 28.965 } as const
/** Fraction molaire d'O2 dans l'air sec. */
export const AIR_O2 = 0.2095
export type GasKey = 'he' | 'o2' | 'n2' | 'air'
export type TopGas = 'air' | 'n2'
export type AddKey = 'he' | 'o2' | 'top'
export type Moles = { n: number; he: number; o2: number; n2: number }
/** Gaz ajoutables : masse molaire et composition [He, O2, N2]. */
export const GAS: Record<GasKey, { M: number; x: Comp }> = {
  he: { M: M.he, x: [1, 0, 0] }, o2: { M: M.o2, x: [0, 1, 0] }, n2: { M: M.n2, x: [0, 0, 1] }, air: { M: M.air, x: [0, AIR_O2, 1 - AIR_O2] },
}
const K = (c: number) => c + 273.15
const norm = (fo2: number, fhe: number): Comp => [fhe, fo2, Math.max(0, 1 - fo2 - fhe)]

/** Pression (bar) pour n moles dans V litres à T (K). */
export function pressure(x: Comp, n: number, V: number, T: number) {
  const r = n / V
  return (r * 1000 * zRho(x, T, r) * R * T) / 1e5
}
/** Moles d'un gaz (P bar, T °C, V L). ideal = gaz parfait (Z = 1). */
export function content(P: number, fo2: number, fhe: number, V: number, Tc: number, ideal: boolean): Moles & { z: number } {
  const x = norm(fo2, fhe), T = K(Tc), rho = P <= 0 || ideal ? 0 : molarDensity(x, P, T)
  const n = P <= 0 ? 0 : ideal ? (P * 1e5 * V) / 1000 / (R * T) : rho * V
  return { n, he: n * x[0], o2: n * x[1], n2: n * x[2], z: P > 0 && !ideal && rho > 0 ? (P * 1e5) / (rho * 1000 * R * T) : 1 }
}
export const mass = (c: Moles) => c.he * M.he + c.o2 * M.o2 + c.n2 * M.n2

/** Quantités à ajouter (mol) pour passer du contenu res au final fin. */
export function additions(fin: Moles, res: Moles, top: TopGas): Record<AddKey, number> {
  const dHe = fin.he - res.he, dO2 = fin.o2 - res.o2, dN2 = fin.n2 - res.n2
  if (top === 'n2') return { he: dHe, o2: dO2, top: dN2 }
  const air = dN2 / (1 - AIR_O2)
  return { he: dHe, o2: dO2 - AIR_O2 * air, top: air }
}
/** Plus grande fraction du contenu à garder pour que tous les ajouts soient ≥ 0 (−1 : impossible avec de l'air). */
export function keepFraction(fin: Moles, res: Moles, top: TopGas) {
  let k = 1
  const lim = (a: number, b: number) => { if (b > 1e-12 && a / b < k) k = Math.max(0, a / b) }
  lim(fin.he, res.he)
  if (top === 'n2') { lim(fin.o2, res.o2); lim(fin.n2, res.n2) }
  else {
    const g = AIR_O2 / (1 - AIR_O2)
    lim(fin.n2, res.n2)
    lim(fin.o2 - g * fin.n2, res.o2 - g * res.n2)
    if (fin.o2 - g * fin.n2 < -1e-9) k = -1
  }
  return k
}
const pressOf = (c: Moles, V: number, T: number, ideal: boolean) =>
  c.n <= 0 ? 0 : ideal ? (c.n * R * T) / (V / 1000) / 1e5 : pressure([c.he / c.n, c.o2 / c.n, c.n2 / c.n], c.n, V, T)

export type PlanInput = {
  V: number; Tc: number; Pf: number; fo2: number; fhe: number; Pr: number; ro2: number; rhe: number
  top: TopGas; order: 'he' | 'o2'; Tw: number; tare: number; Pmax: number; ideal: boolean
}
export type Done = { gas: GasKey; g: number }
export type Step = { gas: GasKey; mol: number; g: number; cumG: number; scale: number; P: number; fo2: number; fhe: number; more: boolean }
export type Plan = {
  fin: Moles & { z: number }; res: Moles & { z: number }; cur: Moles; add: Record<AddKey, number>; ok: boolean; neg: AddKey[]
  gDone: number; gTotal: number; steps: Step[]; mFin: number; Pw: number; sensHe: number; sensO2: number; tol: Partial<Record<GasKey, number>>
  raiseTo?: number; drift?: { fo2: number; fhe: number; P: number }; small?: boolean; keep?: number; bleedTo?: number; bleedMix?: { o2: number; he: number }
}

/** Étapes dans l'ordre demandé, le complément en dernier. */
function buildSteps(p: PlanInput, add: Record<AddKey, number>, cur: Moles, gDone: number, done: Done[], T: number) {
  const seq: AddKey[] = p.order === 'o2' ? ['o2', 'he', 'top'] : ['he', 'o2', 'top']
  const cum = { ...cur }, steps: Step[] = []
  let grams = gDone
  for (const k of seq) {
    const key: GasKey = k === 'top' ? p.top : k, G = GAS[key], n = Math.max(0, add[k])
    if (n * G.M < 0.5) continue // étape inutile (< 0,5 g, affichée 0 g)
    cum.he += n * G.x[0]; cum.o2 += n * G.x[1]; cum.n2 += n * G.x[2]; cum.n += n
    grams += n * G.M
    steps.push({ gas: key, mol: n, g: n * G.M, cumG: grams, scale: p.tare + grams, P: pressOf(cum, p.V, T, p.ideal), fo2: cum.o2 / cum.n, fhe: cum.he / cum.n, more: done.some((d) => d.gas === key) })
  }
  return { steps, gTotal: grams }
}

/** Plan complet. `done` : gaz déjà ajoutés et pesés, dans l'ordre. tare en grammes. */
export function plan(p: PlanInput, done: Done[] = []): Plan {
  const T = K(p.Tc)
  const fin = content(p.Pf, p.fo2, p.fhe, p.V, p.Tc, p.ideal), res = content(p.Pr, p.ro2, p.rhe, p.V, p.Tc, p.ideal)
  const cur: Moles = { n: res.n, he: res.he, o2: res.o2, n2: res.n2 }
  let gDone = 0
  for (const d of done) {
    const G = GAS[d.gas], n = Math.max(0, d.g) / G.M
    cur.he += n * G.x[0]; cur.o2 += n * G.x[1]; cur.n2 += n * G.x[2]; cur.n += n
    gDone += Math.max(0, d.g)
  }
  const add = additions(fin, cur, p.top), eps = 1e-6
  const neg = (['he', 'o2', 'top'] as AddKey[]).filter((k) => add[k] < -eps * Math.max(1, fin.n))
  const xf = norm(p.fo2, p.fhe)
  // Effet d'1 g d'He et d'1 g d'O2 en trop sur le mélange final (points de %)
  const sensHe = ((100 * (1 / M.he)) / fin.n) * (1 - p.fhe), sensO2 = ((100 * (1 / M.o2)) / fin.n) * (1 - p.fo2)
  const out: Plan = {
    fin, res, cur, add, ok: neg.length === 0, neg, gDone, gTotal: gDone, steps: [], mFin: mass(fin),
    Pw: p.ideal ? (p.Pf * K(p.Tw)) / T : pressure(xf, fin.n, p.V, K(p.Tw)), sensHe, sensO2, tol: { he: 1 / sensHe, o2: 1 / sensO2 },
  }
  if (out.ok) return Object.assign(out, buildSteps(p, add, cur, gDone, done, T))
  if (done.length) {
    // Dépassement : plus petite pression finale (même mélange) qui absorbe le surplus
    const g = AIR_O2 / (1 - AIR_O2)
    let s = 1
    const need = (have: number, want: number) => { if (have > 1e-9) s = want > 1e-12 ? Math.max(s, have / want) : Infinity }
    need(cur.he, fin.he)
    if (p.top === 'n2') { need(cur.o2, fin.o2); need(cur.n2, fin.n2) }
    else { need(cur.n2, fin.n2); need(cur.o2 - g * cur.n2, fin.o2 - g * fin.n2) }
    if (Number.isFinite(s)) out.raiseTo = p.ideal ? p.Pf * s : pressure(xf, fin.n * s, p.V, T)
    // Continuer sans corriger : on ajoute seulement ce qui manque
    Object.assign(out, buildSteps(p, { he: Math.max(0, add.he), o2: Math.max(0, add.o2), top: Math.max(0, add.top) }, cur, gDone, done, T))
    const last = out.steps.length ? out.steps[out.steps.length - 1] : { fo2: cur.o2 / cur.n, fhe: cur.he / cur.n, P: pressOf(cur, p.V, T, p.ideal) }
    out.drift = { fo2: last.fo2, fhe: last.fhe, P: last.P }
    out.small = Math.abs(last.fo2 - p.fo2) <= 0.005 && Math.abs(last.fhe - p.fhe) <= 0.005 && (!p.Pmax || last.P <= p.Pmax + 0.5)
  }
  const k = keepFraction(fin, cur, p.top)
  out.keep = k
  if (k >= 0 && k < 1) {
    out.bleedTo = pressOf({ n: cur.n * k, he: cur.he * k, o2: cur.o2 * k, n2: cur.n2 * k }, p.V, T, p.ideal)
    out.bleedMix = { o2: cur.o2 / cur.n, he: cur.he / cur.n }
  }
  return out
}

/** Volume de gaz détendu (m³) à 15 °C et 1,01325 bar. */
export const m3 = (n: number) => (n * R * 288.15) / 101325
/** Masse volumique respirée à une profondeur (g/L), gaz parfait (< 10 bar). */
export const densityAt = (fo2: number, fhe: number, depth: number, Tc: number) =>
  ((depth / 10 + 1) * 1e5 * (fhe * M.he + fo2 * M.o2 + (1 - fo2 - fhe) * M.n2)) / (R * K(Tc)) / 1000
export const mod = (pp: number, o2pct: number) => Math.floor((pp / (o2pct / 100) - 1) * 10)

/** Ce que donnerait vraiment un plan « gaz parfait » pesé à la lettre (null si ce plan est infaisable). */
export function idealOutcome(p: PlanInput) {
  const pi = plan({ ...p, ideal: true })
  if (!pi.ok) return null
  const res = content(p.Pr, p.ro2, p.rhe, p.V, p.Tc, false), top = Math.max(0, pi.add.top)
  const he = res.he + Math.max(0, pi.add.he)
  const o2 = res.o2 + Math.max(0, pi.add.o2) + (p.top === 'air' ? AIR_O2 * top : 0)
  const n2 = res.n2 + (p.top === 'air' ? 1 - AIR_O2 : 1) * top, n = he + o2 + n2
  return { steps: pi.steps, P: pressure([he / n, o2 / n, n2 / n], n, p.V, K(p.Tc)), fo2: o2 / n, fhe: he / n }
}

export const MIXES = [[21, 35], [18, 45], [15, 55], [12, 65], [10, 70]] as const
export const VOLUMES = [[11.1, 'S80'], [12, '12 L'], [15, '15 L'], [18, '18 L'], [24, '2×12'], [30, '2×15']] as const
export type MasseKey = 'V' | 'Pmax' | 'tare' | 'Pr' | 'ro2' | 'rhe' | 'fo2' | 'fhe' | 'Pf' | 'Tc' | 'Tw' | 'cHe' | 'cO2' | 'cTop'
/** Pesée notée : lecture de balance et lecture prévue (g), pression finale visée avant correction. */
export type LogEntry = { gas: GasKey; scale: number; plan: number; pf0?: number }
export type MasseState = Record<MasseKey, number> & { top: TopGas; order: 'he' | 'o2'; log: LogEntry[]; accept: boolean }
export const DEFAULT_STATE: MasseState = { V: 24, Pmax: 232, tare: 0, Pr: 0, ro2: 21, rhe: 0, fo2: 18, fhe: 45, Pf: 200, top: 'air', order: 'he', Tc: 20, Tw: 14, cHe: 50, cO2: 10, cTop: 0, log: [], accept: false }
export const STORAGE_KEY = 'trimix-masse-v1'
const sp = (min: number, max: number, step: number): StepSpec => ({ min, max, step, dec: 1, minDec: 0 })
export const SPECS: Record<MasseKey, StepSpec> = {
  V: sp(1, 200, 0.5), Pmax: sp(100, 350, 1), tare: { min: 0, max: 500, step: 0.1, dec: 3, minDec: 0 }, Pr: sp(0, 300, 5), ro2: sp(0, 100, 1), rhe: sp(0, 99, 1),
  fo2: sp(5, 100, 1), fhe: sp(0, 95, 1), Pf: sp(10, 300, 10), Tc: sp(-10, 45, 1), Tw: sp(-2, 40, 1), cHe: sp(0, 500, 1), cO2: sp(0, 200, 1), cTop: sp(0, 100, 0.5),
}
/** Changer le bloc, la tare ou le gaz restant invalide les pesées notées. */
export const RESET_LOG: readonly MasseKey[] = ['V', 'tare', 'Pr', 'ro2', 'rhe']

/** Pesées notées → grammes réellement ajoutés et prévus. tare en grammes. */
export function doneList(log: LogEntry[], tare: number) {
  let prev = tare
  return log.map((l) => {
    const d = { gas: l.gas, g: l.scale - prev, plan: l.plan - prev, scale: l.scale }
    prev = l.scale
    return d
  })
}
export function sanitizeState(raw: unknown): MasseState | null {
  const r = raw as Partial<MasseState> | null
  if (!r || typeof r !== 'object') return null
  const out: MasseState = { ...DEFAULT_STATE, log: [] }
  for (const k of Object.keys(SPECS) as MasseKey[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v) && v >= SPECS[k].min && v <= SPECS[k].max) out[k] = v
  }
  if (r.top === 'n2') out.top = 'n2'
  if (r.order === 'o2') out.order = 'o2'
  if (Array.isArray(r.log)) out.log = r.log.filter((l) => l && l.gas in GAS && Number.isFinite(l.scale) && Number.isFinite(l.plan)).slice(0, 20)
  if (r.accept === true) out.accept = true
  return out
}
