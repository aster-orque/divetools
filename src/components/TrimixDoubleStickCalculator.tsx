'use client'

import { useMemo, useRef } from 'react'
import type fr from '@/i18n/dictionaries/fr'
import {
  DEFAULT_STATE, MIXES, PRESSURES, SPECS, STORAGE_KEY, bleedTo, blendDS, choose, endAtMod, litresPer, minDepth, mod, nearMixes, sanitizeState,
} from '@/lib/trimix-stick-double/engine'
import type { Blend, BlendInput, DoubleKey, DoubleState, Gas3, Method, ModelKind } from '@/lib/trimix-stick-double/engine'
import {
  COL_OPEN, Card, Choice, CopyShare, HowBlocks, HowCard, MobileBar, Pill, SectionHead, Segmented, Stepper, SubLabel, T, TWO_COLS, Tile, U, Verdict,
  fill, makeNum, makeStepper, secondaryBtn, usePersistentState, useToast,
} from './tool-ui'
import { CompBar, GAS_COLOR, StepRow, mixName } from './trimix-ui'

type Labels = typeof fr.txstick2

/** Ligne d'aspiration : air → stick 1 → oxymètre 1 → stick 2 → oxymètre 2 → compresseur. */
function IntakeLine({ m, v1, v2, L }: { m: Method; v1: string; v2: string; L: Labels['line'] }) {
  const o2: { t: string; c: string; f: string } = { t: 'O₂', c: GAS_COLOR.o2, f: '#fff' }, he: typeof o2 = { t: 'He', c: GAS_COLOR.he, f: '#000' }
  const [a, b] = m === 'n' ? [o2, he] : [he, o2]
  const stick = (x: number, g: typeof o2, n: number) => (
    <g>
      <text x={x} y={13} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="#6b7280">stick {n}</text>
      <rect x={x - 14} y={20} width={28} height={44} rx={6} fill={g.c} />
      <text x={x} y={45} textAnchor="middle" fontSize={13} fontWeight={800} fill={g.f}>{g.t}</text>
    </g>
  )
  const oxy = (x: number, n: number, v: string) => (
    <g>
      <circle cx={x} cy={68} r={16} fill="#fff" stroke="#1284c7" strokeWidth={3} />
      <text x={x} y={73} textAnchor="middle" fontSize={15} fontWeight={800} fill="#1284c7">{n}</text>
      <text x={x} y={112} textAnchor="middle" fontSize={25} fontWeight={800} fill="#000">{v}</text>
      <text x={x} y={130} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="#6b7280">{n === 1 ? (m === 'n' ? L.nitrox : L.heliair) : L.trimix}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 344 136" className="mx-auto mt-3 block w-full max-w-[460px]" role="img" aria-label={`${L.aria} ${v1}, ${v2}`}>
      <rect x={2} y={60} width={300} height={16} rx={8} fill="#f3f4f6" stroke="#e5e7eb" />
      <text x={6} y={94} fontSize={12.5} fontWeight={600} fill="#6b7280">{L.air}</text>
      <path d="M12 68h16m-5-4 5 4-5 4" stroke="#6b7280" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {stick(58, a, 1)}{oxy(118, 1, v1)}{stick(176, b, 2)}{oxy(236, 2, v2)}
      <rect x={278} y={46} width={64} height={44} rx={9} fill="#111827" />
      <text x={310} y={72} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">{L.comp}</text>
    </svg>
  )
}

export default function TrimixDoubleStickCalculator({ labels: L }: { labels: Labels }) {
  const [s, setS] = usePersistentState<DoubleState>(STORAGE_KEY, DEFAULT_STATE, sanitizeState)
  const N = useMemo(() => makeNum(L.numberLocale), [L.numberLocale])
  const n0 = (v: number) => N.d(Math.round(v)), n1 = (v: number) => N.d(v, 1)
  const { say, node: toast } = useToast(true)
  const resRef = useRef<HTMLDivElement>(null)
  const stp = makeStepper<DoubleState, DoubleKey>(s, setS, SPECS, N, L.stepper)
  const name = (o: number, h: number) => mixName(N, o, h, L.air)

  const inp: BlendInput = { p0: s.p0, o0: s.o0, h0: s.h0, p1: s.p1, o1: s.o1, h1: s.h1, lim: s.lim, model: s.model }
  const r = blendDS(inp), { pr, reco } = choose(inp, r)
  const m: Method = s.meth && r[s.meth].ok ? s.meth : reco ?? s.meth ?? 'h'
  const oxy1 = r[m].oxy1, oxy2 = r.oxy2, prec = pr[m]
  const read = (v: number | null) => (v === null ? L.closed : `${n1(v)} %`)
  const pair = (x: Blend) => (x[m].oxy1 !== null ? `${n1(x[m].oxy1 ?? 0)} ${L.then} ${n1(x.oxy2 ?? 0)} %` : `${n1(x.oxy2 ?? 0)} %`)
  const alt = blendDS({ ...inp, model: s.model === 'real' ? 'ideal' : 'real' })
  const nitro = (o: number, h: number) => 100 - o - h

  const noFirst = m === 'n' ? r.o2 <= 1e-6 : r.he <= 1e-6, noSecond = m === 'n' ? r.he <= 1e-6 : r.o2 <= 1e-6
  const g1 = m === 'n' ? L.steps.o2 : L.steps.he, g2 = m === 'n' ? L.steps.he : L.steps.o2
  const c1 = m === 'n' ? GAS_COLOR.o2 : GAS_COLOR.he, c2 = m === 'n' ? GAS_COLOR.he : GAS_COLOR.o2

  const k = litresPer(r, s.vol), lit = (x: number) => n0(Math.max(0, x) * k), share = (x: number) => fill(L.inn.share, { p: n0((Math.max(0, x) / r.dP) * 100) })
  const md = minDepth(s.o1)
  const bad = !r.ok
  const fix = bad && (r.err.some((e) => e.bleed) || (r.err.length === 0 && s.p0 > 0)) ? bleedTo(inp) : null
  const alts = bad && !r.err.some((e) => e.k === 'mix0' || e.k === 'mix1' || e.k === 'dp') ? nearMixes(inp) : []

  const summary = () => [
    `${L.title} : ${name(s.o1, s.h1)} · ${n0(s.p1)} bar (${fill(L.sum.start, { p: n0(s.p0) })}${s.p0 > 0 ? `, ${name(s.o0, s.h0)}` : ''})`,
    m === 'n' ? L.sum.n : L.sum.h,
    `${L.oxy} 1 : ${read(oxy1)}`, `${L.oxy} 2 : ${read(oxy2)}`,
    `${fill(L.sum.gas, { v: n0(s.vol) })} : O₂ ${lit(r.o2)} L, He ${lit(r.he)} L, ${L.air} ${lit(r.air)} L`, L.sum.end,
  ].join('\n')

  const method = (x: Method) => {
    const d = r[x], on = m === x, p = pr[x], over = (v: number | null) => v !== null && v > r.lim + 1e-6
    const val = (v: number | null) => <b className={`text-[20px] font-extrabold tabular-nums ${over(v) ? 'text-red-700' : 'text-black'}`}>{v === null ? <span className="text-[14px] text-gray-500">{L.closed}</span> : <>{n1(v)}<U>%</U></>}</b>
    return (
      <button key={x} type="button" aria-pressed={on} disabled={!d.ok} onClick={() => setS((q) => ({ ...q, meth: x }))}
        className={`flex min-w-0 flex-col gap-1.5 rounded-xl border p-3 text-left transition-all duration-200 ease-out-expo ${on ? 'border-primary bg-primary/[0.04] ring-1 ring-primary' : 'border-gray-200 bg-white hover:border-primary'} disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-50`}>
        <span className="flex flex-wrap items-center justify-between gap-1.5"><b className="text-[15px] font-bold text-black">{L.meth[x].name}</b>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${!d.ok ? 'bg-red-50 text-red-700' : reco === x ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}>{!d.ok ? L.meth.no : reco === x ? L.meth.best : L.meth.yes}</span></span>
        <span className="text-[12.5px] font-medium text-gray-500">{L.meth[x].sub}</span>
        <span className="flex items-end justify-between gap-2"><small className="text-xs font-semibold leading-tight text-gray-500">{L.oxy} 1<br />{L.line[x === 'n' ? 'nitrox' : 'heliair']}</small>{val(d.oxy1)}</span>
        <span className="flex items-end justify-between gap-2"><small className="text-xs font-semibold leading-tight text-gray-500">{L.oxy} 2<br />{L.line.trimix}</small>{val(oxy2)}</span>
        {p && <span className="mt-auto text-[11.5px] font-medium leading-snug text-gray-500">{fill(L.meth.prec, { o: n1(p.dO), h: n1(p.dH) })}</span>}
      </button>
    )
  }
  const row = (t: string, g: Gas3, tot: number) => (
    <tr key={t} className="border-t border-gray-100"><th scope="row" className="py-2 pr-2 text-left font-semibold text-gray-700">{t}</th>
      {[g.o, g.h, g.n, tot].map((v, i) => <td key={i} className={`py-2 pl-2 text-right tabular-nums ${i === 3 ? 'font-bold text-black' : 'text-gray-700'}`}>{r.real ? n0(v * k) : n1(v)}</td>)}</tr>
  )
  const compRow = (t: string, sub: string, o: number, h: number) => (
    <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2"><span className="text-[12.5px] font-semibold leading-tight text-gray-700">{t}<small className="block font-medium text-gray-500">{sub}</small></span><CompBar o2={Math.round(o)} he={Math.round(h)} N={N} /></div>
  )

  return (
    <div className={TWO_COLS}>
      <div className={COL_OPEN}>
        <Card className="order-1 lg:order-none">
          <SectionHead no={1} title={L.s1.title} help={L.s1.help} />
          <div className="grid grid-cols-3 gap-1.5">
            <Pill on={s.p0 === 0} onClick={() => setS((p) => ({ ...p, p0: 0, o0: 21, h0: 0 }))}>{L.s1.empty}</Pill>
            <Pill on={s.p0 > 0 && s.o0 === 21 && s.h0 === 0} onClick={() => setS((p) => ({ ...p, o0: 21, h0: 0, p0: p.p0 || 50 }))}>{L.s1.airLeft}</Pill>
            <Pill on={s.p0 > 0 && s.o0 === s.o1 && s.h0 === s.h1} onClick={() => setS((p) => ({ ...p, o0: p.o1, h0: p.h1, p0: p.p0 || 50 }))}>{L.s1.same}</Pill>
          </div>
          <div className="mt-2.5 flex flex-col gap-2">
            <Stepper label={L.s1.p} unit="bar" ariaLabel={L.s1.p} {...stp('p0')} />
            {s.p0 > 0 && <>
              <Stepper label={L.s1.o} unit="% O₂" ariaLabel={L.s1.o} {...stp('o0')} />
              <Stepper label={L.s1.h} unit="% He" ariaLabel={L.s1.h} {...stp('h0')} />
              <p className={`${T.small} ${nitro(s.o0, s.h0) < 0 ? 'text-red-700' : ''}`}>{nitro(s.o0, s.h0) < 0 ? L.over : fill(L.n2, { n: n0(nitro(s.o0, s.h0)) })}</p>
            </>}
          </div>
        </Card>

        <Card className="order-1 lg:order-none">
          <SectionHead no={2} title={L.s2.title} help={L.s2.help} />
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {MIXES.map(([o, h]) => <Choice key={`${o}-${h}`} on={s.o1 === o && s.h1 === h} onClick={() => setS((p) => ({ ...p, o1: o, h1: h }))} className="py-1.5 leading-tight">{o}/{h}<small className="block text-[11px] font-medium opacity-80">{mod(1.4, o)} m</small></Choice>)}
          </div>
          <SubLabel>{L.s2.p}</SubLabel>
          <div className="mb-2.5 grid grid-cols-3 gap-1.5">{PRESSURES.map((p) => <Choice key={p} on={s.p1 === p} onClick={() => setS((q) => ({ ...q, p1: p }))}>{p} bar</Choice>)}</div>
          <div className="flex flex-col gap-2">
            <Stepper label={L.s2.p} unit="bar" ariaLabel={L.s2.p} {...stp('p1')} />
            <Stepper label={L.s2.o} unit="% O₂" ariaLabel={L.s2.o} {...stp('o1')} />
            <Stepper label={L.s2.h} unit="% He" ariaLabel={L.s2.h} {...stp('h1')} />
          </div>
          <p className={`mt-2 ${T.small} ${nitro(s.o1, s.h1) < 0 ? 'text-red-700' : ''}`}>{nitro(s.o1, s.h1) < 0 ? L.over : fill(L.n2, { n: n0(nitro(s.o1, s.h1)) })}</p>
        </Card>

        <Card className="order-1 lg:order-none">
          <SectionHead no={3} title={L.s3.title} help={L.s3.help} />
          <Stepper label={L.s3.vol} sub={L.s3.volSub} unit="L" ariaLabel={L.s3.vol} {...stp('vol')} />
          <SubLabel>{L.s3.lim}</SubLabel>
          <Segmented<36 | 40> ariaLabel={L.s3.lim} value={s.lim} onChange={(v) => setS((p) => ({ ...p, lim: v }))} options={[{ v: 36, label: '36 % O₂' }, { v: 40, label: '40 % O₂', sub: L.s3.lim40 }]} />
          <SubLabel>{L.s3.model}</SubLabel>
          <Segmented<ModelKind> ariaLabel={L.s3.model} value={s.model} onChange={(v) => setS((p) => ({ ...p, model: v }))} options={[{ v: 'real', label: L.s3.real }, { v: 'ideal', label: L.s3.ideal }]} />
          <p className={`mt-2 ${T.small}`}>{fill(s.model === 'real' ? L.s3.realX : L.s3.idealX, { v: alt.ok ? pair(alt) : L.s3.never })}</p>
          <button type="button" className={`${secondaryBtn} mx-auto mt-3 block px-6`} onClick={() => { setS({ ...DEFAULT_STATE }); say(L.reset) }}>{L.reset}</button>
        </Card>

      </div>

      <div className={COL_OPEN}>
        <div ref={resRef} className="order-2 scroll-mt-24 lg:order-none">
          <Card aria-live="polite" className={`border-l-[6px] ${r.ok ? 'border-l-primary' : 'border-l-red-600'}`}>
            <p className="text-[12.5px] font-semibold text-gray-500">{bad ? L.ko.kick : `${L.hero.kick} · ${L.meth[m].name}`}</p>
            <p className="text-[30px] font-extrabold leading-tight tabular-nums text-black">{name(s.o1, s.h1)}<U>{fill(L.hero.at, { p: n0(s.p1) })}</U></p>
            {bad ? (
              <>
                <Verdict tone="low" title={L.ko.why}>{(r.err.length ? r.err.map((e) => fill(L.err[e.k], { v: n1(oxy2 ?? 0), l: r.lim })) : [fill(L.err.n, { l: r.lim })]).map((t) => <span key={t} className="mt-0.5 block">{t}</span>)}</Verdict>
                {fix && <Verdict tone="mid" title={fill(L.ko.bleed, { p: n0(fix.p) })}>{fill(L.ko.bleedX, { p: n0(fix.p), q: n0(s.p0) })}<button type="button" className={`${secondaryBtn} mx-auto mt-2 block px-5`} onClick={() => setS((p) => ({ ...p, p0: fix.p }))}>{fill(L.ko.btn, { p: n0(fix.p) })}</button></Verdict>}
                {alts.length > 0 && (
                  <div className="mt-3 rounded-xl bg-gray-50 p-3"><p className="text-[14px] font-bold text-black">{L.ko.near}</p><p className={T.small}>{L.ko.nearX}</p>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">{alts.map((a) => <Choice key={`${a.o1}-${a.h1}`} on={false} onClick={() => setS((p) => ({ ...p, ...a }))}>{name(a.o1, a.h1)}</Choice>)}</div></div>
                )}
              </>
            ) : (
              <>
                <IntakeLine m={m} v1={read(oxy1)} v2={read(oxy2)} L={L.line} />
                {prec && <Verdict tone="ok" title={fill(L.hero.exp, { m: name(s.o1, s.h1) })}>{fill(L.hero.range, { a: n1(prec.o[0]), b: n1(prec.o[1]), c: n1(prec.h[0]), d: n1(prec.h[1]) })}</Verdict>}
                <CopyShare className="mt-3" text={summary} title={L.title} say={say} labels={L} />
              </>
            )}
          </Card>
        </div>

        {r.ok && (
          <Card className="order-2 lg:order-none">
            <SectionHead title={L.steps.title} className="mb-1" />
            <ol>
              <StepRow no={1} color={GAS_COLOR.air} title={L.steps.cal} right={<>{N.d(20.9, 1)}<U>%</U></>}><p className={`mt-1 ${T.small}`}>{L.steps.calX}</p></StepRow>
              {noFirst ? <StepRow no={2} color={c1} title={fill(L.steps.off, { n: 1 })}><p className={`mt-1 ${T.small}`}>{fill(L.steps.offX, { g: g1 })}</p></StepRow>
                : <StepRow no={2} color={c1} title={fill(L.steps.open, { g: g1, n: 1 })} rightSub={`${L.oxy.toLowerCase()} 1`} right={<>{n1(oxy1 ?? 0)}<U>%</U></>}><p className={`mt-1 ${T.small}`}>{L.steps.open1}</p></StepRow>}
              {noSecond ? <StepRow no={3} color={c2} title={fill(L.steps.off, { n: 2 })}><p className={`mt-1 ${T.small}`}>{fill(L.steps.offX, { g: g2 })}</p></StepRow>
                : <StepRow no={3} color={c2} title={fill(L.steps.open, { g: g2, n: 2 })} rightSub={`${L.oxy.toLowerCase()} 2`} right={<>{n1(oxy2 ?? 0)}<U>%</U></>}><p className={`mt-1 ${T.small}`}>{L.steps.open2}</p></StepRow>}
              <StepRow no={4} color={GAS_COLOR.air} title={L.steps.fill} rightSub={L.steps.gauge} right={<>{n0(s.p1)}<U>bar</U></>}><p className={`mt-1 ${T.small}`}>{L.steps.fillX}</p></StepRow>
              <StepRow no={5} color={GAS_COLOR.air} title={L.steps.ana} rightSub={L.steps.want} right={`${n0(s.o1)}/${n0(s.h1)}`}><p className={`mt-1 ${T.small}`}>{L.steps.anaX}</p></StepRow>
            </ol>
          </Card>
        )}
        {s.o1 + s.h1 <= 100 && (
          <Card className={`order-2 lg:order-none ${r.ok ? 'lg:flex-1' : ''}`}>
            <SectionHead title={L.marks.title} help={L.marks.help} className="mb-3" />
            <div className="grid grid-cols-2 gap-1.5">
              <Tile label={L.marks.m14} value={<>{n0(mod(1.4, s.o1))}<U>m</U></>} />
              <Tile label={L.marks.m16} value={<>{n0(mod(1.6, s.o1))}<U>m</U></>} />
              <Tile label={L.marks.end} value={<>{n0(endAtMod(s.o1, s.h1))}<U>m</U></>} />
              <Tile label={L.marks.min} value={md > 0 ? <>{n0(md)}<U>m</U></> : L.marks.surface} tone={md > 0 ? 'mid' : undefined} />
            </div>
            {s.o1 < 16 && <Verdict tone="mid" title={L.marks.hypoT}>{L.marks.hypoX}</Verdict>}
          </Card>
        )}
      </div>

      {r.ok && (
        <Card className="order-2 lg:order-none lg:col-span-2">
          <SectionHead title={L.meth.title} help={L.meth.help} className="mb-3" />
          <div className="grid gap-2 sm:grid-cols-2">{method('h')}{method('n')}</div>
        </Card>
      )}

      {r.ok && r.stream && (
        <Card className="order-3 lg:order-none lg:col-span-2">
          <SectionHead title={L.inn.title} help={fill(r.real ? L.inn.helpReal : L.inn.help, { v: n0(s.vol) })} className="mb-3" />
          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
            {([[L.inn.o2, GAS_COLOR.o2, r.o2, share(r.o2)], [L.inn.he, GAS_COLOR.he, r.he, share(r.he)], [L.air, GAS_COLOR.air, r.air, share(r.air)], [L.inn.heliair, '#6b7280', r.heliair, L.inn.heliairX]] as const).map(([t, c, v, sub]) => (
              <Tile key={t} label={<><i aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: c }} />{t}</>} value={<>{lit(v)}<U>L</U></>} sub={sub} />
            ))}
          </div>
          <div className="mt-4 grid gap-x-7 gap-y-4 lg:grid-cols-2">
            <div className="flex flex-col justify-center gap-2">
              {s.p0 > 0 && compRow(L.inn.start, `${n0(s.p0)} bar`, s.o0, s.h0)}
              {compRow(L.inn.flow, `${lit(r.dP)} L`, r.stream.o, r.stream.h)}
              {compRow(L.inn.final, `${n0(s.p1)} bar`, s.o1, s.h1)}
            </div>
            <table className="w-full text-[13px]">
              <thead><tr className="text-xs font-semibold text-gray-500"><th scope="col" className="pb-1.5 pr-2 text-left">{r.real ? L.inn.unitReal : L.inn.unit}</th>{['O₂', 'He', 'N₂', L.inn.total].map((h) => <th key={h} scope="col" className="pb-1.5 pl-2 text-right">{h}</th>)}</tr></thead>
              <tbody>{row(L.inn.start, r.pp0, r.real ? r.P0 : s.p0)}{row(L.inn.add, r.add, r.dP)}{row(L.inn.final, r.pp1, r.real ? r.P1 : s.p1)}</tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="order-3 lg:order-none lg:col-span-2"><HowCard title={L.how.title}><HowBlocks sections={L.how.sections} foot={L.how.foot} /></HowCard></div>

      <MobileBar onClick={() => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} tone={r.ok ? 'ok' : 'low'}
        main={r.ok ? fill(L.bar.main, { a: read(oxy1), b: read(oxy2) }) : L.ko.kick} sub={`${name(s.o1, s.h1)} · ${n0(s.p1)} bar`} />
      {toast}
    </div>
  )
}
