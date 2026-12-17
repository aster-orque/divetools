'use client'

import type { ReactNode } from 'react'
import type { Num } from './tool-ui'

/** Couleurs des gaz (codes Orque) : O2 vert, hélium gris, air bleu, nitrox bleu nuit. */
export const GAS_COLOR = { o2: '#16a34a', he: '#9ca3af', n2: '#1284c7', air: '#1284c7', nitrox: '#0c4a6e' } as const
export const HATCH = 'repeating-linear-gradient(45deg,#9ca3af 0 2px,#e5e7eb 2px 5px)'

/** « Tx 21/35 », « Nx32 », « Air ». Valeurs en %. */
export const mixName = (N: Num, o: number, h: number, air: string) => (h > 0 ? `Tx ${N.upTo(o, 1)}/${N.upTo(h, 1)}` : Math.abs(o - 21) < 0.5 ? air : `Nx${N.upTo(o, 1)}`)

/** Barre de composition O2 / He / N2 (en %). */
export function CompBar({ o2, he, N, className = '' }: { o2: number; he: number; N: Num; className?: string }) {
  const seg: [string, number, string, string][] = [['O₂', o2, GAS_COLOR.o2, 'text-white'], ['He', he, GAS_COLOR.he, 'text-black'], ['N₂', Math.max(0, 100 - o2 - he), GAS_COLOR.n2, 'text-white']]
  return (
    <div className={`flex h-8 overflow-hidden rounded-lg text-[12.5px] font-bold tabular-nums ${className}`}>
      {seg.map(([t, v, c, cls]) => v > 0 && (
        <span key={t} className={`grid place-items-center overflow-hidden whitespace-nowrap transition-[width] duration-300 ${cls}`} style={{ width: `${v}%`, background: c }}>{v >= 12 ? `${t} ${N.upTo(v, 1)}` : v >= 8 ? N.upTo(v, 1) : ''}</span>
      ))}
    </div>
  )
}

export type TankLayer = { key: string; from: number; to: number; color: string; no?: number }
/** Bloc rempli par étapes, avec la lecture du mano après chacune. */
export function FillTank({ layers, p1, p2, N, aria, className = '' }: { layers: TankLayer[]; p1: number; p2: number; N: Num; aria: string; className?: string }) {
  const W = 124, H = 250, x = 22, w = 64, top = 36, bot = 238, h = bot - top
  const Y = (p: number) => bot - (Math.min(p, p2) / Math.max(p2, 1)) * h
  const ticks: { p: number; y: number; end: boolean }[] = []
  ;[p1, ...layers.map((l) => l.to)].forEach((p, i, all) => {
    const y = Y(p), end = i === all.length - 1
    if (p <= 0) return
    const last = ticks[ticks.length - 1]
    if (last && Math.abs(y - last.y) < 13) { if (!end) return; ticks.pop() }
    ticks.push({ p, y, end })
  })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className={`block h-auto ${className}`} fontSize="12">
      <defs>
        <clipPath id="fill-tank"><rect x={x} y={top} width={w} height={h} rx="26" /></clipPath>
        <pattern id="fill-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#e5e7eb" /><rect width="3" height="6" fill="#9ca3af" /></pattern>
      </defs>
      <g clipPath="url(#fill-tank)">
        <rect x={x} y={top} width={w} height={h} fill="#f3f4f6" />
        {p1 > 0 && <rect x={x} y={Y(p1)} width={w} height={bot - Y(p1)} fill="url(#fill-hatch)" />}
        {layers.map((l) => <rect key={l.key} x={x} y={Y(l.to)} width={w} height={Math.max(0, Y(l.from) - Y(l.to))} fill={l.color} stroke="#fff" strokeWidth="0.8" />)}
      </g>
      <rect x={x} y={top} width={w} height={h} rx="26" fill="none" stroke="#6b7280" strokeWidth="2" />
      <rect x={x + 22} y="18" width="20" height="18" fill="#6b7280" /><rect x={x + 12} y="10" width="40" height="9" rx="4" fill="#6b7280" />
      {layers.map((l) => l.no && Y(l.from) - Y(l.to) > 15 && (
        <text key={l.key} x={x + w / 2} y={(Y(l.from) + Y(l.to)) / 2 + 5} textAnchor="middle" fontSize="14" fontWeight="800" fill={l.color === GAS_COLOR.he ? '#131418' : '#fff'}>{l.no}</text>
      ))}
      {ticks.map((t) => (
        <g key={t.p}><line x1={x + w} x2={x + w + 6} y1={t.y} y2={t.y} stroke="#6b7280" /><text x={x + w + 9} y={t.y + 4} fontWeight={t.end ? 800 : 600} fill={t.end ? '#131418' : '#6b7280'}>{N.d(t.p)}</text></g>
      ))}
    </svg>
  )
}

/** Ligne d'étape : pastille, gaz, ajout, lecture du mano. */
export function StepRow({ no, color, title, sub, right, rightSub, muted = false, children }: { no: ReactNode; color: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; rightSub?: ReactNode; muted?: boolean; children?: ReactNode }) {
  return (
    <li className={`border-t border-gray-100 py-2.5 first:border-t-0 ${muted ? 'opacity-60' : ''}`}>
      <div className="flex items-center gap-3">
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[14px] font-extrabold ${color === GAS_COLOR.he || color.startsWith('repeating') || color === '#e5e7eb' ? 'text-black' : 'text-white'}`} style={{ background: color }}>{no}</span>
        <div className="min-w-0 flex-1"><b className="block text-[15px] font-bold leading-tight text-black">{title}</b>{sub && <span className="text-[13px] font-semibold tabular-nums text-gray-500">{sub}</span>}</div>
        {right && <div className="shrink-0 text-right">{rightSub && <small className="block text-[11.5px] font-medium text-gray-500">{rightSub}</small>}<b className="text-[22px] font-extrabold leading-none tabular-nums text-black">{right}</b></div>}
      </div>
      {children}
    </li>
  )
}
