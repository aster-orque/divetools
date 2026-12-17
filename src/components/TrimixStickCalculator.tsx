'use client'

import { useMemo, useRef } from 'react'
import type fr from '@/i18n/dictionaries/fr'
import {
  CORRECTIONS, DEFAULT_STATE, FIXABLE, MIXES, READ_SPECS, SPECS, STICK_MIN, STORAGE_KEY, depths, findBleed, heLitres, plan as solve, recover, sanitizeState, suggestC, verdict,
} from '@/lib/trimix-stick/engine'
import type { ModelKind, ReadKey, StickInput, StickKey, StickState } from '@/lib/trimix-stick/engine'
import {
  COL_OPEN, Card, Choice, CopyShare, HowBlocks, HowCard, MobileBar, Pill, Rich, SectionHead, Segmented, Stepper, SubLabel, T, TWO_COLS, Tile, U, Verdict,
  clampTo, fill, makeNum, makeStepper, secondaryBtn, stepValue, usePersistentState, useToast,
} from './tool-ui'
import { CompBar, FillTank, GAS_COLOR, StepRow } from './trimix-ui'

type Labels = typeof fr.txstick

export default function TrimixStickCalculator({ labels: L }: { labels: Labels }) {
  const [s, setS] = usePersistentState<StickState>(STORAGE_KEY, DEFAULT_STATE, sanitizeState)
  const N = useMemo(() => makeNum(L.numberLocale), [L.numberLocale])
  const bar = (v: number) => N.d(Math.round(v)), p1 = (v: number) => N.d(v, 1)
  const tx = (o: number, h: number) => `Tx ${N.d(Math.round(o))}/${N.d(Math.round(h))}`
  const signed = (v: number, d = 0) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${N.d(Math.abs(v), d)}`
  const { say, node: toast } = useToast(true)
  const resRef = useRef<HTMLDivElement>(null)
  const stp = makeStepper<StickState, StickKey>(s, setS, SPECS, N, L.stepper)

  const real = s.model === 'real'
  const inp: StickInput = { p1: s.p1, o1: s.o1, h1: s.h1, p2: s.p2, o2: s.o2, h2: s.h2, c: s.c, max: s.max, model: s.model }
  const first = solve(inp)
  const bleed = !first.ok && s.p1 > 0 && first.issue && FIXABLE.includes(first.issue) ? findBleed(inp) : null
  const r = bleed ? bleed.plan : first
  const startP = bleed ? bleed.p : s.p1
  const msg = first.issue ? L.msg[first.issue] : null

  /** Champ facultatif : vide tant que rien n'est mesuré, part de la valeur prévue au premier appui. */
  const read = (k: ReadKey, from: number) => {
    const sp = READ_SPECS[k], v = s[k]
    return {
      display: v === null ? '–' : N.d(v, sp.dec ?? 0),
      onBump: (dir: -1 | 1) => setS((p) => { const cur = p[k]; return { ...p, [k]: cur === null ? Math.round(from) : stepValue(cur, dir, sp.step, sp.min, sp.max) } }),
      onSet: (x: number) => setS((p) => ({ ...p, [k]: clampTo(x, sp.min, sp.max) })),
      decreaseLabel: L.stepper.decrease, increaseLabel: L.stepper.increase,
    }
  }
  const clearBtn = (keys: ReadKey[]) => keys.some((k) => s[k] !== null) && (
    <button type="button" onClick={() => setS((p) => ({ ...p, ...Object.fromEntries(keys.map((k) => [k, null])) }))} className="mx-auto mt-1 block min-h-10 px-3 text-[13px] font-semibold text-primary hover:underline">{L.clear}</button>
  )

  const exp = r.ok ? r.expected : null
  const expD = exp ? depths(exp.o2, exp.he, 1.4, 0.16) : null
  const noHe = r.ok && !(r.dHe > 0.05)

  // ── Rattrapage ──
  const rec = (() => {
    if (!r.ok || s.pRead === null) return null
    const diff = s.pRead - r.pHe
    if (Math.abs(diff) < 0.5) return { tone: 'ok' as const, t: L.rec.okT, x: fill(L.rec.okX, { s: p1(r.stick) }) }
    const q = recover({ ...inp, p1: startP }, s.pRead)
    if (!q || !Number.isFinite(q.stick)) return { tone: 'low' as const, t: L.rec.outT, x: L.rec.outX }
    if (q.stick >= STICK_MIN - 1e-9 && q.stick <= s.max + 1e-9) {
      return { tone: Math.abs(q.he - s.h2) <= 1 ? 'ok' as const : 'mid' as const, t: fill(L.rec.setT, { s: p1(q.stick) }), x: fill(diff > 0 ? L.rec.over : L.rec.under, { d: bar(Math.abs(diff)), m: tx(q.o2, q.he), h: p1(q.he), p: depths(q.o2, q.he, 1.4, 0.16).mod }) }
    }
    return { tone: 'low' as const, t: L.rec.koT, x: `${fill(L.rec.ko, { s: p1(q.stick) })} ${diff > 0 ? L.rec.koOver : fill(L.rec.koUnder, { p: bar(r.pHe) })}` }
  })()

  // ── Analyse ──
  const ana = (() => {
    if (s.mo2 === null || s.mhe === null) return null
    const v = verdict({ o2: s.mo2, he: s.mhe }, { o2: s.o2, he: s.h2 }), dO = s.mo2 - s.o2, dH = s.mhe - s.h2
    const d = s.mo2 > 0 && s.mo2 + s.mhe <= 100 ? depths(s.mo2, s.mhe, 1.4, 0.16) : null
    let hint = ''
    if (v !== 'ok' && Math.abs(dH) > 1) {
      const c = signed(suggestC(real ? (Number.isFinite(r.cEq) ? r.cEq : 0) : s.c, s.h2, s.mhe))
      hint = fill(real ? L.ana.hintReal : dH < 0 ? L.ana.hintLow : L.ana.hintHigh, { c })
    }
    return { v, d, gap: fill(L.ana.gap, { o: signed(dO, 1), h: signed(dH, 1) }), hint, label: tx(s.mo2, s.mhe) }
  })()

  const a14 = depths(s.o2, s.h2, 1.4, 0.16), a16 = depths(s.o2, s.h2, 1.6, 0.16)
  const overMix = s.o2 + s.h2 > 100, n2 = 100 - s.o2 - s.h2
  const summary = () => r.ok ? [
    `${L.title} : ${tx(s.o2, s.h2)} · ${bar(s.p2)} bar`,
    bleed ? `0. ${fill(L.plan.bleed, { p: bar(bleed.p) })}` : '',
    noHe ? `1. ${L.plan.he} : ${L.plan.nothing}` : `1. ${L.plan.he} : ${bar(startP)} → ${bar(r.pHe)} bar`,
    `2. ${L.plan.nx} ${p1(r.stick)} % : → ${bar(s.p2)} bar`,
  ].filter(Boolean).join('\n') : `${tx(s.o2, s.h2)} : ${msg?.t}`

  return (
    <div className={TWO_COLS}>
      <div className={COL_OPEN}>
        <Card className="order-1 lg:order-none">
          <SectionHead no={1} title={L.s1.title} help={L.s1.help} />
          <div className="grid grid-cols-3 gap-1.5">
            <Pill on={s.p1 === 0} onClick={() => setS((p) => ({ ...p, p1: 0, o1: 21, h1: 0 }))}>{L.s1.empty}</Pill>
            <Pill on={s.p1 > 0 && s.o1 === 21 && s.h1 === 0} onClick={() => setS((p) => ({ ...p, o1: 21, h1: 0, p1: p.p1 || 50 }))}>{L.s1.airLeft}</Pill>
            <Pill on={s.p1 > 0 && s.o1 === s.o2 && s.h1 === s.h2} onClick={() => setS((p) => ({ ...p, o1: p.o2, h1: p.h2, p1: p.p1 || 50 }))}>{L.s1.same}</Pill>
          </div>
          <div className="mt-2.5 flex flex-col gap-2">
            <Stepper label={L.s1.vol} sub={L.s1.volSub} unit="L" ariaLabel={L.s1.vol} {...stp('vol')} />
            <Stepper label={L.s1.p1} unit="bar" ariaLabel={L.s1.p1} {...stp('p1')} />
            {s.p1 > 0 && <>
              <Stepper label={L.s1.o1} unit="% O₂" ariaLabel={L.s1.o1} {...stp('o1')} />
              <Stepper label={L.s1.h1} unit="% He" ariaLabel={L.s1.h1} {...stp('h1')} />
            </>}
          </div>
        </Card>

        <Card className="order-1 lg:order-none">
          <SectionHead no={2} title={L.s2.title} help={L.s2.help} />
          <div className="mb-2.5 grid grid-cols-5 gap-1.5">
            {MIXES.map(([o, h]) => <Choice key={`${o}-${h}`} on={s.o2 === o && s.h2 === h} onClick={() => setS((p) => ({ ...p, o2: o, h2: h }))} className="py-1.5 leading-tight">{o}/{h}<small className="block text-[11px] font-medium opacity-80">{depths(o, h, 1.4, 0.16).mod} m</small></Choice>)}
          </div>
          <div className="flex flex-col gap-2">
            <Stepper label={L.s2.o2} unit="% O₂" ariaLabel={L.s2.o2} {...stp('o2')} />
            <Stepper label={L.s2.h2} unit="% He" ariaLabel={L.s2.h2} {...stp('h2')} />
            <Stepper label={L.s2.p2} unit="bar" ariaLabel={L.s2.p2} {...stp('p2')} />
          </div>
          {!overMix && <p className={`mt-2 ${T.small}`}><Rich text={fill(L.s2.n2, { n: N.upTo(n2, 1) })} />{s.o2 < 16 && <span className="text-amber-700"> · {L.s2.hypo}</span>}</p>}
        </Card>

        <Card className="order-1 lg:order-none lg:flex lg:flex-1 lg:flex-col">
          <SectionHead no={3} title={L.s3.title} help={L.s3.help} />
          <Segmented<ModelKind> ariaLabel={L.s3.title} value={s.model} onChange={(v) => setS((p) => ({ ...p, model: v }))} options={[{ v: 'real', label: L.s3.real }, { v: 'ideal', label: L.s3.perso }]} />
          <p className={`mt-2 ${T.help}`}>{real ? <><Rich text={L.s3.realX} />{r.ok && Number.isFinite(r.cEq) && Math.abs(r.cEq) >= 0.5 && <> <Rich text={fill(L.s3.realC, { c: signed(r.cEq) })} /></>}</> : L.s3.persoX}</p>
          {!real && (
            <div className="mt-2 flex flex-col gap-2">
              <Stepper label={L.s3.c} sub={L.s3.cSub} unit="%" ariaLabel={L.s3.c} {...stp('c')} />
              <div className="grid grid-cols-4 gap-1.5">{CORRECTIONS.map((c) => <Choice key={c} on={s.c === c} onClick={() => setS((p) => ({ ...p, c }))}>{signed(c)} %</Choice>)}</div>
            </div>
          )}
          <SubLabel>{L.s3.max}</SubLabel>
          <Segmented<36 | 40> ariaLabel={L.s3.max} value={s.max} onChange={(v) => setS((p) => ({ ...p, max: v }))} options={[{ v: 36, label: '36 % O₂' }, { v: 40, label: '40 % O₂', sub: L.s3.max40 }]} />
          <button type="button" className={`${secondaryBtn} mx-auto mt-3 block px-6 lg:mb-auto lg:mt-auto`} onClick={() => { setS({ ...DEFAULT_STATE }); say(L.reset) }}>{L.reset}</button>
        </Card>
      </div>

      <div className={COL_OPEN}>
        <div ref={resRef} className="order-2 scroll-mt-24 lg:order-none">
          <Card aria-live="polite" className={`border-l-[6px] ${r.ok ? 'border-l-primary' : 'border-l-red-600'}`}>
            {r.ok && exp && expD ? (
              <>
                <p className="text-[12.5px] font-semibold text-gray-500">{L.plan.set}</p>
                <p className="text-[46px] font-extrabold leading-[1.1] tabular-nums text-black">{p1(r.stick)}<U>% O₂</U></p>
                <p className={T.help}>{fill(L.plan.range, { a: STICK_MIN, b: s.max })} · {tx(s.o2, s.h2)} {fill(L.plan.at, { p: bar(s.p2) })}</p>
                <div className="mt-3 flex gap-3 sm:gap-5">
                  <FillTank p1={startP} p2={s.p2} N={N} aria={L.plan.aria} className="w-[104px] shrink-0 self-center sm:w-[132px]"
                    layers={[{ key: 'he', from: startP, to: r.pHe, color: GAS_COLOR.he, no: 1 }, { key: 'nx', from: r.pHe, to: s.p2, color: GAS_COLOR.nitrox, no: 2 }]} />
                  <ol className="min-w-0 flex-1 self-center">
                    {bleed && <StepRow no="0" color="#dc2626" title={L.plan.drain} rightSub={L.plan.gauge} right={<>{bar(bleed.p)}<U>bar</U></>}><p className={`mt-1.5 ${T.small}`}>{msg?.t}</p></StepRow>}
                    {noHe ? <StepRow no="1" color={GAS_COLOR.he} title={L.plan.he} sub={L.plan.heNone} /> : (
                      <StepRow no="1" color={GAS_COLOR.he} title={L.plan.he} sub={`+ ${bar(r.dHeGauge)} bar · ${N.d(heLitres(r, s.vol))} L`} rightSub={L.plan.gauge} right={<>{bar(r.pHe)}<U>bar</U></>}>
                        <p className={`mt-1.5 ${T.small}`}>{!real && s.c !== 0 && `${fill(L.plan.corr, { d: signed(Math.round(r.dHeGauge - r.dHeRaw)) })} `}{L.plan.heTip}</p>
                      </StepRow>
                    )}
                    <StepRow no="2" color={GAS_COLOR.nitrox} title={`${L.plan.nx} ${p1(r.stick)} %`} sub={`+ ${bar(r.dNx)} bar`} rightSub={L.plan.gauge} right={<>{bar(s.p2)}<U>bar</U></>}>
                      <p className={`mt-1.5 ${T.small}`}>{fill(L.plan.nxTip, { s: p1(r.stick) })}</p>
                    </StepRow>
                  </ol>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-3 text-[13px] font-semibold text-gray-600"><span>{L.plan.expect}</span><b className="text-[16px] font-extrabold tabular-nums text-black">{tx(exp.o2, exp.he)} · MOD {expD.mod} m</b></div>
                <CompBar o2={Math.round(exp.o2)} he={Math.round(exp.he)} N={N} className="mt-1.5" />
                {(real || s.c !== 0) && Number.isFinite(r.stickRaw) && <p className={`mt-2 ${T.small}`}>{fill(L.plan.theory, { p: bar(startP + r.dHeRaw), s: p1(r.stickRaw) })}</p>}
                <ul className="mt-3 space-y-1.5 rounded-xl bg-gray-50 px-3 py-3 text-[12.5px] font-medium leading-snug text-gray-600">
                  {L.plan.tips.map((n) => <li key={n} className="flex gap-2"><i aria-hidden className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /><span>{fill(n, { m: s.max })}</span></li>)}
                </ul>
                <CopyShare className="mt-3" text={summary} title={L.title} say={say} labels={L} />
              </>
            ) : (
              <>
                <p className="text-[12.5px] font-semibold text-gray-500">{L.plan.title} · {tx(s.o2, s.h2)} {fill(L.plan.at, { p: bar(s.p2) })}</p>
                <p className="mt-1 text-[21px] font-extrabold leading-tight text-red-700">{msg?.t}</p>
                <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-gray-700">{msg?.x}</p>
                {(first.issue === 'stick-high' || first.issue === 'stick-low') && Number.isFinite(first.stick) && <p className="mt-1.5 text-[14px] font-medium text-gray-700">{fill(L.plan.need, { s: p1(first.stick) })}{s.p1 > 0 && first.issue === 'stick-high' ? ` ${L.plan.needEmpty}` : ''}</p>}
              </>
            )}
          </Card>
        </div>

        {r.ok && (
          <Card className="order-2 lg:order-none">
            <SectionHead title={L.rec.title} help={L.rec.help} className="mb-3" />
            <Stepper label={L.rec.read} sub={fill(L.rec.plan, { p: bar(r.pHe) })} unit="bar" ariaLabel={L.rec.read} {...read('pRead', r.pHe)} />
            {rec && <Verdict tone={rec.tone} title={rec.t}>{rec.x}</Verdict>}
            {clearBtn(['pRead'])}
          </Card>
        )}

        {!overMix && s.o2 > 0 && (
          <Card className="order-2 lg:order-none lg:flex-1">
            <SectionHead title={fill(L.marks.title, { m: tx(s.o2, s.h2) })} help={L.marks.help} className="mb-3" />
            <div className="grid grid-cols-2 gap-1.5">
              <Tile label={L.marks.max} value={<>{a14.mod}<U>m</U></>} sub={L.marks.pp14} />
              <Tile label={L.marks.deco} value={<>{a16.mod}<U>m</U></>} sub={L.marks.pp16} />
              <Tile label={L.marks.min} value={a14.minD > 0 ? <>{a14.minD}<U>m</U></> : L.marks.surface} sub={L.marks.ppMin} tone={a14.minD > 0 ? 'mid' : undefined} />
              <Tile label={L.marks.end} value={<>{a14.end}<U>m</U></>} sub={L.marks.endSub} />
            </div>
          </Card>
        )}
      </div>

      <Card className="order-3 lg:order-none lg:col-span-2">
        <SectionHead title={L.ana.title} help={L.ana.help} className="mb-3" />
        <div className="grid gap-2 lg:grid-cols-2 lg:gap-x-4">
          <Stepper label={L.ana.o} unit="% O₂" ariaLabel={L.ana.o} {...read('mo2', s.o2)} />
          <Stepper label={L.ana.h} unit="% He" ariaLabel={L.ana.h} {...read('mhe', s.h2)} />
        </div>
        {ana ? (
          <Verdict tone={ana.v} title={L.ana.v[ana.v]}>{ana.gap} {ana.hint}{ana.d && <span className="mt-1 block"><Rich text={fill(L.ana.label, { m: ana.label, d: ana.d.mod })} />{ana.d.minD > 0 && fill(L.ana.min, { d: ana.d.minD })}</span>}</Verdict>
        ) : <p className={`mt-2 ${T.small}`}>{L.ana.empty}</p>}
        {clearBtn(['mo2', 'mhe'])}
      </Card>

      <div className="order-3 lg:order-none lg:col-span-2"><HowCard title={L.how.title}><HowBlocks sections={L.how.sections} foot={L.how.foot} /></HowCard></div>

      <MobileBar onClick={() => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} tone={r.ok ? 'ok' : 'low'}
        main={r.ok ? fill(L.bar.main, { s: p1(r.stick) }) : L.bar.ko} sub={r.ok ? `${bleed ? `${fill(L.plan.bleed, { p: bar(bleed.p) })} · ` : ''}${fill(L.bar.sub, { h: bar(r.pHe), p: bar(s.p2) })}` : `${tx(s.o2, s.h2)} · ${bar(s.p2)} bar`} />
      {toast}
    </div>
  )
}
