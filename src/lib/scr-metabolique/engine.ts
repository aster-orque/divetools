/**
 * Consommation métabolique (VO2) déduite de la ppO2 lue en recycleur semi-fermé : logique pure, portée
 * à l'identique du modèle `scr-metabolique.html`. Aucune formule, constante ni arrondi n'a été modifié.
 *
 *   FiO2 = ppO2 lue ÷ P abs ; VO2 = Qs × (fs − FiO2) ÷ (1 − FiO2)
 */
import type { StepSpec } from '@/components/tool-ui'

export const LIM_HYPOXIE = 0.16
export const LIM_VIGILANCE = 0.2
/** Bornes repos / léger / modéré / soutenu / intense (L/min). */
export const SEUILS = [0.5, 1, 1.5, 2] as const
export type Mode = 'fixe' | 'suit'

export const pabs = (d: number) => 1 + d / 10
/** Débit réel à la profondeur : constant (détendeur à pression fixe) ou proportionnel à (P abs + 10) (détendeur Ray). */
export const qsAt = (qs: number, d: number, mode: Mode) => (mode === 'suit' ? (qs * (pabs(d) + 10)) / 11 : qs)
/** Fraction O2 de la boucle à l'équilibre pour une VO2 donnée. */
export const fio2 = (fs: number, qs: number, vo2: number) => (qs * fs - vo2) / (qs - vo2)
/** VO2 déduite de la fraction mesurée. */
export const vo2 = (fs: number, qs: number, fi: number) => (qs * (fs - fi)) / (1 - fi)
export const vo2Limite = (fs: number, qs: number, lim = LIM_HYPOXIE) => (qs * (fs - lim)) / (1 - lim)
export const etat = (fi: number, lim = LIM_HYPOXIE, vig = LIM_VIGILANCE): 'low' | 'mid' | 'ok' => (fi < lim ? 'low' : fi < Math.max(lim, vig) ? 'mid' : 'ok')
/** Niveau d'effort de 1 (repos) à 5 (intense). */
export const niveau = (v: number) => 1 + SEUILS.filter((s) => v > s + 1e-9).length
/** Temps (min) pour atteindre 95 % de l'équilibre : 3 constantes de temps. */
export const stabilisation = (vl: number, d: number, q: number, v: number) => (q > v ? (3 * vl * pabs(d)) / (q - v) : Infinity)

/** Profondeur où la boucle atteint ppMax (dichotomie, la ppO2 croît avec la profondeur). */
export function profMax(fs: number, qs: number, v: number, ppMax: number, mode: Mode, dMax = 200) {
  const pp = (d: number) => fio2(fs, qsAt(qs, d, mode), v) * pabs(d)
  if (pp(0) >= ppMax) return 0
  if (pp(dMax) < ppMax) return dMax
  let a = 0, b = dMax
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (pp(m) < ppMax) a = m; else b = m }
  return a
}

export type Releve =
  | { ok: false; err: 'vide' }
  | { ok: false; err: 'haute'; fi: number; P: number; ppMax: number }
  | { ok: false; err: 'basse'; fi: number; P: number }
  | { ok: true; fi: number; P: number; q: number; v: number; lo: number; hi: number; n: number; suspect: 'haute' | 'basse' | '' }

export function releve(fs: number, qs: number, d: number, pp: number, opt: { mode: Mode; tol?: number }): Releve {
  const P = pabs(d), q = qsAt(qs, d, opt.mode), fi = pp / P, tol = opt.tol || 0
  if (!(pp > 0)) return { ok: false, err: 'vide' }
  if (fi >= fs - 1e-9) return { ok: false, err: 'haute', fi, P, ppMax: fs * P }
  if (fi <= 0.05) return { ok: false, err: 'basse', fi, P }
  const v = vo2(fs, q, fi)
  // Fourchette liée à la précision de l'oxymètre : ppO2 + tol => VO2 plus basse
  const fiHi = Math.min(fs, (pp + tol) / P), fiLo = Math.max(0.01, (pp - tol) / P)
  return { ok: true, fi, P, q, v, lo: Math.max(0, vo2(fs, q, fiHi)), hi: vo2(fs, q, fiLo), n: niveau(v), suspect: v > 3.5 ? 'haute' : v < 0.2 ? 'basse' : '' }
}

export function bilan(vs: number[]) {
  if (!vs.length) return null
  return { n: vs.length, moy: vs.reduce((a, b) => a + b, 0) / vs.length, min: Math.min(...vs), max: Math.max(...vs) }
}

export const DEPTHS = [5, 10, 15, 20, 25, 30, 35, 40] as const
/** Buses Dolphin : plage de débit usine (L/min). */
export const PRESETS = [{ o2: 32, lo: 14.2, hi: 16.9 }, { o2: 40, lo: 9.4, hi: 11.3 }, { o2: 50, lo: 6.6, hi: 8 }, { o2: 60, lo: 5.1, hi: 6.4 }] as const

export type MetaState = { fs: number; qs: number; vl: number; tol: number; hyp: number; vig: number; mode: Mode; pp: Record<string, number> }
export const DEFAULT_STATE: MetaState = { fs: 40, qs: 10.4, vl: 10, tol: 0.05, hyp: 16, vig: 20, mode: 'fixe', pp: {} }
export const STORAGE_KEY = 'orque-scr-metabolique-v1'
export type MetaKey = 'fs' | 'qs' | 'vl' | 'tol' | 'hyp' | 'vig'
export const SPECS: Record<MetaKey, StepSpec> = {
  fs: { min: 21, max: 99, step: 1 },
  qs: { min: 2, max: 30, step: 0.1, dec: 1 },
  vl: { min: 3, max: 20, step: 1 },
  tol: { min: 0, max: 0.2, step: 0.01, dec: 2 },
  hyp: { min: 10, max: 21, step: 1 },
  vig: { min: 16, max: 25, step: 1 },
}

export function sanitizeState(raw: unknown): MetaState | null {
  const r = raw as Partial<MetaState> | null
  if (!r || !r.fs || !r.qs) return null
  const out: MetaState = { ...DEFAULT_STATE, pp: {} }
  for (const k of Object.keys(SPECS) as MetaKey[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(SPECS[k].max, Math.max(SPECS[k].min, v))
  }
  out.mode = r.mode === 'suit' ? 'suit' : 'fixe'
  for (const d of DEPTHS) { const v = r.pp?.[d]; if (typeof v === 'number' && Number.isFinite(v)) out.pp[d] = v }
  return out
}
