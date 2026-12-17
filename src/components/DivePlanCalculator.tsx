'use client'

import { useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type fr from '@/i18n/dictionaries/fr'
import {
  CEQ, DEFAULT_STATE, DTRS, MONO, SPECS, STORAGE_KEY, TABLE_DEPTH, TABLE_DTR, TABLE_START, TABLE_VOL, TABS, TWINS, ceqOf, floor0, isRule, plan, sanitizeState, withValue,
} from '@/lib/planif/engine'
import type { DiveType, Level, Plan, PlanKey, PlanState } from '@/lib/planif/engine'
import {
  Bullets, COL, Card, Choice, CopyShare, Formula, HowCard, LVL_BOX, LVL_TXT, MobileBar, Rich, SectionHead, Stepper, SubLabel, T, TWO_COLS, Tile, U,
  copyText, fill, makeNum, makeStepper, secondaryBtn, usePersistentState, useToast,
} from './tool-ui'

type Labels = typeof fr.planif
type Zone = 'z1' | 'z2' | 'z3' | 'z4'
/** Fond, remontée, zone des 12 m, réserve. */
const Z: Record<Zone, string> = { z1: '#0c4a6e', z2: '#1284c7', z3: '#7dd3fc', z4: '#dc2626' }
/** Textes posés sur la couleur de zone ou écrits dans cette couleur. */
const ZTXT: Record<Zone, string> = { z1: '#0c4a6e', z2: '#0f6fa8', z3: '#0369a1', z4: '#b91c1c' }
const SHAPE: Record<DiveType, string> = { carree: 'M4 4 L22 32 H86 L104 12 H116 L118 4', multi: 'M4 4 L18 32 H44 L50 22 H72 L78 14 H104 L118 4' }

// ── Manomètre ──
const A0 = Math.PI * 0.75, SPAN = Math.PI * 1.5
const r2 = (x: number) => Math.round(x * 100) / 100
const polar = (a: number, r: number): [number, number] => [r2(100 + r * Math.cos(a)), r2(98 + r * Math.sin(a))]
const arc = (v0: number, v1: number, max: number, r: number) => {
  const a0 = A0 + (SPAN * v0) / max, a1 = A0 + (SPAN * v1) / max, [x0, y0] = polar(a0, r), [x1, y1] = polar(a1, r)
  return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`
}
const bounds = (r: Plan) => {
  const top = r.D, H = Math.min(r.H, top), J = Math.min(Math.max(r.J, 0), H), G = Math.min(r.G, J)
  return { top, H, J, G }
}
function PressureGauge({ r, L }: { r: Plan; L: Labels['gauge'] }) {
  const max = Math.max(300, r.D), { top, H, J, G } = bounds(r)
  const segs = ([[0, G, 'z4'], [G, J, 'z3'], [J, H, 'z2'], [H, top, 'z1']] as [number, number, Zone][]).filter((s) => s[1] - s[0] > 0.5)
  const ticks: number[] = []
  for (let v = 0; v <= max; v += 50) ticks.push(v)
  const [nx, ny] = polar(A0 + (SPAN * H) / max, 56)
  return (
    <svg viewBox="0 0 200 186" role="img" aria-label={L.aria} className="mx-auto block h-auto w-full max-w-[250px]" fill="#6b7280" fontWeight="500">
      <path d={arc(0, max, max, 64)} stroke="#e5e7eb" strokeWidth="14" fill="none" />
      {segs.map(([a, b, c]) => <path key={c} d={arc(a, b, max, 64)} stroke={Z[c]} strokeWidth="14" fill="none" />)}
      {[H, J, G].filter((v, i, l) => v > 0 && v < top && l.indexOf(v) === i).map((v) => {
        const a = A0 + (SPAN * v) / max, [x0, y0] = polar(a, 55), [x1, y1] = polar(a, 72)
        return <line key={v} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#fff" strokeWidth="2.5" />
      })}
      {ticks.map((v) => {
        const a = A0 + (SPAN * v) / max, [x0, y0] = polar(a, 73), [x1, y1] = polar(a, 79), [tx, ty] = polar(a, 90)
        return <g key={v}><line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#9ca3af" strokeWidth="1.5" /><text x={tx} y={ty + 3.5} textAnchor="middle" fontSize="9.5">{v}</text></g>
      })}
      <line x1="100" y1="98" x2={nx} y2={ny} stroke="#131418" strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="98" r="5" fill="#131418" />
      <text x="100" y="134" textAnchor="middle" fontSize="11">{L.leave}</text>
      <text x="100" y="162" textAnchor="middle" fontSize="30" fontWeight="800" fill="#131418">{r.H}</text>
      <text x="100" y="178" textAnchor="middle" fontSize="11">bar</text>
    </svg>
  )
}

// ── Profil schématique (profondeur à l'échelle, pas le temps) ──
function DiveProfile({ r, L, nf }: { r: Plan; L: Labels['prof']; nf: (v: number, d?: number) => string }) {
  const W = 360, X0 = 46, XE = 340, top = 40, bot = 184, { E, shallow } = r, maxD = Math.max(E, 14), sq = r.type === 'carree'
  const y = (d: number) => r2(top + (Math.min(d, maxD) / maxD) * (bot - top))
  const yE = y(E), y12 = y(Math.min(12, E)), y6 = y(Math.min(6, E)), y3 = y(Math.min(3, E))
  const xT = sq ? 190 : 128, xA = shallow ? xT : sq ? 246 : 220
  const L1 = E - (E - 12) / 3, L2 = E - (2 * (E - 12)) / 3
  type Pt = [number, number]
  const segs: [Zone, Pt[]][] = sq ? [
    ['z1', [[X0, top], [76, yE], [xT, yE]]],
    ['z2', [[xT, yE], [xA, y12]]],
    ['z3', [[xA, y12], [xA + 18, y6], [xA + 40, y6], [xA + 46, y3], [XE - 12, y3], [XE, top]]],
  ] : [
    ['z1', [[X0, top], [68, yE], [xT, yE]]],
    ['z2', shallow ? [[xT, yE]] : [[xT, yE], [142, y(L1)], [164, y(L1)], [176, y(L2)], [202, y(L2)], [xA, y12]]],
    ['z3', [[xA, y12], [xA + 20, y6], [xA + 50, y6], [xA + 58, y3], [XE - 12, y3], [XE, top]]],
  ]
  const names = sq ? L.phSquare : L.phMulti
  const phases = ([[X0, xT, names[0], 'z1'], [xT, xA, names[1], 'z2'], [xA, XE, names[2], 'z3']] as [number, number, string, Zone][]).filter((p) => p[1] - p[0] > 1)
  const pathOf = (p: Pt[]) => `M${p.map((q) => q.join(' ')).join(' L')}`
  const marks: [number, string][] = [[0, '0 m'], ...(E - 12 >= 4 ? [[12, '12 m'] as [number, string]] : []), [E, `${E} m`]]
  const bubble = (px: number, py: number, title: string, value: string, col: Zone, up: boolean) => {
    const w = Math.max(title.length * 5.9, value.length * 7.4) + 18, h = 36
    const bx = Math.max(X0 + 2, Math.min(W - w - 2, up ? px - w + 16 : px + 8)), by = Math.max(top + 4, up ? py - h - 14 : py + 12)
    return (
      <g>
        <line x1={px} y1={py} x2={px} y2={up ? by + h : by} stroke={Z[col]} strokeWidth="1.5" />
        <rect x={bx} y={by} width={w} height={h} rx="9" fill="#fff" stroke={Z[col]} strokeWidth="1.5" />
        <text x={bx + 9} y={by + 14} fontSize="10">{title}</text>
        <text x={bx + 9} y={by + 29} fontSize="12.5" fontWeight="700" fill="#131418">{value}</text>
      </g>
    )
  }
  const dot = (px: number, py: number, c: Zone) => <circle cx={px} cy={py} r="6" fill={Z[c]} stroke="#fff" strokeWidth="2.5" />
  const rb = bot + 34, rh = 12
  const ribbon = ([[X0, xT, 'z1'], [xT, xA, 'z2'], [xA, XE, 'z3'], [XE, W - 4, 'z4']] as [number, number, Zone][]).filter((s) => s[1] - s[0] > 1)
  const ticks: [number, string, 'start' | 'middle' | 'end'][] = [[X0, `${r.D}`, 'start'], [xT, `${r.H}`, 'middle'], ...(shallow ? [] : [[xA, `${sq ? '≈' : '≥'}${nf(r.J)}`, 'middle'] as [number, string, 'middle']]), [W - 4, `≥${nf(r.G)} ${L.reserve}`, 'end']]
  return (
    <svg viewBox={`0 0 ${W} ${rb + rh + 22}`} role="img" aria-label={L.aria} className="mx-auto block h-auto w-full max-w-[580px]" fill="#6b7280" fontWeight="500">
      <defs><linearGradient id="planif-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" stopOpacity=".28" /><stop offset="1" stopColor="#1284c7" stopOpacity=".32" /></linearGradient></defs>
      <rect x={X0} y={top} width={XE - X0} height={bot - top + 6} rx="4" fill="url(#planif-water)" />
      {phases.slice(1).map(([a]) => <line key={a} x1={a} x2={a} y1={top} y2={bot + 6} stroke="#6b7280" strokeOpacity=".5" strokeDasharray="2 3" />)}
      {marks.map(([d, t]) => <g key={t}><line x1={X0} x2={XE} y1={y(d)} y2={y(d)} stroke="#e5e7eb" /><text x={X0 - 6} y={y(d) + 3.5} textAnchor="end" fontSize="10">{t}</text></g>)}
      {!shallow && <line x1={X0} x2={XE} y1={y12} y2={y12} stroke={Z.z2} strokeWidth="1.5" strokeDasharray="5 4" />}
      <line x1={X0} x2={XE} y1={top} y2={top} stroke={Z.z2} strokeWidth="2.5" />
      <path d={pathOf(segs.flatMap((s) => s[1]))} fill="none" stroke="#fff" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
      {segs.filter((s) => s[1].length > 1).map(([k, p]) => <path key={k} d={pathOf(p)} fill="none" stroke={Z[k]} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />)}
      <text x={X0} y={top - 12} fontSize="11">{L.start} <tspan fontWeight="700" fill="#131418">{r.D} bar</tspan></text>
      <text x={XE} y={top - 12} textAnchor="end" fontSize="11">{L.surface} <tspan fontWeight="700" fill="#131418">≥ {nf(r.G, 1)} bar</tspan></text>
      {dot(X0, top, 'z1')}{dot(XE, top, 'z4')}
      {!shallow && bubble(xA, y12, L.zone, `${sq ? '≈' : '≥'} ${nf(r.J)} bar`, 'z3', false)}
      {bubble(xT, yE, sq ? L.leaveSquare : L.leaveMulti, fill(L.leaveV, { p: r.H, t: r.I }), 'z2', true)}
      {dot(xT, yE, 'z2')}{!shallow && dot(xA, y12, 'z3')}
      {phases.map(([a, b, t, k]) => <text key={k} x={(a + b) / 2} y={bot + 21} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={ZTXT[k]}>{t}</text>)}
      <text x="4" y={rb + 10} fontSize="10" fontWeight="700">{L.gauge}</text>
      {ribbon.map(([a, b, k]) => <rect key={k} x={a} y={rb} width={b - a} height={rh} fill={Z[k]} />)}
      {ticks.map(([x, t, a]) => (
        <g key={a + x}>{a === 'middle' && <line x1={x} x2={x} y1={rb - 3} y2={rb + rh + 3} stroke="#131418" strokeWidth="2" />}<text x={x} y={rb + rh + 15} textAnchor={a} fontSize="11.5" fontWeight="700" fill="#131418">{t}</text></g>
      ))}
    </svg>
  )
}

/** Case de tableau cliquable : applique les réglages. */
function Cell({ children, sel, tint, bad, onClick, aria }: { children: ReactNode; sel: boolean; tint?: string; bad?: boolean; onClick: () => void; aria: string }) {
  return (
    <td className="p-0.5">
      <button type="button" onClick={onClick} aria-label={aria} aria-pressed={sel} style={bad ? undefined : { background: tint }}
        className={`block min-h-9 w-full rounded-lg px-0.5 text-center text-[13px] font-bold tabular-nums transition-transform active:scale-95 ${bad ? 'bg-red-50 text-red-700' : 'text-black'} ${sel ? 'outline outline-2 outline-offset-[-1px] outline-black' : 'hover:outline hover:outline-1 hover:outline-primary'}`}>
        {children}
      </button>
    </td>
  )
}
const tint = (rgb: string, a: number) => `rgba(${rgb},${r2(a)})`
const BLUE = '18,132,199', AMBER = '245,158,11'

export default function DivePlanCalculator({ labels: L }: { labels: Labels }) {
  const [s, setS] = usePersistentState<PlanState>(STORAGE_KEY, DEFAULT_STATE, sanitizeState)
  const [ceqHelp, setCeqHelp] = useState(false)
  const N = useMemo(() => makeNum(L.numberLocale), [L.numberLocale])
  // Comme le modèle : décimales seulement si utiles
  const nf = (v: number, d = 0) => N.upTo(Number.isFinite(v) ? v : 0, d)
  const { say, node: toast } = useToast(true)
  const resRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const stp = makeStepper<PlanState, PlanKey>(s, setS, SPECS, N, L.stepper)

  const r = plan(s), sq = s.type === 'carree', typeName = L.types[s.type].n
  const go = (tab: PlanState['tab']) => { setS((p) => ({ ...p, tab })); topRef.current?.scrollIntoView({ block: 'start' }) }
  const apply = (patch: Partial<PlanState>, msg: string) => { setS((p) => ({ ...p, ...patch })); say(msg) }
  const vars = { H: r.H, Hc: r.Hc, D: s.D, E: s.E, F: s.F, V: nf(s.V, 1), C: nf(r.C, 1), J: nf(r.J), G: nf(r.G, 1), asc: nf(r.asc, 1), fond: Math.max(0, r.fond), I: r.I }

  const zones = (() => {
    const { top, H, J, G } = bounds(r), a = sq ? L.zones.square : L.zones.multi
    const rg = (x: number, y: number) => `${nf(x, 1)} → ${nf(y, 1)}`
    return [
      { z: 'z1' as Zone, ...a[0], rg: rg(top, H), v: top - H },
      { z: 'z2' as Zone, ...a[1], d: sq && r.shallow ? L.zones.already : a[1].d, rg: rg(H, Math.round(J)), v: H - J },
      { z: 'z3' as Zone, ...a[2], rg: rg(Math.round(J), G), v: J - G },
      { z: 'z4' as Zone, ...a[3], rg: rg(G, 0), v: G },
    ]
  })()

  const slate: [string, string][] = [
    [sq ? L.slate.leave : L.slate.leaveMulti, fill(L.slate.leaveV, vars)],
    [L.slate.zone, `${sq ? '≈' : '≥'} ${nf(r.J)} bar`],
    [L.slate.surface, `≥ ${nf(r.G, 1)} bar`],
  ]
  const slateHead = fill(L.slate.head, { t: typeName, ...vars })
  const slateText = () => [fill(L.slate.copyHead, { t: typeName, ...vars }), ...slate.map(([k, v]) => `${k} : ${v}`), L.slate.first].join('\n')

  const steps = (sq ? L.steps.square : L.steps.multi).map((x, i) => ({ ...x, p: sq && i === 3 && r.shallow ? L.steps.already : x.p }))
  const stepZone: Zone[] = sq ? ['z1', 'z1', 'z2', 'z3', 'z4'] : ['z1', 'z1', 'z2', 'z2', 'z3', 'z4']

  // ── Repères ──
  const vols = withValue(TABLE_VOL, s.V), dtrs = withValue(TABLE_DTR, s.F), depths = withValue(TABLE_DEPTH, s.E).filter((d) => d > 12), starts = withValue(TABLE_START, s.D)
  const sqPlan = plan({ ...s, type: 'carree' }), muPlan = plan({ ...s, type: 'multi' })
  const th = (on: boolean) => `px-1 py-1.5 text-[12px] font-semibold tabular-nums whitespace-nowrap ${on ? 'text-primary-600 font-extrabold' : 'text-gray-500'}`
  const volHead = (first: string, sub: boolean) => (
    <thead><tr><th className={`${th(false)} w-12 text-left`}>{first}{sub && <small className="block text-[10.5px] font-medium leading-tight">b/min</small>}</th>{vols.map((v) => <th key={v} className={th(v === s.V)}>{nf(v, 1)} L{sub && <small className="block text-[10.5px] font-medium leading-tight">{nf(ceqOf(v), 1)}</small>}</th>)}</tr></thead>
  )
  const note = (n: { h: string; p: string }[], v: Record<string, string | number>) => (
    <div className="mt-3 space-y-2 rounded-xl bg-gray-50 px-3 py-3">
      {n.map((x) => <div key={x.h}><b className="block text-[13px] font-bold text-black">{x.h}</b><p className="text-[13px] font-medium leading-relaxed text-gray-600"><Rich text={fill(x.p, v)} /></p></div>)}
    </div>
  )
  const tableCls = 'w-full min-w-[300px] table-fixed border-collapse'

  const intro = (t: string, p: string) => (
    <div className="rounded-2xl bg-primary-50 px-4 py-3.5 sm:px-5"><b className="text-[15px] font-bold text-black">{t}</b><p className="mt-1 text-[13.5px] font-medium leading-relaxed text-gray-700"><Rich text={p} /></p></div>
  )
  const toneBox = (t: Level) => LVL_BOX[t]

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div role="tablist" aria-label={L.title} className="mb-4 flex gap-1 rounded-2xl border border-gray-200 bg-gray-50 p-1 sm:mx-auto sm:max-w-2xl">
        {TABS.map((t) => (
          <button key={t} role="tab" type="button" aria-selected={s.tab === t} onClick={() => setS((p) => ({ ...p, tab: t }))}
            className={`relative min-h-11 flex-auto rounded-xl px-1 text-[12.5px] sm:flex-1 font-bold transition-colors duration-200 sm:text-sm ${s.tab === t ? 'bg-primary text-white shadow-soft' : 'text-gray-600 hover:text-black'}`}>
            {L.tabs[t]}{t === 'plan' && r.level === 'low' && <span aria-hidden className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-600 ring-2 ring-white" />}
          </button>
        ))}
      </div>

      {s.tab === 'plan' && (
        <div className={TWO_COLS}>
          <div className={COL}>
            <Card>
              <SectionHead no={1} title={L.s1.title} className="mb-3" />
              <div className="grid grid-cols-2 gap-2">
                {(['carree', 'multi'] as const).map((t) => (
                  <button key={t} type="button" aria-pressed={s.type === t} onClick={() => setS((p) => ({ ...p, type: t }))}
                    className={`rounded-xl border px-3 py-3 text-left transition-all duration-200 active:scale-[0.98] ${s.type === t ? 'border-primary bg-primary-50 ring-1 ring-primary' : 'border-gray-200 bg-white hover:border-primary'}`}>
                    <svg viewBox="0 0 122 38" fill="none" stroke={s.type === t ? '#1284c7' : '#9ca3af'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mb-2 h-9 w-full" aria-hidden><path d={SHAPE[t]} /></svg>
                    <b className="block text-[14.5px] font-bold text-black">{L.types[t].n}</b>
                    <span className="block text-xs font-medium leading-snug text-gray-500">{L.types[t].d}</span>
                  </button>
                ))}
              </div>
            </Card>

            <Card>
              <SectionHead no={2} title={L.s2.title} className="mb-2" />
              <SubLabel first>{L.s2.mono}</SubLabel>
              <div className="grid grid-cols-4 gap-1.5">
                {MONO.map((v) => <Choice key={v} on={s.V === v} onClick={() => setS((p) => ({ ...p, V: v }))} className="py-1.5 leading-tight">{v} L<small className="block text-[11px] font-medium opacity-80">{nf(ceqOf(v), 1)} b/min</small></Choice>)}
              </div>
              <SubLabel>{L.s2.twin}</SubLabel>
              <div className="grid grid-cols-3 gap-1.5">
                {TWINS.map(({ v, n }) => <Choice key={v} on={s.V === v} onClick={() => setS((p) => ({ ...p, V: v }))} className="py-1.5 leading-tight">{n}<small className="block text-[11px] font-medium opacity-80">{v} L · {nf(ceqOf(v), 1)} b/min</small></Choice>)}
              </div>
              <div className="mt-2"><Stepper label={L.s2.other} sub={L.s2.otherSub} unit="L" ariaLabel={L.s2.otherAria} {...stp('V')} /></div>
              <div className="mt-2 flex items-center justify-between gap-3 px-1 text-[13px] font-semibold text-gray-600">
                <span className="flex items-center">{L.s2.ceq}
                  <button type="button" aria-expanded={ceqHelp} aria-label={L.help} onClick={() => setCeqHelp((v) => !v)} className="grid h-10 w-10 place-items-center"><i className="grid h-5 w-5 place-items-center rounded-full border border-gray-300 text-[11px] font-bold not-italic text-gray-500">?</i></button>
                </span>
                <span className="whitespace-nowrap"><b className="text-[16px] font-extrabold tabular-nums text-black">{nf(r.C, 1)} bar/min</b>
                  <em className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold not-italic ${isRule(s.V) ? 'bg-primary-50 text-primary-600' : 'bg-amber-50 text-amber-700'}`}>{isRule(s.V) ? L.s2.rule : L.s2.extra}</em></span>
              </div>
              {ceqHelp && <p className={`mt-1 rounded-xl bg-gray-50 px-3 py-2.5 ${T.help}`}>{L.s2.ceqHelp}</p>}
            </Card>

            <Card className="lg:flex-1">
              <SectionHead no={3} title={L.s3.title} className="mb-3" />
              <div className="flex flex-col gap-2">
                <Stepper label={L.s3.D} sub={L.s3.DSub} unit="bar" ariaLabel={L.s3.D} {...stp('D')} />
                <Stepper label={L.s3.E} sub={L.s3.ESub} unit="m" ariaLabel={L.s3.E} {...stp('E')} />
                <Stepper label={L.s3.F} sub={L.s3.FSub} unit="min" ariaLabel={L.s3.F} {...stp('F')} />
                <div className="grid grid-cols-5 gap-1.5">{DTRS.map((v) => <Choice key={v} on={s.F === v} onClick={() => setS((p) => ({ ...p, F: v }))}>{v} min</Choice>)}</div>
              </div>
            </Card>
          </div>

          <div className={COL}>
            <div ref={resRef} className="scroll-mt-24">
              <Card aria-live="polite" className={`border-l-[6px] ${r.level === 'low' ? 'border-l-red-600' : r.level === 'mid' ? 'border-l-amber-500' : 'border-l-primary'}`}>
                <p className={`text-[13px] font-bold ${LVL_TXT[r.level]}`}>{L.r.kick[r.level]} · {typeName}</p>
                <div className="mt-1 flex items-end gap-4">
                  <div><small className="block text-[12.5px] font-semibold text-gray-500">{L.r.leave}</small><p className="text-[44px] font-extrabold leading-[1.05] tabular-nums text-black">{r.H}<U>bar</U></p></div>
                  <span className="pb-2 text-[13px] font-semibold text-gray-400">{L.r.or}</span>
                  <div><small className="block text-[12.5px] font-semibold text-gray-500">{L.r.dtr}</small><p className="text-[44px] font-extrabold leading-[1.05] tabular-nums text-black">{r.I}<U>min</U></p></div>
                </div>
                <p className={`mt-1.5 ${T.help}`}>{sq ? L.r.firstSquare : L.r.firstMulti}</p>
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <Tile label={sq ? L.r.bottom : L.r.deep} value={<>{Math.max(0, r.fond)}<U>bar</U></>} />
                  <Tile label={L.r.zone} value={r.H >= s.D ? '—' : <>{sq ? '≈ ' : ''}{nf(r.J)}<U>bar</U></>} sub={sq ? L.r.est : L.r.min} />
                  <Tile label={L.r.reserve} value={<>{nf(r.G, 1)}<U>bar</U></>} sub={r.G > 50 ? L.r.up : L.r.base} />
                </div>
                {r.alerts.map((a) => <div key={a.code} className={`mt-2.5 rounded-xl border-l-[5px] px-3 py-2.5 text-[13px] font-medium leading-snug text-gray-700 ${toneBox(a.tone)}`}>{fill(L.alerts[a.code], vars)}</div>)}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => go('deroule')} className="min-h-12 rounded-xl bg-primary px-2 text-[14px] font-semibold text-white transition-transform active:scale-[0.97]">{L.r.see}</button>
                  <button type="button" onClick={() => copyText(slateText(), say, L.copied, L.copyFail)} className={secondaryBtn}>{L.copy}</button>
                </div>
              </Card>
            </div>

            <Card className="lg:flex lg:flex-1 lg:flex-col">
              <SectionHead title={L.gauge.title} className="mb-2" />
              <PressureGauge r={r} L={L.gauge} />
              <div className="mt-2 flex flex-col lg:flex-1 lg:justify-evenly">
                {zones.map((z) => (
                  <div key={z.z} className="flex items-start gap-2.5 border-t border-gray-100 py-2 first:border-t-0">
                    <i className="mt-1 h-3.5 w-3.5 shrink-0 rounded" style={{ background: Z[z.z] }} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3"><b className="text-[13.5px] font-bold text-black">{z.t}</b><span className="text-[13px] font-bold tabular-nums text-gray-700">{z.rg} bar</span></div>
                      <p className={T.small}>{z.v > 0 ? `${nf(z.v, 1)} bar · ` : ''}{z.d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {s.tab === 'deroule' && (
        <div className="space-y-3">
          <Card>
            <SectionHead title={fill(L.prof.title, { t: typeName.toLowerCase(), ...vars })} className="mb-3" />
            <DiveProfile r={r} L={L.prof} nf={nf} />
            <p className={`mx-auto mt-2 max-w-[580px] ${T.small}`}>{L.prof.note}</p>
          </Card>
          <div className="grid gap-3 lg:grid-cols-2 lg:gap-x-7">
            <Card>
              <SectionHead title={L.steps.title} className="mb-4" />
              <ol>
                {steps.map((x, i) => (
                  <li key={x.t} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < steps.length - 1 && <i aria-hidden className="absolute bottom-0 left-[13px] top-7 w-0.5 bg-gray-200" />}
                    <span className={`relative grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${stepZone[i] === 'z3' ? 'text-black' : 'text-white'}`} style={{ background: Z[stepZone[i]] }}>{i + 1}</span>
                    <div className="min-w-0">
                      <b className="text-[14.5px] font-bold text-black">{x.t}</b>
                      <p className="text-[13px] font-medium leading-relaxed text-gray-600">{fill(x.p, vars)}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">{x.c.map((c) => <span key={c} className="rounded-full bg-primary-50 px-2.5 py-1 text-[12px] font-bold tabular-nums text-primary-600">{fill(c, vars)}</span>)}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
            <Card className="lg:flex lg:flex-col">
              <SectionHead title={L.slate.title} help={L.slate.help} className="mb-3" />
              <div className="rounded-xl border-2 border-gray-300 bg-gray-50 px-4 py-4 lg:flex lg:flex-1 lg:flex-col lg:justify-evenly">
                <p className="border-b border-gray-300 pb-2 text-[13px] font-semibold text-gray-600">{slateHead}</p>
                {slate.map(([k, v]) => (
                  <div key={k} className="border-b border-dashed border-gray-300 py-2.5 last:border-b-0"><span className="block text-[12.5px] font-semibold text-gray-500">{k}</span><b className="text-[22px] font-extrabold leading-tight tabular-nums text-black lg:text-[28px]">{v}</b></div>
                ))}
              </div>
              <CopyShare className="mt-3" text={slateText} title={L.slate.title} say={say} labels={L} />
            </Card>
          </div>
        </div>
      )}

      {s.tab === 'reperes' && (
        <div className="space-y-3">
          {intro(L.ref.introT, L.ref.introP)}
          <div className="grid gap-3 lg:grid-cols-2 lg:gap-x-7">
            <Card>
              <SectionHead title={L.ref.t1} help={fill(L.ref.t1Sub, vars)} className="mb-2" />
              <div className="overflow-x-auto pb-1"><table className={tableCls}>{volHead(L.ref.dtr, true)}<tbody>
                {dtrs.map((f) => <tr key={f}><th className={`${th(f === s.F)} text-left`}>{f} min</th>{vols.map((v) => {
                  const q = plan({ ...s, type: 'carree', V: v, F: f }), left = s.D - q.H, k = Math.min(1, left / Math.max(1, s.D * 0.5))
                  return <Cell key={v} sel={sq && v === s.V && f === s.F} bad={left <= 0} tint={tint(k > 0.35 ? BLUE : AMBER, 0.14 + k * 0.4)} aria={`${nf(v, 1)} L, ${f} min : ${q.H} bar`}
                    onClick={() => apply({ type: 'carree', V: v, F: f }, fill(L.ref.applied, { x: `${L.types.carree.n} · ${nf(v, 1)} L · ${L.ref.dtr} ${f} min` }))}>{q.H}</Cell>
                })}</tr>)}
              </tbody></table></div>
              <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium text-gray-500">
                {([[tint(BLUE, 0.45), L.ref.k1], [tint(AMBER, 0.35), L.ref.k2], ['#fecaca', L.ref.k3]] as const).map(([c, t]) => <span key={t}><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-[-1px]" style={{ background: c }} />{t}</span>)}
              </div>
              {note(L.ref.n1, { ...vars, H: sqPlan.H, f: Math.max(0, sqPlan.fond) })}
            </Card>
            <Card>
              <SectionHead title={L.ref.t4} help={fill(L.ref.t4Sub, vars)} className="mb-2" />
              <div className="overflow-x-auto pb-1"><table className={tableCls}>{volHead(L.ref.depth, false)}<tbody>
                {depths.map((d) => <tr key={d}><th className={`${th(d === s.E)} text-left`}>{d} m</th>{vols.map((v) => {
                  const q = plan({ ...s, type: 'carree', V: v, E: d }), no = q.H >= s.D, margin = q.J - q.G
                  return <Cell key={v} sel={sq && v === s.V && d === s.E} bad={no || margin <= 0} tint={tint(BLUE, 0.1 + Math.min(1, margin / 60) * 0.35)} aria={`${nf(v, 1)} L, ${d} m : ${no ? '—' : `${nf(q.J)} bar`}`}
                    onClick={() => apply({ type: 'carree', V: v, E: d }, fill(L.ref.applied, { x: `${L.types.carree.n} · ${nf(v, 1)} L · ${d} m` }))}>{no ? '—' : nf(q.J)}</Cell>
                })}</tr>)}
              </tbody></table></div>
              {note([{ h: L.ref.read, p: s.E > 12 ? L.ref.n4 : L.ref.n4Shallow }, ...L.ref.n4b], { ...vars, H: sqPlan.H, J: nf(sqPlan.J), drop: nf(Math.max(0, (s.E / 10 - 1) * sqPlan.C), 1) })}
            </Card>
            <Card>
              <SectionHead title={L.ref.t2} help={L.ref.t2Sub} className="mb-2" />
              <table className={tableCls}>
                <thead><tr>{L.ref.t2Cols.map((c, i) => <th key={c.t} className={`${th(false)} !whitespace-normal leading-tight ${i ? '' : 'text-left'}`}>{c.t}{c.s && <small className="block text-[10.5px] font-medium">{c.s}</small>}</th>)}</tr></thead>
                <tbody>
                  {starts.map((d) => { const q = plan({ ...s, type: 'multi', D: d }); return (
                    <tr key={d}><th className={`${th(d === s.D)} text-left`}>{d} bar</th>{[q.H, q.J, d - q.H].map((x, i) => (
                      <Cell key={i} sel={!sq && d === s.D} tint="#f3f4f6" aria={`${d} bar, ${L.ref.t2Cols[i + 1].t} : ${x} bar`} onClick={() => apply({ type: 'multi', D: d }, fill(L.ref.applied, { x: `${L.types.multi.n} · ${d} bar` }))}>{x}</Cell>
                    ))}</tr>) })}
                </tbody>
              </table>
              <p className={`mt-2 ${T.small}`}><Rich text={fill(L.ref.t2Dtr, { F: s.F, I: floor0((s.F * 2) / 3) })} /></p>
              {note(L.ref.n2, { ...vars, H: muPlan.H, I: muPlan.I, J: muPlan.J })}
            </Card>
            <Card>
              <SectionHead title={L.ref.t3} help={L.ref.t3Sub} className="mb-2" />
              <div className="overflow-x-auto pb-1"><table className={tableCls}>{volHead(L.ref.dtr, false)}<tbody>
                {dtrs.map((f) => <tr key={f}><th className={`${th(f === s.F)} text-left`}>{f} min</th>{vols.map((v) => {
                  const g = plan({ ...s, V: v, F: f }).G
                  return <Cell key={v} sel={v === s.V && f === s.F} tint={g > 50 ? tint('220,38,38', 0.16) : '#f3f4f6'} aria={`${nf(v, 1)} L, ${f} min : ${nf(g, 1)} bar`}
                    onClick={() => apply({ V: v, F: f }, fill(L.ref.applied, { x: `${nf(v, 1)} L · ${L.ref.dtr} ${f} min` }))}>{nf(g, 1)}</Cell>
                })}</tr>)}
              </tbody></table></div>
              {note(L.ref.n3, { ...vars, lim: nf(50 / r.C, 1) })}
            </Card>
          </div>
        </div>
      )}

      {s.tab === 'comprendre' && (
        <div className="mx-auto max-w-3xl space-y-3">
          {intro(L.learn.introT, L.learn.introP)}
          <Card>
            <SectionHead title={L.learn.glossT} className="mb-2" />
            <dl>{L.learn.gloss.map((g) => <div key={g.t} className="border-t border-gray-100 py-2 first:border-t-0"><dt className="text-[14px] font-bold text-black">{g.t}</dt><dd className="text-[13.5px] font-medium leading-relaxed text-gray-600">{g.d}</dd></div>)}</dl>
          </Card>
          <HowCard title={L.learn.sq.t}>
            <p><Rich text={L.learn.sq.p} /></p>
            <Formula>{L.learn.sq.f1}</Formula><p className="pl-1 tabular-nums">max(50 ; {nf(sqPlan.C, 1)} × {s.F} = {nf(sqPlan.asc, 1)}) = <b className="text-black">{nf(sqPlan.G, 1)} bar</b></p>
            <Formula>{L.learn.sq.f2}</Formula><p className="pl-1 tabular-nums">{nf(sqPlan.G, 1)} + {nf(sqPlan.asc, 1)} + 1 = {nf(sqPlan.G + sqPlan.asc + 1, 1)} → <b className="text-black">{sqPlan.H} bar</b></p>
            <Formula>{L.learn.sq.f3}</Formula><p className="pl-1 tabular-nums">{sqPlan.shallow ? fill(L.learn.sq.shallow, { E: s.E }) : `${sqPlan.H} − (${s.E} ÷ 10 − 1) × ${nf(sqPlan.C, 1)} =`} <b className="text-black">{sqPlan.shallow ? sqPlan.H : nf(sqPlan.Jraw, 2)} bar</b></p>
            <p className={T.small}>{fill(L.learn.sq.ex, { ...vars, C: nf(sqPlan.C, 1) })}</p>
            {L.learn.sq.end.map((p) => <p key={p}><Rich text={p} /></p>)}
          </HowCard>
          <HowCard title={L.learn.mu.t}>
            <p>{L.learn.mu.p}</p>
            <Bullets items={L.learn.mu.l.map((x) => <Rich key={x} text={x} />)} />
            <Formula>{L.learn.mu.f1}</Formula><p className="pl-1 tabular-nums">{s.D} × 2/3 = {nf((s.D * 2) / 3, 1)} → <b className="text-black">{muPlan.H} bar</b></p>
            <Formula>{L.learn.mu.f2}</Formula><p className="pl-1 tabular-nums">{s.F} × 2/3 = {nf((s.F * 2) / 3, 1)} → <b className="text-black">{muPlan.I} min</b></p>
            <Formula>{L.learn.mu.f3}</Formula><p className="pl-1 tabular-nums">{s.D} ÷ 2 = {nf(s.D / 2, 1)} → <b className="text-black">{muPlan.J} bar</b></p>
            <p>{L.learn.mu.end}</p>
          </HowCard>
          <HowCard title={L.learn.ceq.t}>
            <p><Rich text={L.learn.ceq.p} /></p>
            <table className="w-full text-[13px] tabular-nums">
              <thead className="text-xs font-semibold text-gray-500"><tr>{L.learn.ceq.cols.map((c, i) => <th key={c} className={`py-1.5 ${i ? 'text-right' : 'text-left'}`}>{c}</th>)}</tr></thead>
              <tbody>{withValue(Object.keys(CEQ).map(Number), s.V).map((v) => (
                <tr key={v} className={`border-t border-gray-100 ${v === s.V ? 'font-bold text-black' : ''}`}><td className="py-1.5">{nf(v, 1)} L{v === 20 ? ` · ${L.s2.twin} 2×10` : v === 24 ? ` · ${L.s2.twin} 2×12` : ''}{!isRule(v) && ` (${L.s2.extra})`}</td><td className="text-right">{nf(ceqOf(v), 1)} bar/min</td><td className="text-right">{nf(ceqOf(v) * v)} L/min</td></tr>
              ))}</tbody>
            </table>
            {L.learn.ceq.end.map((p) => <p key={p}>{p}</p>)}
          </HowCard>
          <HowCard title={L.learn.lim.t}><Bullets items={L.learn.lim.l.map((x) => <Rich key={x} text={x} />)} /></HowCard>
        </div>
      )}

      <div className={`mt-4 text-center ${s.tab === 'plan' ? '-mt-16 mb-20 lg:mb-0 lg:mt-4' : ''}`}>
        <button type="button" className={`${secondaryBtn} px-6`} onClick={() => { setS((p) => ({ ...DEFAULT_STATE, tab: p.tab })); say(L.reset) }}>{L.reset}</button>
      </div>

      {s.tab === 'plan' && (
        <MobileBar onClick={() => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} tone={r.level}
          main={r.level === 'low' ? L.r.kick.low : fill(L.bar.main, vars)} sub={r.level === 'low' && r.H >= s.D ? fill(L.bar.bad, vars) : fill(L.bar.sub, { z: sq ? '≈' : '≥', ...vars })} />
      )}
      {toast}
    </div>
  )
}
