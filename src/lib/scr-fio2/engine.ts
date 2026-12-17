/**
 * FiO2 d'un recycleur semi-fermé à débit massique constant : logique pure, portée à l'identique du
 * modèle `scr-fio2.html`. Aucune formule, constante ni arrondi n'a été modifié.
 *
 *   FiO2 = (Qs·Fs − VO2) / (Qs − VO2)
 */
import type { StepSpec } from '@/components/tool-ui'

export const HYPOXIA = 0.16
export const LOW = 0.2
/** Débit nominal de la plus petite buse nitrox courante (Nx60). */
export const LOW_FLOW = 5.8

export const fio2 = (qs: number, fs: number, vo2: number) => (qs > vo2 ? (qs * fs - vo2) / (qs - vo2) : NaN)
/** VO2 maxi tolérée pour garder une FiO2 donnée. */
export const vo2For = (qs: number, fs: number, f: number) => (qs * (fs - f)) / (1 - f)
/** Débit mini pour garder FiO2 ≥ f à VO2 donnée. */
export const qsFor = (vo2: number, fs: number, f: number) => (fs > f ? (vo2 * (1 - f)) / (fs - f) : Infinity)
export const mod = (pp: number, f: number) => (f > 0 ? Math.max(0, Math.floor((pp / f - 1) * 10 + 1e-9)) : 0)
export const ppAt = (f: number, depth: number) => f * (depth / 10 + 1)
/** Constante de temps de la boucle (min) : volume de boucle ramené en surface ÷ débit rejeté. */
export const tau = (vloop: number, depth: number, qs: number, vo2: number) => (qs > vo2 ? (vloop * (depth / 10 + 1)) / (qs - vo2) : Infinity)
/** FiO2 après t minutes, en partant de f0 (ex. boucle rincée au gaz source). */
export const fAt = (t: number, f0: number, fss: number, tauMin: number) => fss + (f0 - fss) * Math.exp(-t / tauMin)
/** Buse sonique tant que P détendeur (absolue) ≥ 2 × P ambiante. Détendeur non compensé : P absolue = P lue en surface + 1. */
export const sonicDepth = (ipGauge: number) => Math.max(0, Math.floor(((ipGauge + 1) / 2 - 1) * 10 + 1e-9))
export const autonomy = (vol: number, p: number, res: number, qs: number) => Math.max(0, Math.floor((vol * Math.max(0, p - res)) / qs + 1e-9))

export type ScrState = { vloop: number; ip: number; fs: number; qs: number; vmin: number; vmax: number; pp: number; vol: number; p: number; res: number }
export type Level = 'ok' | 'mid' | 'low'

export function calc(s: ScrState) {
  const fs = s.fs / 100, vmin = Math.min(s.vmin, s.vmax), vmax = Math.max(s.vmin, s.vmax)
  const fHi = fio2(s.qs, fs, vmin), fLo = fio2(s.qs, fs, vmax)
  const modSrc = mod(s.pp, fs), modLoop = mod(s.pp, fHi)
  const gas = s.vol * Math.max(0, s.p - s.res)
  const o2in = s.qs * fs
  const level: Level = !(fLo >= HYPOXIA) ? 'low' : fLo < LOW ? 'mid' : 'ok'
  return {
    fs, vmin, vmax, fHi, fLo, modSrc, modLoop,
    aut: autonomy(s.vol, s.p, s.res, s.qs), gas, o2in,
    used: vmax, lost: Math.max(0, o2in - vmax),
    qsMin: qsFor(vmax, fs, LOW), qsMinHyp: qsFor(vmax, fs, HYPOXIA),
    vo2Lim: vo2For(s.qs, fs, LOW),
    tauS: tau(s.vloop, 0, s.qs, vmax), tauD: tau(s.vloop, modSrc, s.qs, vmax),
    sonic: sonicDepth(s.ip),
    level,
  }
}

/** Buses à débit constant courantes (débits fabricant mini–maxi, L/min). */
export const NOZZLES = [
  { fs: 32, min: 14.2, max: 16.9, nom: 15.6 }, { fs: 40, min: 9.4, max: 11.3, nom: 10.4 },
  { fs: 50, min: 6.55, max: 7.95, nom: 7.3 }, { fs: 60, min: 5.1, max: 6.4, nom: 5.8 },
] as const
export const EFFORTS = [[0.5, 1], [0.8, 1.5], [1, 2], [1, 2.5]] as const
export const PPS = [1.2, 1.4, 1.6] as const

export const DEFAULT_STATE: ScrState = { vloop: 10, ip: 16, fs: 50, qs: 6.55, vmin: 0.8, vmax: 1.5, pp: 1.4, vol: 4, p: 200, res: 50 }
export const STORAGE_KEY = 'scr-fio2-v1'
export const SPECS: Record<keyof ScrState, StepSpec> = {
  fs: { min: 21, max: 100, step: 1 },
  qs: { min: 1, max: 40, step: 0.05, dec: 2, minDec: 1 },
  vmin: { min: 0.25, max: 4, step: 0.05, dec: 2 },
  vmax: { min: 0.25, max: 4, step: 0.05, dec: 2 },
  pp: { min: 1, max: 1.6, step: 0.1, dec: 1 },
  vol: { min: 1, max: 30, step: 0.5, dec: 1 },
  p: { min: 10, max: 300, step: 10 },
  res: { min: 0, max: 200, step: 10 },
  vloop: { min: 2, max: 25, step: 0.5, dec: 1 },
  ip: { min: 4, max: 40, step: 0.5, dec: 1 },
}

export function sanitizeState(raw: unknown): ScrState | null {
  const r = raw as Partial<ScrState> | null
  if (!r || typeof r.qs !== 'number') return null
  const out = { ...DEFAULT_STATE }
  for (const k of Object.keys(SPECS) as (keyof ScrState)[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(SPECS[k].max, Math.max(SPECS[k].min, v))
  }
  return out
}
