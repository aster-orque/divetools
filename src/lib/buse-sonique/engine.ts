/**
 * Limite de la buse sonique (recycleur semi-fermé) : logique pure, portée à l'identique du modèle
 * `buse-sonique.html`. Aucune formule, constante ni arrondi n'a été modifié.
 *
 *   k = (7 − 2x) / (5 − 2x) ; r* = (2 / (k + 1)) ^ (k / (k − 1)) ; P crit = r* × P délivrée absolue
 *   Débit au-delà : ψ(r) = √(2/(k−1) × (r^(2/k) − r^((k+1)/k))) rapporté au débit sonique.
 */
import type { StepSpec } from '@/components/tool-ui'

export type Stage = 'fix' | 'comp'
export type Ref = 'rel' | 'abs'

/** k = Cp/Cv d'un mélange : x = fraction monoatomique (0..1). */
export const gamma = (x: number) => (7 - 2 * x) / (5 - 2 * x)
export const critRatio = (k: number) => Math.pow(2 / (k + 1), k / (k - 1))
/** Fonction de débit (débit massique ∝ P0 × ψ), r = P aval / P amont. */
export function psi(k: number, r: number) {
  const rc = critRatio(k)
  if (r <= rc) return Math.pow(2 / (k + 1), (k + 1) / (2 * (k - 1)))
  if (r >= 1) return 0
  return Math.sqrt((2 / (k - 1)) * (Math.pow(r, 2 / k) - Math.pow(r, (k + 1) / k)))
}
export const flowPct = (k: number, r: number) => (100 * psi(k, r)) / psi(k, 0)

export type BuseResult = { stage: Stage; k: number; rc: number; ip?: number; pAbs: number; pc: number; zMax: number; zRule2: number; sens: number }

/**
 * stage 'fix' : 1er étage non compensé (pression absolue constante, SCR à débit massique constant).
 * stage 'comp' : 1er étage compensé (p = surpression au-dessus de l'ambiante, ref ignoré).
 */
export function compute(monoPct: number, p: number, ref: Ref, stage: Stage = 'fix'): BuseResult {
  const x = monoPct / 100, k = gamma(x), rc = critRatio(k)
  if (stage === 'comp') {
    const pc = (rc * p) / (1 - rc)
    return { stage, k, rc, ip: p, pAbs: p + 1, pc, zMax: (pc - 1) * 10, zRule2: (p - 1) * 10, sens: (10 * rc) / (1 - rc) }
  }
  const pAbs = ref === 'abs' ? p : p + 1, pc = rc * pAbs
  return { stage, k, rc, pAbs, pc, zMax: (pc - 1) * 10, zRule2: (pAbs / 2 - 1) * 10, sens: 10 * rc }
}

/** % du débit nominal (surface) à la profondeur z. */
export function flowAt(res: BuseResult, z: number) {
  const pamb = 1 + z / 10
  if (res.stage === 'comp') {
    const ip = res.ip as number, p0 = ip + pamb
    return (flowPct(res.k, pamb / p0) * p0) / (ip + 1)
  }
  return flowPct(res.k, pamb / res.pAbs)
}

export type BuseState = { mono: number; p: number; ref: Ref; stage: Stage; z: number }
export const DEFAULT_STATE: BuseState = { mono: 0, p: 15, ref: 'rel', stage: 'fix', z: 40 }
export const STORAGE_KEY = 'buse-sonique-v1'
export const SPECS: Record<'mono' | 'p' | 'z', StepSpec> = {
  mono: { min: 0, max: 100, step: 1 },
  p: { min: 2, max: 40, step: 0.5, dec: 1, minDec: 0 },
  z: { min: 0, max: 200, step: 1 },
}
export const GASES = [0, 20, 35, 50, 70, 100] as const
export const PRESSURES = [10, 12, 15, 17] as const

export function sanitizeState(raw: unknown): BuseState | null {
  const r = raw as Partial<BuseState> | null
  if (!r || typeof r.p !== 'number') return null
  const num = (k: 'mono' | 'p' | 'z') => {
    const v = r[k]
    return typeof v === 'number' && Number.isFinite(v) ? Math.min(SPECS[k].max, Math.max(SPECS[k].min, v)) : DEFAULT_STATE[k]
  }
  return { mono: num('mono'), p: num('p'), z: num('z'), ref: r.ref === 'abs' ? 'abs' : 'rel', stage: r.stage === 'comp' ? 'comp' : 'fix' }
}
