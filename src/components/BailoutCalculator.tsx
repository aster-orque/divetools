'use client'

import { useMemo, useRef } from 'react'
import type fr from '@/i18n/dictionaries/fr'
import {
  DEFAULT_STATE, QUICK, QUICK_HE, SHALLOW, SHOWN_SIZES, SIZES, SPECS, STOP_DEPTHS, STORAGE_KEY, bailout, barFor, pabs, sanitizeState,
} from '@/lib/bailout/engine'
import type { BailKey, BailResult, BailState, GasNeed, Phase, PhaseKind } from '@/lib/bailout/engine'
import {
  COL_OPEN, Card, Choice, CopyShare, HowBlocks, HowCard, LVL_BOX, MobileBar, SectionHead, Segmented, Stepper, T, TWO_COLS, Tile, U,
  clampTo, fill, makeNum, makeStepper, secondaryBtn, stepValue, usePersistentState, useToast,
} from './tool-ui'
import type { Num } from './tool-ui'

type Labels = typeof fr.bailout
const PHASE: Record<PhaseKind, string> = { react: '#f59e0b', asc: '#7dd3fc', stop: '#1284c7' }
const ceilTo = (x: number, d = 0) => Math.ceil(x * 10 ** d - 1e-9) / 10 ** d
const mixTxt = (o: number, he: number, air: string) => (he > 0 ? `Tx ${o}/${he}` : o === 21 ? air : o === 100 ? 'O₂' : `Nx${o}`)

/** Profil de remontée : couleur = phase, pointillés = sur le relais. */
function Profile({ r, dmax, N, L, swTxt }: { r: BailResult; dmax: number; N: Num; L: Labels['prof']; swTxt: string }) {
  const W = 460, H = 176, x0 = 38, xR = 10, yT = 12, yB = 24
  const tt = Math.max(r.time, 0.1), dm = Math.max(dmax, 3)
  const x = (t: number) => x0 + ((W - x0 - xR) * t) / tt, y = (d: number) => yT + ((H - yT - yB) * d) / dm
  let t = 0
  const segs = r.phases.map((p) => { const a = x(t); t += p.t; return { p, x1: a, x2: x(t) } })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={L.aria} className="block h-auto w-full" fontSize="12" fill="#6b7280" fontWeight="500">
      {[0, dm / 2, dm].map((d) => (
        <g key={d}><line x1={x0} x2={W - xR} y1={y(d)} y2={y(d)} stroke="#e5e7eb" /><text x={x0 - 6} y={y(d) + 4} textAnchor="end">{N.upTo(d, 1)} m</text></g>
      ))}
      {r.sw > 0 && (
        <g><line x1={x0} x2={W - xR} y1={y(r.sw)} y2={y(r.sw)} stroke="#b45309" strokeDasharray="4 4" /><text x={W - xR} y={y(r.sw) + 15} textAnchor="end" fill="#b45309" fontWeight="600">{swTxt}</text></g>
      )}
      {segs.map(({ p, x1, x2 }, i) => (
        <line key={i} x1={x1} y1={y(p.from)} x2={x2} y2={y(p.to)} stroke={PHASE[p.kind]} strokeWidth="4.5" strokeLinecap={p.gas === 2 ? 'butt' : 'round'} strokeDasharray={p.gas === 2 ? '7 4' : undefined} />
      ))}
      {segs.map(({ p, x1, x2 }, i) => p.kind === 'stop' && x2 - x1 > 18 && (
        <text key={i} x={(x1 + x2) / 2} y={p.from <= 4 ? y(p.from) + 17 : y(p.from) - 7} textAnchor="middle" fontWeight="700" fill="#131418">{N.upTo(p.t, 1)}′</text>
      ))}
      <text x={x0} y={H - 6}>0 min</text><text x={W - xR} y={H - 6} textAnchor="end">{N.d(r.time, 1)} min</text>
    </svg>
  )
}

function Tank({ fillPct, bad }: { fillPct: number; bad?: boolean }) {
  const c = bad ? '#dc2626' : '#1284c7'
  return (
    <svg width="30" height="50" viewBox="0 0 26 44" aria-hidden className="shrink-0">
      <rect x="9" y="1" width="8" height="6" rx="2" fill={c} opacity=".5" />
      <rect x="2" y="6" width="22" height="37" rx="10" fill="#fff" stroke={c} strokeWidth="2" />
      <rect x="4" y={8 + 33 * (1 - fillPct)} width="18" height={33 * fillPct} rx="8" fill={c} opacity=".45" />
    </svg>
  )
}

export default function BailoutCalculator({ labels: L }: { labels: Labels }) {
  const [s, setS] = usePersistentState<BailState>(STORAGE_KEY, DEFAULT_STATE, sanitizeState)
  const N = useMemo(() => makeNum(L.numberLocale), [L.numberLocale])
  const nf = N.d
  const up1 = (x: number) => N.upTo(x, 1)
  const { say, node: toast } = useToast(true)
  const resRef = useRef<HTMLDivElement>(null)
  // O2 + He ≤ 100 %
  const stp = makeStepper<BailState, BailKey>(s, setS, SPECS, N, L.stepper, (n, k) =>
    k === 'he' && n.o2 + n.he > 100 ? { ...n, o2: 100 - n.he } : k === 'o2' && n.o2 + n.he > 100 ? { ...n, he: 100 - n.o2 } : n)
  const quick = (k: keyof typeof QUICK, label: (v: number) => string, cols: string) => (
    <div className={`grid gap-1.5 ${cols}`}>
      {QUICK[k].map((v) => (
        <Choice key={v} on={s[k] === v && (k !== 'o2' || s.he === (QUICK_HE[v] ?? 0))} onClick={() => setS((p) => ({ ...p, [k]: v, ...(k === 'o2' ? { he: QUICK_HE[v] ?? 0 } : {}) }))}>{label(v)}</Choice>
      ))}
    </div>
  )

  const r = bailout(s)
  const vol = Math.ceil(r.total - 1e-9)
  const mix = (o: number, he = 0) => mixTxt(o, he, L.air)
  const g1 = mix(s.o2, s.he), g2 = mix(s.o2b)
  const two = r.gases.length > 1
  const gName = (g: GasNeed) => (g.g === 2 ? L.gas.relay : two ? L.gas.bottom : L.gas.single)
  const barMin = (g: GasNeed) => Math.ceil(barFor(g.total, g.best as number, g.res, g.he) - 1e-6)
  const litres = (g: GasNeed) => Math.ceil(g.total - 1e-9)
  const mod = Math.floor((1.6 / (s.o2b / 100) - 1) * 10)

  // ── Paliers affichés ──
  const allStops = STOP_DEPTHS.filter((d) => d < s.dmax)
  const hasDeep = allStops.some((d) => d > SHALLOW)
  const showDeep = s.deep || allStops.some((d) => d > SHALLOW && s.stops[d] > 0)
  const stops = allStops.filter((d) => showDeep || d <= SHALLOW).reverse()
  const setStop = (d: number, f: (v: number) => number) => setS((p) => ({ ...p, stops: { ...p.stops, [d]: clampTo(f(p.stops[d] || 0), 0, 240) } }))

  // ── Alertes ──
  const A: { tone: 'mid' | 'low'; x: string }[] = []
  const add = (tone: 'mid' | 'low', x: string) => A.push({ tone, x })
  if (r.pp1Max > 1.6) add('low', fill(L.a.pp16, { g: g1, d: s.dmax, v: nf(r.pp1Max, 2), o: Math.floor((1.6 / pabs(s.dmax)) * 100) }))
  else if (r.pp1Max > 1.4) add('mid', fill(L.a.pp14, { g: g1, d: s.dmax, v: nf(r.pp1Max, 2) }))
  if (r.pp1Top < 0.18) add('low', fill(r.sw > 0 ? L.a.hypoSw : L.a.hypo, { g: g1, v: nf(r.pp1Top, 2), d: r.sw }))
  if (r.dens1 > 6.2) add('low', fill(L.a.dens62, { v: nf(r.dens1, 1), d: s.dmax }))
  else if (r.dens1 > 5.2) add('mid', fill(L.a.dens52, { v: nf(r.dens1, 1), d: s.dmax }))
  if (s.relay) {
    if (r.pp2Sw > 1.6 + 1e-9) add('low', fill(L.a.relayPp, { g: g2, d: r.sw, v: nf(r.pp2Sw, 2), m: mod }))
    if (s.sw >= s.dmax) add('mid', L.a.relayAll)
    if (!r.phases.some((p) => p.gas === 2)) add('mid', L.a.relayNone)
  }
  if (r.ignored.length) add('mid', fill(r.ignored.length > 1 ? L.a.ignoredN : L.a.ignored, { l: r.ignored.join(', ') }))
  if (s.coef < 1.2) add('mid', L.a.coef)
  if (s.sac < 20) add('mid', L.a.sac)
  if (s.react === 0) add('mid', L.a.react)

  // ── Tailles ──
  const tab = s.relay ? s.tab : 1
  const g = r.gases[tab - 1] ?? r.gases[0]
  // Toujours 8 tailles : une taille conseillée hors liste remplace la plus petite
  const shown = SHOWN_SIZES as readonly number[]
  const sizes = g.best && !shown.includes(g.best) ? [...shown.slice(1), g.best].sort((a, b) => a - b) : shown

  // ── Répartition ──
  const by: Record<PhaseKind, number> = { react: 0, asc: 0, stop: 0 }
  r.phases.forEach((p) => { by[p.kind] += p.L })
  const phaseName = (p: Phase) => (p.kind === 'react' ? L.ph.react : p.kind === 'stop' ? fill(L.ph.stop, { d: p.from }) : fill(p.to === 0 ? L.ph.ascSurf : L.ph.asc, { a: up1(p.from), b: up1(p.to) }))

  const dv = (m: Partial<BailState>) => Math.ceil(bailout({ ...s, ...m }).total - 1e-9) - vol
  const slow = Math.max(1, Math.round((s.v * 2) / 3))
  const whatIf: [string, number][] = [
    [fill(L.wi.slow, { a: slow, b: up1(s.v) }), dv({ v: slow })],
    [L.wi.react, dv({ react: s.react + 1 })],
    [L.wi.sac, dv({ sac: s.sac + 10, sacCalm: s.sacCalm + 10 })],
    [fill(L.wi.deep, { a: s.dmax + 5, b: s.dmax }), dv({ dmax: s.dmax + 5 })],
  ]
  const bestTxt = r.gases.filter((x) => x.used).map((x) => (!Number.isFinite(x.size) ? L.bar.res : x.best ? fill(L.bar.best, { s: up1(x.best), g: mix(x.o2, x.he), p: barMin(x) }) : fill(L.bar.many, { g: mix(x.o2, x.he) }))).join(' + ')

  const summary = () => {
    const st = Object.keys(s.stops).map(Number).filter((d) => s.stops[d] > 0 && d < s.dmax).sort((a, b) => b - a).map((d) => `${d} m ${s.stops[d]}'`).join(', ')
    return [
      fill(L.copyTpl.l1, { d: s.dmax, v: up1(s.v) }),
      fill(L.copyTpl.l2, { s: up1(s.sac), calm: s.calm ? fill(L.copyTpl.calm, { s: up1(s.sacCalm) }) : '', c: nf(s.coef, 1), r: nf(s.react, 1) }),
      fill(L.copyTpl.l3, { l: st || L.copyTpl.none }),
      fill(L.copyTpl.l4, { v: nf(vol), t: nf(r.time, 1) }),
      ...r.gases.filter((x) => x.used).map((x) => `${gName(x)} ${mix(x.o2, x.he)}${x.g === 2 ? fill(L.copyTpl.from, { d: r.sw }) : ''} : ${nf(litres(x))} L${Number.isFinite(x.size) && x.best ? fill(L.copyTpl.best, { s: up1(x.best), p: barMin(x) }) : ''}`),
    ].join('\n')
  }
  const bad = r.gases.some((x) => x.used && (!Number.isFinite(x.size) || !x.best))
  const barTone = bad || A.some((a) => a.tone === 'low') ? 'low' : 'ok'

  return (
    <div className={TWO_COLS}>
      <div className={COL_OPEN}>
        <Card>
          <SectionHead no={1} title={L.s1.title} help={L.s1.help} />
          <div className="flex flex-col gap-2">
            <Stepper label={L.s1.dmax} unit="m" ariaLabel={L.s1.dmax} {...stp('dmax')} />
            <Stepper label={L.s1.v} sub={L.s1.vSub} unit="m/min" ariaLabel={L.s1.v} {...stp('v')} />
          </div>
        </Card>

        <Card>
          <SectionHead no={2} title={L.s2.title} help={L.s2.help} />
          <div className="flex flex-col gap-2">
            <Stepper label={L.s2.sac} sub={L.s2.sacSub} unit="L/min" ariaLabel={L.s2.sacAria} {...stp('sac')} />
            {quick('sac', (v) => `${v}`, 'grid-cols-5')}
            <Stepper label={L.s2.coef} sub={L.s2.coefSub} unit="×" ariaLabel={L.s2.coef} {...stp('coef')} />
            {quick('coef', (v) => `× ${nf(v, 1)}`, 'grid-cols-4')}
            <Stepper label={L.s2.react} sub={L.s2.reactSub} unit="min" ariaLabel={L.s2.react} {...stp('react')} />
          </div>
          <p className="mb-2 mt-3 text-xs font-semibold text-gray-500">{L.s2.calmQ}</p>
          <Segmented<'0' | '1'> ariaLabel={L.s2.calmQ} value={s.calm ? '1' : '0'} onChange={(v) => setS((p) => ({ ...p, calm: v === '1' }))}
            options={[{ v: '0', label: L.s2.calmNo }, { v: '1', label: L.s2.calmYes }]} />
          {s.calm && <div className="mt-2"><Stepper label={L.s2.sacCalm} unit="L/min" ariaLabel={L.s2.sacCalm} {...stp('sacCalm')} /></div>}
        </Card>

        <Card>
          <SectionHead no={3} title={L.s3.title} help={L.s3.help} />
          {stops.length ? (
            <div className="flex flex-col gap-1.5">
              {stops.map((d) => (
                <div key={d} className={s.stops[d] > 0 ? 'rounded-xl ring-1 ring-primary' : ''}>
                  <Stepper label={<b className="text-[17px] font-extrabold text-black">{d} m</b>} unit="min" ariaLabel={fill(L.s3.aria, { d })} display={up1(s.stops[d] || 0)}
                    onBump={(dir) => setStop(d, (v) => stepValue(v, dir, 1, 0, 240))} onSet={(v) => setStop(d, () => +v.toFixed(1))} decreaseLabel={L.stepper.decrease} increaseLabel={L.stepper.increase} />
                </div>
              ))}
            </div>
          ) : <p className={`rounded-xl bg-gray-50 px-3 py-4 text-center ${T.help}`}>{fill(L.s3.none, { d: s.dmax })}</p>}
          <div className="mt-2 flex flex-wrap justify-center gap-x-5">
            {hasDeep && !showDeep && <button type="button" onClick={() => setS((p) => ({ ...p, deep: true }))} className="min-h-10 text-[13px] font-semibold text-primary hover:underline">{L.s3.deep}</button>}
            <button type="button" onClick={() => setS((p) => ({ ...p, stops: {}, deep: false }))} className="min-h-10 text-[13px] font-semibold text-primary hover:underline">{L.s3.clear}</button>
          </div>
        </Card>

        <Card className="lg:flex-1">
          <SectionHead no={4} title={two ? L.s4.title : L.s4.titleOne} help={L.s4.help} />
          <div className="flex flex-col gap-2">
            <Stepper label={L.f.o2} unit="% O₂" ariaLabel={L.s4.o2Aria} {...stp('o2')} />
            {quick('o2', (v) => mix(v, QUICK_HE[v] ?? 0), 'grid-cols-5 [&>button]:text-[12px]')}
            <Stepper label={L.f.he} sub={L.f.heSub} unit="% He" ariaLabel={L.s4.heAria} {...stp('he')} />
            <Stepper label={L.f.p} unit="bar" ariaLabel={L.s4.pAria} {...stp('p')} />
            {quick('p', (v) => `${v} bar`, 'grid-cols-3')}
            <Stepper label={L.f.res} sub={L.f.resSub} unit="bar" ariaLabel={L.s4.resAria} {...stp('res')} />
          </div>
        </Card>
      </div>

      <div className={COL_OPEN}>
        <div ref={resRef} className="order-2 scroll-mt-24 lg:order-none">
          <Card aria-live="polite" className="border-l-[6px] border-l-primary">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
              <div>
                <p className="text-[12.5px] font-semibold text-gray-500">{L.r.vol}</p>
                <p key={vol} className="animate-number-pop text-[46px] font-extrabold leading-[1.05] tabular-nums text-black">{nf(vol)}<U>L</U></p>
                <p className={`mt-1 ${T.small}`}>{two ? r.gases.map((x) => `${mix(x.o2, x.he)} ${nf(litres(x))} L`).join(' + ') : `${nf(Math.ceil(r.raw - 1e-9))} L × ${nf(s.coef, 1)}`}</p>
              </div>
              <Tile label={L.r.time} value={<>{nf(r.time, 1)}<U>min</U></>} sub={L.r.timeSub} />
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {r.gases.map((x) => {
                const ko = x.used && (!Number.isFinite(x.size) || !x.best)
                return (
                  <div key={x.g} className={`rounded-xl border px-3 py-2.5 ${ko ? 'border-red-200 bg-red-50' : 'border-gray-200'}`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] font-semibold text-gray-600">
                      <span>{gName(x)} <b className="text-black">{mix(x.o2, x.he)}</b></span>
                      <span className="tabular-nums text-gray-500">{!x.used ? L.r.unused : Number.isFinite(x.size) ? fill(L.r.min, { v: nf(litres(x)), s: nf(ceilTo(x.size, 1), 1), p: x.p }) : `${nf(litres(x))} L`}</span>
                    </div>
                    {x.used && (
                      <div className="mt-2 flex items-center gap-3">
                        {Number.isFinite(x.size) && <Tank fillPct={x.best ? Math.min(1, barMin(x) / x.p) : 1} bad={ko} />}
                        <div>
                          <b className={`block text-[22px] font-extrabold leading-tight ${ko ? 'text-red-700' : 'text-black'}`}>
                            {!Number.isFinite(x.size) ? L.r.resT : x.best ? fill(L.r.take, { s: up1(x.best) }) : fill(L.r.over, { s: SIZES[SIZES.length - 1] })}
                          </b>
                          <span className="text-[13px] font-medium leading-snug text-gray-600">
                            {!Number.isFinite(x.size) ? L.r.res : x.best ? fill(x.res ? L.r.fillRes : L.r.fill, { p: barMin(x), r: x.res }) : L.r.overSub}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            {A.map((a) => <div key={a.x} className={`mt-2.5 rounded-xl border-l-[5px] px-3 py-2.5 text-[13px] font-medium leading-snug text-gray-700 ${LVL_BOX[a.tone]}`}>{a.x}</div>)}
            <CopyShare className="mt-3" text={summary} title={L.title} say={say} labels={L} />
          </Card>
        </div>

        <Card className="order-2 lg:order-none">
          <SectionHead title={L.sz.title} help={g.used ? fill(L.sz.help, { r: g.res, p: g.p }) : undefined} className="mb-3" />
          {s.relay && <Segmented<1 | 2> ariaLabel={L.sz.title} value={tab} onChange={(v) => setS((p) => ({ ...p, tab: v }))} className="mb-2.5" options={[{ v: 1, label: L.gas.bottom }, { v: 2, label: L.gas.relay }]} />}
          {!g.used ? <p className={`rounded-xl bg-gray-50 px-3 py-4 text-center ${T.help}`}>{L.sz.unused}</p> : (
            <div className="grid grid-cols-4 gap-1.5">
              {sizes.map((z) => {
                const b = g.bySize.find((q) => q.size === z), bar = Math.ceil((b?.bar ?? 0) - 1e-6), ok = !!b?.ok && Number.isFinite(g.size), best = z === g.best
                return (
                  <div key={z} className={`rounded-xl border px-1 py-2 text-center ${best ? 'border-primary bg-primary text-white' : ok ? 'border-primary/30 bg-primary-50 text-black' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>
                    <small className="block text-xs font-semibold">{up1(z)} L</small>
                    <b className="block text-[17px] font-extrabold leading-tight tabular-nums">{bar > 999 ? '> 999' : nf(bar)}<em className="ml-0.5 text-[11px] font-semibold not-italic">bar</em></b>
                    <small className="block text-[11px] font-medium leading-tight">{ok ? (best ? L.sz.best : L.sz.ok) : L.sz.no}</small>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card className={`order-2 lg:order-none lg:flex lg:flex-col ${showDeep ? '' : 'lg:grow'}`}>
          <SectionHead title={L.prof.title} className="mb-3" />
          <Profile r={r} dmax={s.dmax} N={N} L={L.prof} swTxt={fill(L.prof.sw, { g: g2 })} />
          <p className="mb-1.5 mt-3 text-xs font-semibold text-gray-500">{L.ph.title}</p>
          <div className="flex h-3.5 overflow-hidden rounded-full bg-gray-100" aria-hidden>
            {(Object.keys(by) as PhaseKind[]).map((k) => <i key={k} className="transition-[width] duration-300" style={{ width: `${r.raw > 0 ? (by[k] / r.raw) * 100 : 0}%`, background: PHASE[k] }} />)}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium text-gray-500">
            {(Object.keys(by) as PhaseKind[]).map((k) => <span key={k}><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-[-1px]" style={{ background: PHASE[k] }} />{L.ph.lg[k]}</span>)}
          </div>
          <table className="mt-3 w-full text-[13px] tabular-nums lg:grow">
            <thead className="text-xs font-semibold text-gray-500"><tr>{L.ph.cols.map((c, i) => <th key={c} className={`py-1.5 ${i ? 'text-right' : 'text-left'}`}>{c}</th>)}</tr></thead>
            <tbody className="font-medium text-gray-700">
              {r.phases.map((p, i) => (
                <tr key={i} className="border-t border-gray-100">
                  <td className="py-1.5 pr-1 leading-snug"><i className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: PHASE[p.kind] }} />{phaseName(p)}
                    {(two || (s.calm && p.sac !== s.sac)) && <small className="block whitespace-nowrap pl-3.5 text-[11px] sm:ml-1.5 sm:inline sm:pl-0 font-semibold text-gray-500">{[two ? (p.gas === 2 ? g2 : g1) : '', s.calm && p.sac !== s.sac ? `${up1(p.sac)} L/min` : ''].filter(Boolean).join(' · ')}</small>}
                  </td>
                  <td className="whitespace-nowrap text-right">{nf(p.t, 1)} min</td><td className="pl-2 text-right">{nf(p.P, 2)}</td><td className="pl-2 text-right font-bold text-black">{nf(p.L)}</td>
                </tr>
              ))}
              <tr className="border-t border-gray-300 font-semibold"><td className="py-1.5">{L.ph.sum}</td><td className="whitespace-nowrap text-right">{nf(r.time, 1)} min</td><td /><td className="text-right">{nf(r.raw)}</td></tr>
              <tr className="border-t border-gray-100 text-[14px] font-extrabold text-black"><td colSpan={3} className="py-1.5">{fill(L.ph.total, { c: nf(s.coef, 1) })}</td><td className="whitespace-nowrap text-right">{nf(vol)} L</td></tr>
            </tbody>
          </table>
        </Card>

        <Card className={`order-2 lg:order-none lg:flex lg:flex-col ${showDeep ? '' : 'lg:grow'}`}>
          <SectionHead title={L.wi.title} className="mb-2" />
          <div className="flex flex-col divide-y divide-gray-100 lg:grow">
            {whatIf.map(([t, d]) => (
              <div key={t} className="flex grow items-center justify-between gap-3 py-2 text-[13.5px] font-medium leading-snug text-gray-700">
                <span>{t}</span><b className="shrink-0 whitespace-nowrap text-[15px] font-extrabold tabular-nums text-black">{d >= 0 ? '+' : '−'} {nf(Math.abs(d))} L</b>
              </div>
            ))}
          </div>
          <button type="button" className={`${secondaryBtn} mx-auto mt-3 block px-6`} onClick={() => { setS({ ...DEFAULT_STATE, stops: { ...DEFAULT_STATE.stops } }); say(L.reset) }}>{L.reset}</button>
        </Card>
      </div>

      <Card className="order-1 lg:order-none lg:col-span-2">
        <SectionHead no={5} title={L.s5.title} help={L.s5.help} />
        <Segmented<'0' | '1'> ariaLabel={L.s5.title} value={s.relay ? '1' : '0'} onChange={(v) => setS((p) => ({ ...p, relay: v === '1', tab: v === '1' ? p.tab : 1 }))}
          options={[{ v: '0', label: L.s5.no }, { v: '1', label: L.s5.yes }]} />
        {s.relay && (
          <div className="mt-2 grid gap-2 lg:grid-cols-2 lg:gap-x-4">
            <Stepper label={L.f.o2} unit="% O₂" ariaLabel={L.s5.o2Aria} {...stp('o2b')} />
            {quick('o2b', (v) => mix(v), 'grid-cols-3')}
            <Stepper label={L.s5.sw} sub={fill(L.s5.swSub, { d: mod })} unit="m" ariaLabel={L.s5.swAria} {...stp('sw')} />
            <Stepper label={L.f.p} unit="bar" ariaLabel={L.s5.pAria} {...stp('pb')} />
            {quick('pb', (v) => `${v} bar`, 'grid-cols-2')}
            <Stepper label={L.f.res} unit="bar" ariaLabel={L.s5.resAria} {...stp('resb')} />
          </div>
        )}
      </Card>

      <div className="order-3 lg:order-none lg:col-span-2"><HowCard title={L.how.title}><HowBlocks sections={L.how.sections} foot={L.how.foot} /></HowCard></div>

      <MobileBar onClick={() => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} tone={barTone} main={fill(L.bar.main, { v: nf(vol) })} sub={bestTxt} />
      {toast}
    </div>
  )
}
