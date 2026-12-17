'use client'

import { useMemo, useRef, useState } from 'react'
import type fr from '@/i18n/dictionaries/fr'
import {
  DEFAULT_STATE, GAS, MIXES, RESET_LOG, SPECS, STORAGE_KEY, VOLUMES, densityAt, doneList, idealOutcome, m3, mod, plan as solve, sanitizeState,
} from '@/lib/trimix-masse/engine'
import type { AddKey, GasKey, MasseKey, MasseState, PlanInput, TopGas } from '@/lib/trimix-masse/engine'
import {
  COL_OPEN, Card, Choice, CopyShare, Fold, HowBlocks, HowCard, MobileBar, Pill, Rich, SectionHead, Segmented, Stepper, SubLabel, T, TWO_COLS, Tile, U, Verdict,
  fill, makeNum, makeStepper, secondaryBtn, usePersistentState, useToast,
} from './tool-ui'
import { CompBar, GAS_COLOR, StepRow, mixName } from './trimix-ui'

type Labels = typeof fr.txmasse
const COLOR: Record<GasKey, string> = { he: GAS_COLOR.he, o2: GAS_COLOR.o2, air: GAS_COLOR.air, n2: GAS_COLOR.n2 }
const primaryBtn = 'min-h-11 rounded-xl bg-primary px-4 text-[14px] font-semibold text-white transition-transform active:scale-[0.97]'

export default function TrimixWeightCalculator({ labels: L }: { labels: Labels }) {
  const [s, setS] = usePersistentState<MasseState>(STORAGE_KEY, DEFAULT_STATE, sanitizeState)
  const N = useMemo(() => makeNum(L.numberLocale), [L.numberLocale])
  const n0 = (v: number) => N.d(Math.round(v)), n1 = (v: number) => N.d(v, 1)
  const g = (v: number) => `${n0(v)} g`, kg = (v: number) => `${N.d(v / 1000, 3)} kg`
  const eur = (v: number) => v.toLocaleString(L.numberLocale, { style: 'currency', currency: 'EUR' })
  const { say, node: toast } = useToast(true)
  const resRef = useRef<HTMLDivElement>(null)
  const [read, setRead] = useState('')
  const [low, setLow] = useState(false)
  const noLog = { log: [], accept: false }
  const stp = makeStepper<MasseState, MasseKey>(s, setS, SPECS, N, L.stepper, (n, k) => (RESET_LOG.includes(k) ? { ...n, ...noLog } : n))
  const name = (o: number, h: number) => mixName(N, o, h, L.gas.air)
  const toResult = () => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const tare = s.tare * 1000, withTare = s.tare > 0
  const badT = s.fo2 + s.fhe > 100, badR = s.ro2 + s.rhe > 100
  const inp: PlanInput = { V: s.V, Tc: s.Tc, Pf: s.Pf, fo2: s.fo2 / 100, fhe: s.fhe / 100, Pr: s.Pr, ro2: s.ro2 / 100, rhe: s.rhe / 100, top: s.top, order: s.order, Tw: s.Tw, tare, Pmax: s.Pmax, ideal: false }
  const done = doneList(s.log, tare), r = solve(inp, done)
  const view: 'bad' | 'over' | 'ko' | 'plan' = badT || badR ? 'bad' : !r.ok && done.length && !r.small && !s.accept ? 'over' : !r.ok && !done.length ? 'ko' : 'plan'
  const scale = (v: number) => (withTare ? kg(v) : g(v - tare))
  const last = s.log.length ? s.log[s.log.length - 1].scale : tare

  // ── Pesées ──
  const commit = () => {
    const v = parseFloat(read.replace(/\s/g, '').replace(',', '.')), st = r.steps[0]
    if (!Number.isFinite(v) || !st) return
    const abs = withTare ? v * 1000 : v + tare
    if (abs <= last) { setLow(true); return }
    setS((p) => ({ ...p, accept: false, log: [...p.log, { gas: st.gas, scale: abs, plan: st.scale }] }))
    setRead(''); setLow(false)
  }
  const undo = () => setS((p) => { const l = p.log[p.log.length - 1]; return { ...p, accept: false, Pf: l?.pf0 ?? p.Pf, log: p.log.slice(0, -1) } })
  const clear = () => setS((p) => ({ ...p, ...noLog, Pf: p.log.find((l) => l.pf0)?.pf0 ?? p.Pf }))
  const raise = (to: number) => setS((p) => ({ ...p, Pf: to, log: p.log.map((l, i) => (i === p.log.length - 1 && !l.pf0 ? { ...l, pf0: p.Pf } : l)) }))
  const bleedTo = Math.floor(r.bleedTo ?? 0)
  const restart = () => setS((p) => ({ ...p, ...noLog, Pr: bleedTo, ro2: Math.round(1000 * (r.bleedMix?.o2 ?? 0)) / 10, rhe: Math.round(1000 * (r.bleedMix?.he ?? 0)) / 10, tare: 0 }))
  const why = (map: Record<AddKey, string>) => r.neg.map((k) => (k === 'top' && s.top === 'air' ? L.topAir[map === L.over.what ? 'over' : 'ko'] : map[k])).join(` ${L.and} `)
  const up = r.raiseTo ? Math.ceil(r.raiseTo) : 0

  const doneRows = done.map((d, i) => {
    const diff = d.g - d.plan, ok = Math.abs(diff) <= Math.max(2, 0.01 * d.plan)
    return (
      <StepRow key={i} no="✓" color="#1284c7" title={`${L.gas[d.gas]} : ${g(d.g)}`} sub={<>{fill(L.plan.planned, { g: g(d.plan) })} · <span className={ok ? 'text-primary' : 'text-amber-700'}>{Math.abs(diff) < 0.5 ? L.plan.exact : `${diff > 0 ? '+' : '−'}${g(Math.abs(diff))}`}</span></>} rightSub={L.plan.read} right={<span className="text-[18px]">{scale(d.scale)}</span>} />
    )
  })
  const logBtns = done.length > 0 && (
    <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" className={secondaryBtn} onClick={undo}>{L.plan.undo}</button><button type="button" className={secondaryBtn} onClick={clear}>{L.plan.restart}</button></div>
  )

  const summary = () => [
    `${L.title} : ${name(s.fo2, s.fhe)} · ${N.upTo(s.Pf, 1)} bar ${fill(L.plan.atT, { t: N.upTo(s.Tc, 1) })}`,
    ...r.steps.map((x, i) => `${i + 1}. ${L.gas[x.gas]} : + ${g(x.g)} → ${withTare ? kg(x.scale) : g(x.cumG)} (≈ ${n0(x.P)} bar)`),
  ].join('\n')

  const m14 = mod(1.4, s.fo2), dens = densityAt(s.fo2 / 100, s.fhe / 100, m14, s.Tw)
  const end = Math.max(0, Math.round(((m14 + 10) * Math.max(0, 1 - s.fo2 / 100 - s.fhe / 100)) / 0.79 - 10))
  const floor = s.fo2 < 16 ? Math.ceil((0.16 / (s.fo2 / 100) - 1) * 10) : 0
  const ideal = view === 'plan' ? idealOutcome(inp) : null
  const cmp = ideal ? solve(inp).steps : []

  // ── Coût ──
  const price: Record<GasKey, number> = { he: s.cHe, o2: s.cO2, air: s.cTop, n2: s.cTop }
  const by = new Map<GasKey, number>()
  if (view === 'plan') for (const x of [...done.map((d) => ({ gas: d.gas, mol: d.g / GAS[d.gas].M })), ...r.steps]) by.set(x.gas, (by.get(x.gas) ?? 0) + x.mol)
  const cost = [...by].map(([k, n]) => ({ k, L: m3(n) * 1000, c: m3(n) * price[k] })), total = cost.reduce((a, x) => a + x.c, 0)

  const cmpRow = (t: string, a: string, b: string, hl = false) => (
    <tr key={t} className="border-t border-gray-100"><th scope="row" className={`py-2 pr-2 text-left font-semibold ${hl ? 'text-black' : 'text-gray-700'}`}>{t}</th><td className="py-2 pl-2 text-right font-bold tabular-nums text-black">{a}</td><td className="py-2 pl-2 text-right tabular-nums text-gray-600">{b}</td></tr>
  )

  return (
    <div className={TWO_COLS}>
      <div className={COL_OPEN}>
        <Card className="order-1 lg:order-none">
          <SectionHead no={1} title={L.s1.title} help={L.s1.help} />
          <div className="mb-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">{VOLUMES.map(([v, t]) => <Choice key={t} on={s.V === v} onClick={() => setS((p) => ({ ...p, ...noLog, V: v }))}>{t}</Choice>)}</div>
          <div className="flex flex-col gap-2">
            <Stepper label={L.s1.V} unit="L" ariaLabel={L.s1.V} {...stp('V')} />
            <Stepper label={L.s1.Pmax} sub={L.s1.PmaxSub} unit="bar" ariaLabel={L.s1.Pmax} {...stp('Pmax')} />
            <Stepper label={L.s1.tare} sub={L.s1.tareSub} unit="kg" ariaLabel={L.s1.tare} {...stp('tare')} />
          </div>
        </Card>

        <Card className="order-1 lg:order-none">
          <SectionHead no={2} title={L.s2.title} help={L.s2.help} />
          <div className="grid grid-cols-3 gap-1.5">
            <Pill on={s.Pr === 0} onClick={() => setS((p) => ({ ...p, ...noLog, Pr: 0, ro2: 21, rhe: 0 }))}>{L.s2.empty}</Pill>
            <Pill on={s.Pr > 0 && s.ro2 === 21 && s.rhe === 0} onClick={() => setS((p) => ({ ...p, ...noLog, ro2: 21, rhe: 0, Pr: p.Pr || 50 }))}>{L.s2.air}</Pill>
            <Pill on={s.Pr > 0 && s.ro2 === s.fo2 && s.rhe === s.fhe} onClick={() => setS((p) => ({ ...p, ...noLog, ro2: p.fo2, rhe: p.fhe, Pr: p.Pr || 50 }))}>{L.s2.same}</Pill>
          </div>
          <div className="mt-2.5 flex flex-col gap-2">
            <Stepper label={L.s2.P} unit="bar" ariaLabel={L.s2.P} {...stp('Pr')} />
            {s.Pr > 0 && <>
              <Stepper label={L.s2.o} unit="% O₂" ariaLabel={L.s2.o} {...stp('ro2')} />
              <Stepper label={L.s2.h} unit="% He" ariaLabel={L.s2.h} {...stp('rhe')} />
            </>}
          </div>
        </Card>

        <Card className="order-1 lg:order-none">
          <SectionHead no={3} title={L.s3.title} help={L.s3.help} />
          <div className="mb-2.5 grid grid-cols-5 gap-1.5">
            {MIXES.map(([o, h]) => <Choice key={`${o}-${h}`} on={s.fo2 === o && s.fhe === h} onClick={() => setS((p) => ({ ...p, fo2: o, fhe: h }))} className="py-1.5 leading-tight">{o}/{h}<small className="block text-[11px] font-medium opacity-80">{mod(1.4, o)} m</small></Choice>)}
          </div>
          <div className="flex flex-col gap-2">
            <Stepper label={L.s3.o} unit="% O₂" ariaLabel={L.s3.o} {...stp('fo2')} />
            <Stepper label={L.s3.h} unit="% He" ariaLabel={L.s3.h} {...stp('fhe')} />
            <Stepper label={L.s3.P} unit="bar" ariaLabel={L.s3.P} {...stp('Pf')} />
          </div>
          {badT ? <p className="mt-2 text-[13px] font-semibold text-red-700">{L.sum100}</p> : <CompBar o2={s.fo2} he={s.fhe} N={N} className="mt-2.5" />}
        </Card>

        <Card className="order-1 lg:order-none lg:flex lg:flex-1 lg:flex-col">
          <SectionHead no={4} title={L.s4.title} help={L.s4.help} />
          <SubLabel first>{L.s4.top}</SubLabel>
          <Segmented<TopGas> ariaLabel={L.s4.top} value={s.top} onChange={(v) => setS((p) => ({ ...p, top: v }))} options={[{ v: 'air', label: L.s4.air }, { v: 'n2', label: L.s4.n2 }]} />
          <SubLabel>{L.s4.order}</SubLabel>
          <Segmented<'he' | 'o2'> ariaLabel={L.s4.order} value={s.order} onChange={(v) => setS((p) => ({ ...p, order: v }))} options={[{ v: 'he', label: L.s4.heO2 }, { v: 'o2', label: L.s4.o2He }]} />
          <div className="mt-2.5 flex flex-col gap-2">
            <Stepper label={L.s4.Tc} sub={L.s4.TcSub} unit="°C" ariaLabel={L.s4.Tc} {...stp('Tc')} />
            <Stepper label={L.s4.Tw} unit="°C" ariaLabel={L.s4.Tw} {...stp('Tw')} />
          </div>
          <button type="button" className={`${secondaryBtn} mx-auto mt-3 block px-6 lg:mb-auto lg:mt-auto`} onClick={() => { setS({ ...DEFAULT_STATE, log: [] }); setRead(''); say(L.reset) }}>{L.reset}</button>
        </Card>
      </div>

      <div className={COL_OPEN}>
        <div ref={resRef} className="order-2 scroll-mt-24 lg:order-none">
          <Card aria-live="polite" className={`border-l-[6px] ${view === 'plan' ? 'border-l-primary' : view === 'over' ? 'border-l-amber-500' : 'border-l-red-600'}`}>
            {view === 'bad' && <><p className="text-[12.5px] font-semibold text-gray-500">{L.plan.title}</p><p className="mt-1 text-[21px] font-extrabold leading-tight text-red-700">{L.ko.mix}</p><p className="mt-1.5 text-[14px] font-medium text-gray-700">{badT ? L.ko.mixT : L.ko.mixR}</p></>}

            {view === 'ko' && (
              <>
                <p className="text-[12.5px] font-semibold text-gray-500">{L.plan.title} · {name(s.fo2, s.fhe)}</p>
                <p className="mt-1 text-[21px] font-extrabold leading-tight text-red-700">{L.ko.title}</p>
                <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-gray-700">{fill(L.ko.why, { w: why(L.ko.what) })}</p>
                {r.keep === -1 ? <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-gray-700"><Rich text={L.ko.poor} /></p>
                  : bleedTo > 0 ? <><p className="mt-1.5 text-[14px] font-medium leading-relaxed text-gray-700"><Rich text={fill(L.ko.bleed, { p: n0(bleedTo) })} /></p><button type="button" className={`${primaryBtn} mx-auto mt-3 block`} onClick={() => setS((p) => ({ ...p, Pr: bleedTo }))}>{fill(L.ko.btn, { p: n0(bleedTo) })}</button></>
                    : <p className="mt-1.5 text-[14px] font-medium text-gray-700">{L.ko.empty}</p>}
              </>
            )}

            {view === 'over' && (
              <>
                <p className="text-[12.5px] font-semibold text-gray-500">{L.plan.title} · {name(s.fo2, s.fhe)}</p>
                <p className="mt-1 text-[21px] font-extrabold leading-tight text-amber-700">{fill(L.over.title, { w: why(L.over.what) })}</p>
                <ol className="mt-1">{doneRows}</ol>
                <p className="mt-2 text-[14px] font-medium leading-relaxed text-gray-700">{fill(L.over.x, { m: name(s.fo2, s.fhe), p: n0(s.Pf) })}</p>
                <div className="mt-2.5 flex flex-col gap-2 text-[13.5px] font-medium leading-relaxed text-gray-700">
                  {up > 0 && <div className="rounded-xl bg-gray-50 p-3"><Rich text={fill(up <= s.Pmax ? L.over.up : L.over.upNo, { p: n0(up), m: n0(s.Pmax) })} />{up <= s.Pmax && <button type="button" className={`${primaryBtn} mx-auto mt-2 block`} onClick={() => raise(up)}>{fill(L.over.upBtn, { p: n0(up) })}</button>}</div>}
                  {bleedTo > 0 && r.bleedMix && <div className="rounded-xl bg-gray-50 p-3"><Rich text={fill(L.over.bleed, { p: n0(bleedTo), o: n1(100 * r.bleedMix.o2), h: n1(100 * r.bleedMix.he) })} /><button type="button" className={`${secondaryBtn} mx-auto mt-2 block px-5`} onClick={restart}>{fill(L.over.bleedBtn, { p: n0(bleedTo) })}</button></div>}
                  {r.drift && <div className="rounded-xl bg-gray-50 p-3"><Rich text={fill(L.over.go, { o: n1(100 * r.drift.fo2), h: n1(100 * r.drift.fhe), p: n0(r.drift.P) })} />{r.drift.P > s.Pmax ? ` ${L.over.goNo}` : <button type="button" className={`${secondaryBtn} mx-auto mt-2 block px-5`} onClick={() => setS((p) => ({ ...p, accept: true }))}>{L.over.goBtn}</button>}</div>}
                </div>
                {logBtns}
              </>
            )}

            {view === 'plan' && (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-[12.5px] font-semibold text-gray-500">{done.length ? L.plan.left : L.plan.total}</p><p className="text-[38px] font-extrabold leading-[1.1] tabular-nums text-black">{n0(r.gTotal - r.gDone)}<U>g</U></p></div>
                  <div className="text-right"><p className="text-[12.5px] font-semibold text-gray-500">{name(s.fo2, s.fhe)}</p><p className="text-[22px] font-extrabold leading-tight tabular-nums text-black">{N.upTo(s.Pf, 1)}<U>bar</U></p><p className={T.small}>{fill(L.plan.atT, { t: N.upTo(s.Tc, 1) })}</p></div>
                </div>
                {s.Pf > s.Pmax && <Verdict tone="low" title={L.plan.maxT}>{fill(L.plan.maxX, { p: n0(s.Pf), m: n0(s.Pmax) })}</Verdict>}
                {!r.steps.length && !done.length ? <Verdict tone="ok" title={L.plan.noneT}>{L.plan.noneX}</Verdict> : (
                  <>
                    {!done.length && <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2.5 text-[13px] font-medium text-gray-600"><span>{withTare ? L.plan.start : L.plan.tare}</span><b className="shrink-0 text-[16px] font-extrabold tabular-nums text-black">{withTare ? kg(tare) : '0 g'}</b></div>}
                    {r.drift && <Verdict tone={r.small ? 'ok' : 'mid'} title={r.small ? L.plan.small : L.plan.drift}>{fill(L.plan.driftX, { o: n1(100 * r.drift.fo2), h: n1(100 * r.drift.fhe), p: n0(r.drift.P) })}</Verdict>}
                    <ol className="mt-1">
                      {doneRows}
                      {r.steps.map((x, i) => {
                        const tol = r.tol[x.gas]
                        return (
                          <StepRow key={x.gas} no={done.length + i + 1} color={COLOR[x.gas]} title={`${L.gas[x.gas]} : ${x.more ? `${L.plan.more} ` : ''}+ ${g(x.g)}`} rightSub={L.plan.scale} right={withTare ? <>{N.d(x.scale / 1000, 3)}<U>kg</U></> : <>{n0(x.cumG)}<U>g</U></>}
                            sub={`${fill(L.plan.gauge, { p: n0(x.P) })}${tol ? ` · ${fill(L.plan.tol, { g: n0(Math.max(1, Math.floor(tol))) })}` : ''}`}>
                            {i === 0 && (
                              <form className="mt-2.5 rounded-xl bg-gray-50 px-3 py-2.5" onSubmit={(e) => { e.preventDefault(); commit() }}>
                                <label htmlFor="mass-read" className="text-[12.5px] font-semibold text-gray-600">{L.plan.log}</label>
                                <div className="mt-1.5 flex items-center gap-2">
                                  <input id="mass-read" inputMode="decimal" autoComplete="off" value={read} onChange={(e) => { setRead(e.target.value); setLow(false) }} placeholder={withTare ? N.d(x.scale / 1000, 3) : n0(x.cumG)} aria-invalid={low}
                                    className={`min-h-11 w-full min-w-0 rounded-xl border bg-white px-3 text-[17px] font-bold tabular-nums text-black outline-none placeholder:font-medium placeholder:text-gray-400 focus:border-primary ${low ? 'border-red-500' : 'border-gray-200'}`} />
                                  <span className="text-[13px] font-semibold text-gray-500">{withTare ? 'kg' : 'g'}</span>
                                  <button type="submit" className={primaryBtn}>{L.plan.note}</button>
                                </div>
                                {low && <p className="mt-1.5 text-[12.5px] font-semibold text-red-700">{fill(L.plan.low, { v: scale(last) })}</p>}
                              </form>
                            )}
                          </StepRow>
                        )
                      })}
                    </ol>
                    {done.length > 0 && !r.steps.length && <Verdict tone="ok" title={L.plan.endT}>{r.drift && !r.small ? L.plan.endDrift : L.plan.endX}</Verdict>}
                    {logBtns}
                    <p className={`mt-3 ${T.help}`}>{done.length ? L.plan.foot2 : L.plan.foot1}</p>
                    {r.steps.length > 0 && !done.length && <CopyShare className="mt-3" text={summary} title={L.title} say={say} labels={L} />}
                  </>
                )}
              </>
            )}
          </Card>
        </div>

        {view === 'plan' && <>
          <Card className="order-2 lg:order-none">
            <SectionHead title={L.mix.title} help={L.mix.help} className="mb-3" />
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              <Tile label={L.mix.max} value={<>{m14}<U>m</U></>} sub={fill(L.mix.maxSub, { d: mod(1.6, s.fo2) })} />
              <Tile label={fill(L.mix.end, { d: m14 })} value={<>{end}<U>m</U></>} sub={L.mix.endSub} />
              <Tile label={L.mix.min} value={floor ? <>{floor}<U>m</U></> : L.mix.surface} sub={floor ? L.mix.hypo : L.mix.surfSub} tone={floor ? 'mid' : undefined} />
              <Tile label={fill(L.mix.water, { t: N.upTo(s.Tw, 1) })} value={<>{n0(r.Pw)}<U>bar</U></>} sub={L.mix.waterSub} />
              <Tile label={fill(L.mix.dens, { d: m14 })} value={<>{n1(dens)}<U>g/L</U></>} sub={dens > 6.2 ? L.mix.dens62 : dens >= 5.2 ? L.mix.dens52 : L.mix.densOk} tone={dens > 6.2 ? 'low' : dens >= 5.2 ? 'mid' : undefined} />
              <Tile label={L.mix.mass} value={<>{N.d(r.mFin / 1000, 2)}<U>kg</U></>} sub={L.mix.massSub} />
            </div>
            <p className={`mt-3 ${T.help}`}><Rich text={fill(L.mix.sens, { h: N.d(r.sensHe, 2), o: N.d(10 * r.sensO2, 2) })} />{r.sensHe > 0.25 && ` ${L.mix.sensSmall}`}</p>
          </Card>

          <Card className="order-2 lg:order-none">
            <SectionHead title={L.why.title} help={ideal ? L.why.help : L.why.alt} className={ideal ? 'mb-2' : 'mb-0'} />
            {ideal && (
              <>
                <table className="w-full text-[13px]"><thead><tr className="text-xs font-semibold text-gray-500"><th /><th scope="col" className="pb-1.5 pl-2 text-right">{L.why.tool}</th><th scope="col" className="pb-1.5 pl-2 text-right">{L.why.ideal}</th></tr></thead>
                  <tbody>
                    {cmp.map((x) => { const i = ideal.steps.find((t) => t.gas === x.gas); return cmpRow(fill(L.why.add, { g: L.gas[x.gas] }), g(x.g), i ? g(i.g) : '—') })}
                    {cmpRow(L.why.P, `${N.upTo(s.Pf, 1)} bar`, `${n0(ideal.P)} bar`, true)}
                    {cmpRow(L.why.mix, `${N.upTo(s.fo2, 1)}/${N.upTo(s.fhe, 1)}`, `${n1(100 * ideal.fo2)}/${n1(100 * ideal.fhe)}`, true)}
                  </tbody></table>
                <p className={`mt-2 ${T.small}`}>{fill(L.why.foot, { t: N.upTo(s.Tc, 1) })}</p>
              </>
            )}
          </Card>
          <Card className="order-2 lg:order-none lg:flex-1">
            <SectionHead title={L.extra.title} className="mb-0" />
            <Fold title={L.todo.title}><ul className="grid gap-3">{L.todo.items.map((t) => <li key={t.h} className="text-[13px] font-medium leading-relaxed text-gray-600"><b className="block text-[14px] font-bold text-black">{t.h}</b>{t.t}</li>)}</ul></Fold>
            <Fold title={L.cost.title} sub={total > 0 ? eur(total) : undefined}>
              <div className="grid gap-2">
                <Stepper label={L.gas.he} unit="€/m³" ariaLabel={fill(L.cost.aria, { g: L.gas.he })} {...stp('cHe')} />
                <Stepper label={L.gas.o2} unit="€/m³" ariaLabel={fill(L.cost.aria, { g: L.gas.o2 })} {...stp('cO2')} />
                <Stepper label={L.cost.top} unit="€/m³" ariaLabel={fill(L.cost.aria, { g: L.cost.top })} {...stp('cTop')} />
              </div>
              {cost.length > 0 && <table className="mt-2.5 w-full text-[13px]"><thead><tr className="text-xs font-semibold text-gray-500"><th /><th scope="col" className="pb-1.5 text-right">{L.cost.vol}</th><th scope="col" className="pb-1.5 text-right">{L.cost.cost}</th></tr></thead>
                <tbody>{cost.map((c) => cmpRow(L.gas[c.k], `${n0(c.L)} L`, eur(c.c)))}{cmpRow(L.cost.total, '', eur(total), true)}</tbody></table>}
              <p className={`mt-2 ${T.small}`}>{L.cost.foot}</p>
            </Fold>
          </Card>
        </>}
      </div>

      <div className="order-3 lg:order-none lg:col-span-2"><HowCard title={L.how.title}><HowBlocks sections={L.how.sections} foot={L.how.foot} /></HowCard></div>

      <MobileBar onClick={toResult} tone={view === 'plan' ? 'ok' : view === 'over' ? 'mid' : 'low'}
        main={view === 'plan' ? (r.steps.length ? r.steps.map((x) => `${L.short[x.gas]} ${g(x.g)}`).join(' · ') : done.length ? L.plan.endT : L.plan.noneT) : view === 'over' ? L.bar.over : view === 'ko' ? L.ko.title : L.ko.mix}
        sub={view === 'over' ? L.bar.overSub : view === 'ko' && bleedTo > 0 ? fill(L.ko.btn, { p: n0(bleedTo) }) : `${name(s.fo2, s.fhe)} · ${N.upTo(s.Pf, 1)} bar`} />
      {toast}
    </div>
  )
}
