import type { ReactNode } from 'react'
import Link from 'next/link'
import { bottomConsumptionLpm } from '@/lib/consommation/engine'
import { computeBlend, defaultState } from '@/lib/gas-blender/engine'
import { mod } from '@/lib/mod/engine'
import { DEFAULT_STATE, plan } from '@/lib/planif/engine'
import type { ToolId, ToolItem } from '@/lib/tools'
import type fr from '@/i18n/dictionaries/fr'

/* Quatre outils montrés avec un vrai résultat. Tous les chiffres sortent des moteurs de calcul. */
const SAC = 18
const DEPTH = 20
const O2 = 32

function Planif() {
  return (
    <svg aria-hidden viewBox="0 0 220 150" className="w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 22H216" stroke="#bfe3f7" strokeWidth="2" />
      <path d="M14 22 46 124H128L172 50H196L204 22" stroke="#1284c7" strokeWidth="6" />
      <circle cx="128" cy="124" r="10" fill="#fff" stroke="#131418" strokeWidth="5" />
    </svg>
  )
}

function Mod({ depth }: { depth: number }) {
  const y = (d: number) => 12 + d * 2.9
  return (
    <svg aria-hidden viewBox="0 0 220 150" className="w-full">
      {[0, 20, 40].map((d) => <g key={d}><path d={`M44 ${y(d)}H206`} stroke="#e5e7eb" strokeWidth="1.500" /><text x="36" y={y(d) + 6} textAnchor="end" fontSize="17" fontWeight="600" fill="#4b5563">{d}</text></g>)}
      <defs><linearGradient id="sc-eau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe3f7" /><stop offset="1" stopColor="#1284c7" /></linearGradient></defs>
      <rect x="78" y={y(0)} width="94" height={y(depth) - y(0)} fill="url(#sc-eau)" />
      <path d={`M58 ${y(depth)}H192`} stroke="#131418" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

function Conso({ ratio, labels }: { ratio: number; labels: [string, string] }) {
  const R = 52
  return (
    <svg aria-hidden viewBox="0 0 220 150" className="w-full">
      <circle cx="46" cy={120 - R / Math.sqrt(ratio)} r={R / Math.sqrt(ratio)} fill="#bfe3f7" />
      <circle cx="150" cy={120 - R} r={R} fill="#1284c7" />
      <text x="46" y="145" textAnchor="middle" fontSize="18" fontWeight="600" fill="#4b5563">{labels[0]}</text>
      <text x="150" y="145" textAnchor="middle" fontSize="18" fontWeight="600" fill="#4b5563">{labels[1]}</text>
    </svg>
  )
}

function Blender({ marks }: { marks: number[] }) {
  const top = marks[marks.length - 1]
  const y = (p: number) => 144 - (p / top) * 112
  const fills = ['#d1d5db', '#8fcdf0', '#1284c7']
  return (
    <svg aria-hidden viewBox="0 0 220 150" className="w-full">
      <clipPath id="sc-bloc"><path d="M74 56a24 24 0 0 1 24-24h16a24 24 0 0 1 24 24v76a12 12 0 0 1-12 12H86a12 12 0 0 1-12-12z" /></clipPath>
      <rect x="99" y="14" width="14" height="20" fill="#131418" /><rect x="84" y="8" width="44" height="9" rx="4.500" fill="#131418" />
      <g clipPath="url(#sc-bloc)">
        {marks.map((p, i) => <rect key={p} x="70" width="72" y={y(p)} height={y(i ? marks[i - 1] : 0) - y(p)} fill={fills[Math.min(i, 2)]} />)}
      </g>
      {marks.map((p, i) => <g key={p}><path d={`M144 ${y(p)}h12`} stroke="#131418" strokeWidth="2" strokeLinecap="round" /><text x="162" y={y(p) + (i === 0 ? 11 : i === 1 ? 3 : 6)} fontSize="19" fontWeight="700" fill="#131418">{p}</text></g>)}
    </svg>
  )
}

export default function Showcase({ t, tools, locale }: { t: (typeof fr)['site']['showcase']; tools: ToolItem[]; locale: string }) {
  const p = plan(DEFAULT_STATE)
  const depth = mod(1.4, O2)
  const bottom = bottomConsumptionLpm(SAC, DEPTH)
  const b = computeBlend(defaultState({ o2: 'O2', nx: 'Nx', airb: 'Air', comp: 'Air' }))
  const steps = b.status === 'computed' && b.chosen ? b.chosen.steps : []
  const fmt = (x: number) => new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 1 }).format(x)
  const vars: Record<string, string> = {
    vol: fmt(p.V), start: fmt(p.D), depth: fmt(p.E), dtr: fmt(p.F), o2: fmt(O2), sac: fmt(SAC), d: fmt(DEPTH),
    first: fmt(steps[0]?.gauge ?? 0), p1: fmt(b.status === 'computed' ? b.p1 : 0), p2: fmt(b.status === 'computed' ? b.p2 : 0),
  }
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k])
  const cards: { id: ToolId & keyof typeof t.items; value: string; art: ReactNode }[] = [
    { id: 'planif', value: fmt(p.H), art: <Planif /> },
    { id: 'mod', value: fmt(depth), art: <Mod depth={depth} /> },
    { id: 'consommation', value: fmt(bottom), art: <Conso ratio={bottom / SAC} labels={[t.surface, `${DEPTH} m`]} /> },
    { id: 'gas-blender', value: vars.first, art: <Blender marks={[b.status === 'computed' ? b.p1 : 0, ...steps.map((s) => Math.round(s.gauge))]} /> },
  ]
  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:gap-6">
      {cards.map((c) => {
        const x = t.items[c.id]
        const tool = tools.find((i) => i.id === c.id)!
        return (
          <li key={c.id}>
            <Link href={tool.href} className="group grid h-full grid-cols-[minmax(0,1fr)_minmax(0,38%)] items-center gap-4 rounded-2xl border border-gray-200 p-5 transition-colors hover:border-primary sm:gap-6 sm:p-8">
              <span>
                <span className="block text-[15px] font-bold text-primary-600">{tool.short}</span>
                <span className="mt-1 block text-xl font-extrabold leading-tight tracking-tight text-black transition-colors group-hover:text-primary sm:text-2xl">{x.question}</span>
                <span className="mt-4 block whitespace-nowrap text-[42px] font-extrabold leading-none tracking-tight text-black tabular-nums sm:text-[56px]">{c.value}<span className="ml-1.5 text-lg font-bold tracking-normal text-gray-600 sm:text-xl">{x.unit}</span></span>
                <span className="mt-3 block text-sm font-medium leading-snug text-gray-600">{fill(x.context)}</span>
              </span>
              {c.art}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
