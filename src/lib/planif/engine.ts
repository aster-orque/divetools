/**
 * Planification de gaz à l'air (carrée / multi-niveaux) : logique pure, portée à l'identique du modèle
 * `planif.html`. Aucune formule, constante ni arrondi n'a été modifié ; les messages sont devenus des
 * codes traduits dans les dictionnaires.
 */
import type { StepSpec } from '@/components/tool-ui'

const EPS = 1e-9
/** ARRONDI.SUP(x ; -1) */
export const ceil10 = (x: number) => Math.ceil(x / 10 - EPS) * 10
/** ARRONDI.INF(x ; 0) */
export const floor0 = (x: number) => Math.floor(x + EPS)

/** Conso équivalente (bar/min) fixée par la règle selon le volume du bloc. */
export const CEQ: Record<number, number> = { 12: 4, 15: 3, 18: 2.5, 20: 2.5, 24: 2 }
/** Autres volumes : ≈ 48 L/min en surface, arrondi au 0,5 bar/min supérieur. */
export const ceqOf = (V: number) => CEQ[V] || Math.ceil((48 / V) * 2 - EPS) / 2
export const isRule = (V: number) => !!CEQ[V]

export const MONO = [10, 12, 15, 18] as const
export const TWINS = [{ v: 14, n: '2×7' }, { v: 20, n: '2×10' }, { v: 24, n: '2×12' }] as const
export const DTRS = [0, 5, 10, 15, 20] as const

export type DiveType = 'carree' | 'multi'
export type AlertCode = 'noGasSquare' | 'noGasMulti' | 'shortBottom' | 'multiUnder' | 'noStopGas' | 'reserveUp' | 'shallow' | 'extrapolated' | 'dtrZero'
export type Level = 'ok' | 'mid' | 'low'
export type PlanInput = { type: DiveType; V: number; D: number; E: number; F: number }

export function plan(p: PlanInput) {
  const C = ceqOf(p.V), asc = C * p.F
  const G = asc <= 50 ? 50 : asc // réserve
  // Décollage d'une plongée carrée (sert aussi de contrôle en multi-niveaux)
  const Hc = ceil10(G + asc + 1)
  const square = p.type === 'carree'
  const shallow = p.E <= 12
  const H = square ? Hc : ceil10((p.D * 2) / 3)
  const I = square ? p.F : floor0((p.F * 2) / 3)
  const Jraw = square ? (shallow ? H : H - (p.E / 10 - 1) * C) : ceil10(p.D / 2)
  const J = square ? Math.round(Jraw) : Jraw
  const fond = p.D - H
  const alerts: { tone: Level; code: AlertCode }[] = []
  const add = (tone: Level, code: AlertCode) => alerts.push({ tone, code })
  if (H >= p.D) add('low', square ? 'noGasSquare' : 'noGasMulti')
  else if (square && fond < 30) add('mid', 'shortBottom')
  if (!square && H < Hc) add('mid', 'multiUnder')
  if (J <= G && H < p.D) add('low', 'noStopGas')
  if (G > 50) add('ok', 'reserveUp')
  if (square && shallow) add('ok', 'shallow')
  if (!isRule(p.V)) add('ok', 'extrapolated')
  if (!square && p.F > 0 && I === 0) add('mid', 'dtrZero')
  const level: Level = alerts.some((a) => a.tone === 'low') ? 'low' : alerts.some((a) => a.tone === 'mid') ? 'mid' : 'ok'
  return { ...p, C, asc, G, Hc, H, I, J, Jraw, shallow, fond, alerts, level }
}
export type Plan = ReturnType<typeof plan>

// ── Tableaux repères ──
export const TABLE_DTR = [0, 3, 5, 8, 10, 12, 15, 18, 20, 25, 30]
export const TABLE_DEPTH = [15, 20, 25, 30, 35, 40, 45, 50, 55, 60]
export const TABLE_VOL = [10, 12, 15, 18, 20, 24]
export const TABLE_START = [150, 170, 180, 200, 210, 220, 230, 250, 300]
export const withValue = (list: readonly number[], v: number) => [...new Set([...list, v])].sort((a, b) => a - b)

export type Tab = 'plan' | 'deroule' | 'reperes' | 'comprendre'
export const TABS: readonly Tab[] = ['plan', 'deroule', 'reperes', 'comprendre']
export type PlanKey = 'V' | 'D' | 'E' | 'F'
export type PlanState = PlanInput & { tab: Tab }
export const DEFAULT_STATE: PlanState = { type: 'carree', V: 15, D: 200, E: 40, F: 10, tab: 'plan' }
export const STORAGE_KEY = 'planif-v1'
export const SPECS: Record<PlanKey, StepSpec> = {
  V: { min: 4, max: 40, step: 0.5, dec: 1, minDec: 0 },
  D: { min: 50, max: 300, step: 10 },
  E: { min: 6, max: 60, step: 1 },
  F: { min: 0, max: 60, step: 1 },
}
export function sanitizeState(raw: unknown): PlanState | null {
  const r = raw as Partial<PlanState> | null
  if (!r || typeof r !== 'object') return null
  const out: PlanState = { ...DEFAULT_STATE }
  for (const k of Object.keys(SPECS) as PlanKey[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v) && v >= SPECS[k].min && v <= SPECS[k].max) out[k] = v
  }
  if (r.type === 'multi') out.type = 'multi'
  if (r.tab && TABS.includes(r.tab)) out.tab = r.tab
  return out
}
