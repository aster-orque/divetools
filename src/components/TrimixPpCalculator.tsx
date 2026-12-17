'use client'

import { useMemo, useRef } from 'react'
import type fr from '@/i18n/dictionaries/fr'
import {
  DEFAULT_STATE, MIXES, SPECS, STORAGE_KEY, density, end, findMix, idealInReality, minDepth, mod, sanitizeState, solve,
} from '@/lib/trimix-pp/engine'
import type { Gas, ModelKind, Order, PpKey, PpState, Query } from '@/lib/trimix-pp/engine'
import {
  COL, Card, Choice, CopyShare, Fold, HowBlocks, HowCard, MobileBar, Pill, Rich, SectionHead, Segmented, Stepper, SubLabel, T, TWO_COLS, Tile, U, Verdict,
  fill, makeNum, makeStepper, secondaryBtn, usePersistentState, useToast,
} from './tool-ui'
import { CompBar, FillTank, GAS_COLOR, HATCH, StepRow, mixName } from './trimix-ui'

type Labels = typeof fr.txpp
const TINY = 0.05

export default function TrimixPpCalculator({ labels: L }: { labels: Labels }) {
  const [s, setS] = usePersistentState<PpState>(STORAGE_KEY, DEFAULT_STATE, sanitizeState)
  const N = useMemo(() => makeNum(L.numberLocale), [L.numberLocale])
  const f1 = (v: number) => N.upTo(Math.round(v * 10) / 10, 1)
  const f0 = (v: number) => N.d(Math.round(v))
  const eur = (v: number) => v.toLocaleString(L.numberLocale, { style: 'currency', currency: 'EUR' })
  const { say, node: toast } = useToast(true)
  const resRef = useRef<HTMLDivElement>(null)
  // L'analyse suit le mélange visé tant qu'elle n'a pas été saisie
  const anaTouched = useRef(false)
  const follow = (n: PpState): PpState => (anaTouched.current ? n : { ...n, ao: n.o2, ah: n.h2 })
  const stp = makeStepper<PpState, PpKey>(s, setS, SPECS, N, L.stepper, (n, k) => (k === 'o2' || k === 'h2' ? follow(n) : n))
  const ana = (k: 'ao' | 'ah') => { const p = stp(k); return { ...p, onBump: (d: -1 | 1) => { anaTouched.current = true; p.onBump(d) }, onSet: (v: number) => { anaTouched.current = true; p.onSet(v) } } }
  const target = (o2: number, h2: number) => setS((p) => follow({ ...p, o2, h2 }))

  const name = (o: number, h: number) => mixName(N, o, h, L.air)
  const top = s.fc > 21.5 ? `${L.nitrox} ${f1(s.fc)}` : L.air
  const colorOf = (g: Gas) => (g === 'top' ? (s.fc > 21.5 ? GAS_COLOR.nitrox : GAS_COLOR.air) : GAS_COLOR[g])
  const gasName = (g: Gas) => (g === 'top' ? top : L.gas[g])

  const q: Query = { p1: s.p1, o1: s.o1 / 100, h1: s.h1 / 100, p2: s.p2, o2: s.o2 / 100, h2: s.h2 / 100, fc: s.fc / 100, real: s.model === 'real', c: s.model === 'perso' ? s.c / 100 : 0, T: s.T, order: s.order }
  const r = solve(q)
  const ok = r.kind === 'ok' ? r : null
  const shown = ok ? ok.steps.filter((x) => x.add >= TINY) : []
  const noOf = (g: Gas) => shown.findIndex((x) => x.gas === g) + 1
  const find = findMix(s.fd, s.fe, s.pp)

  // ── Notes du plan ──
  const notes: string[] = []
  if (ok) {
    const ir = s.model === 'perso' ? null : idealInReality(q), mix = ir ? `${f1(ir.fO2 * 100)}/${f1(ir.fHe * 100)}` : ''
    if (ir && s.model === 'real') notes.push(fill(L.notes.real, { T: f0(s.T), m: mix, w: `${f1(s.o2)}/${f1(s.h2)}` }))
    if (ir && s.model === 'ideal') notes.push(fill(L.notes.ideal, { m: mix }))
    if (s.p2 > 232) notes.push(L.notes.p232)
    if (ok.add.o2 >= TINY) notes.push(L.notes.o2)
    if (s.fc > 21.5) notes.push(L.notes.fc)
    if (s.o2 > 40 && ok.add.o2 >= TINY) notes.push(L.notes.o40)
    notes.push(fill(L.notes.heat, { T: f0(s.T) }))
  }

  // ── Repères ──
  const depthMax = mod(q.o2, 1.4), floor = minDepth(q.o2), dens = density(depthMax, q.o2, q.h2)
  const vol = (x: number) => (Math.max(0, x) * s.vol) / 1000
  const cost = ok ? { he: vol(ok.add.he) * s.pHe, o2: vol(ok.add.o2) * s.pO2, top: vol(ok.add.top) * s.pTop } : null
  const sum = cost ? cost.he + cost.o2 + cost.top : 0

  // ── Analyse ──
  const ao = s.ao / 100, ah = s.ah / 100, dO = s.ao - s.o2, dH = s.ah - s.h2, conform = Math.abs(dO) <= 1 && Math.abs(dH) <= 2
  const aMod = mod(ao, 1.4), aFloor = minDepth(ao)
  const sign = (v: number) => `${v >= 0 ? '+' : '−'}${f1(Math.abs(v))}`

  const problem = r.kind === 'bad' ? { t: L.bad.t, x: L.bad.msg[r.reason as keyof typeof L.bad.msg] ?? L.bad.other } : r.kind === 'neg' ? {
    t: fill(L.neg.t, { m: name(s.o2, s.h2), p: f0(s.p2) }),
    x: fill(L.neg.x, { w: [r.neg.includes('he') ? L.neg.he : '', r.neg.includes('top') ? L.neg.top : '', r.neg.includes('o2') ? (r.bleed === null ? fill(L.neg.o2Top, { g: s.fc > 21.5 ? L.neg.theNitrox : L.neg.theAir }) : L.neg.o2) : ''].filter(Boolean).join(', ') }),
  } : null

  const summary = () => ok ? [
    `${L.plan.title} : ${name(s.o2, s.h2)} · ${f0(s.p2)} bar`,
    s.p1 > 0 ? `${L.plan.start} : ${f0(s.p1)} bar (${name(s.o1, s.h1)})` : '',
    ...shown.map((x, i) => `${i + 1}. ${gasName(x.gas)} : + ${f1(x.addGauge)} bar → ${f0(x.after)} bar`),
  ].filter(Boolean).join('\n') : `${problem?.t} ${problem?.x}`

  return (
    <div className={TWO_COLS}>
      <div className={COL}>
        <Card>
          <SectionHead no={1} title={L.s1.title} help={L.s1.help} />
          <div className="grid grid-cols-3 gap-1.5">
            <Pill on={s.p1 === 0} onClick={() => setS((p) => ({ ...p, p1: 0, o1: 21, h1: 0 }))}>{L.s1.empty}</Pill>
            <Pill on={s.p1 > 0 && s.o1 === 21 && s.h1 === 0} onClick={() => setS((p) => ({ ...p, o1: 21, h1: 0, p1: p.p1 || 50 }))}>{L.s1.airLeft}</Pill>
            <Pill on={s.p1 > 0 && s.o1 === s.o2 && s.h1 === s.h2} onClick={() => setS((p) => ({ ...p, o1: p.o2, h1: p.h2, p1: p.p1 || 50 }))}>{L.s1.same}</Pill>
          </div>
          <div className="mt-2.5 flex flex-col gap-2">
            <Stepper label={L.s1.p1} unit="bar" ariaLabel={L.s1.p1} {...stp('p1')} />
            {s.p1 > 0 && <>
              <Stepper label={L.s1.o1} unit="% O₂" ariaLabel={L.s1.o1} {...stp('o1')} />
              <Stepper label={L.s1.h1} unit="% He" ariaLabel={L.s1.h1} {...stp('h1')} />
            </>}
            <Stepper label={L.s1.vol} sub={L.s1.volSub} unit="L" ariaLabel={L.s1.vol} {...stp('vol')} />
          </div>
          {s.p1 > 0 && s.o1 + s.h1 > 100 && <p className="mt-2 text-[13px] font-semibold text-red-700">{L.over}</p>}
        </Card>

        <Card>
          <SectionHead no={2} title={L.s2.title} help={L.s2.help} />
          <div className="mb-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {MIXES.map(([o, h]) => <Choice key={o} on={s.o2 === o && s.h2 === h} onClick={() => target(o, h)} className="py-1.5 leading-tight">{o}/{h}<small className="block text-[11px] font-medium opacity-80">{Math.floor(mod(o / 100, 1.4))} m</small></Choice>)}
          </div>
          <div className="flex flex-col gap-2">
            <Stepper label={L.s2.o2} unit="% O₂" ariaLabel={L.s2.o2} {...stp('o2')} />
            <Stepper label={L.s2.h2} unit="% He" ariaLabel={L.s2.h2} {...stp('h2')} />
            <Stepper label={L.s2.p2} unit="bar" ariaLabel={L.s2.p2} {...stp('p2')} />
          </div>
          {s.o2 + s.h2 <= 100 ? <CompBar o2={s.o2} he={s.h2} N={N} className="mt-2.5" /> : <p className="mt-2 text-[13px] font-semibold text-red-700">{L.over}</p>}
          <Fold title={L.find.title}>
            <div className="flex flex-col gap-2">
              <Stepper label={L.find.fd} unit="m" ariaLabel={L.find.fd} {...stp('fd')} />
              <Stepper label={L.find.fe} sub={L.find.feSub} unit="m" ariaLabel={L.find.fe} {...stp('fe')} />
            </div>
            <SubLabel>{L.find.pp}</SubLabel>
            <div className="grid grid-cols-3 gap-1.5">{[1.2, 1.3, 1.4].map((v) => <Choice key={v} on={s.pp === v} onClick={() => setS((p) => ({ ...p, pp: v }))}>{N.d(v, 1)}</Choice>)}</div>
            {find ? (
              <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-primary-50 px-3 py-2.5">
                <div><small className="block text-xs font-semibold text-gray-500">{L.find.res}</small><b className="text-[20px] font-extrabold tabular-nums text-black">{name(find.fo, find.fh)}</b>
                  <p className={T.small}>{minDepth(find.fo / 100) > 0 ? fill(L.find.hypo, { d: Math.ceil(minDepth(find.fo / 100)) }) : L.find.surf} · {fill(L.find.dens, { v: f1(density(s.fd, find.fo / 100, find.fh / 100)) })}</p></div>
                <button type="button" onClick={() => target(find.fo, find.fh)} className="min-h-11 shrink-0 rounded-xl bg-primary px-4 text-[14px] font-semibold text-white active:scale-[0.97]">{L.find.use}</button>
              </div>
            ) : <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-2.5 text-[13px] font-medium text-gray-700">{L.find.none}</p>}
          </Fold>
        </Card>

        <Card className="lg:flex-1">
          <SectionHead no={3} title={L.s3.title} help={L.s3.help} />
          <SubLabel first>{L.s3.order}</SubLabel>
          <Segmented<Order> ariaLabel={L.s3.order} value={s.order} onChange={(v) => setS((p) => ({ ...p, order: v }))} options={[{ v: 'he-o2', label: L.s3.heO2 }, { v: 'o2-he', label: L.s3.o2He }]} />
          <SubLabel>{L.s3.top}</SubLabel>
          <div className="mb-2 grid grid-cols-3 gap-1.5">{[21, 32, 36].map((v) => <Choice key={v} on={s.fc === v} onClick={() => setS((p) => ({ ...p, fc: v }))}>{v === 21 ? L.air : `Nx${v}`}</Choice>)}</div>
          <Stepper label={L.s3.fc} unit="% O₂" ariaLabel={L.s3.fc} {...stp('fc')} />
          <SubLabel>{L.s3.calc}</SubLabel>
          <Segmented<ModelKind> ariaLabel={L.s3.calc} value={s.model} onChange={(v) => setS((p) => ({ ...p, model: v }))} className="mb-2" options={[{ v: 'real', label: L.s3.real }, { v: 'ideal', label: L.s3.ideal }, { v: 'perso', label: L.s3.perso }]} />
          {s.model === 'real' && <Stepper label={L.s3.T} sub={L.s3.TSub} unit="°C" ariaLabel={L.s3.T} {...stp('T')} />}
          {s.model === 'perso' && <Stepper label={L.s3.c} unit="%" ariaLabel={L.s3.c} {...stp('c')} />}
          <p className={`mt-2 ${T.small}`}>{L.s3.hint[s.model]}</p>
          <button type="button" className={`${secondaryBtn} mx-auto mt-3 block px-6`} onClick={() => { anaTouched.current = false; setS({ ...DEFAULT_STATE }); say(L.reset) }}>{L.reset}</button>
        </Card>
      </div>

      <div className={COL}>
        <div ref={resRef} className="scroll-mt-24">
          <Card aria-live="polite" className={`border-l-[6px] ${ok ? 'border-l-primary' : 'border-l-red-600'}`}>
            {ok ? (
              <>
                <div className="flex flex-wrap items-end justify-between gap-x-4">
                  <div><p className="text-[12.5px] font-semibold text-gray-500">{L.plan.title}</p><p className="text-[30px] font-extrabold leading-tight tabular-nums text-black">{name(s.o2, s.h2)}<U>{f0(s.p2)} bar</U></p></div>
                </div>
                <div className="mt-2 flex gap-3 sm:gap-5">
                  <FillTank p1={s.p1} p2={s.p2} N={N} aria={L.plan.aria} className="w-[104px] shrink-0 self-center sm:w-[132px]"
                    layers={shown.map((x, i) => ({ key: x.gas, from: x.before, to: x.after, color: colorOf(x.gas), no: i + 1 }))} />
                  <ol className="min-w-0 flex-1 self-center">
                    {s.p1 > 0 && <StepRow no="0" color={HATCH} title={L.plan.start} sub={fill(L.plan.left, { m: name(s.o1, s.h1) })} rightSub={L.plan.gauge} right={<>{f0(s.p1)}<U>bar</U></>} />}
                    {ok.steps.map((x) => x.add < TINY
                      ? <StepRow key={x.gas} no="–" color="#e5e7eb" title={gasName(x.gas)} sub={L.plan.nothing} muted />
                      : <StepRow key={x.gas} no={noOf(x.gas)} color={colorOf(x.gas)} title={gasName(x.gas)} sub={`+ ${f1(x.addGauge)} bar`} rightSub={L.plan.gauge} right={<>{f0(x.after)}<U>bar</U></>} />)}
                  </ol>
                </div>
                <ul className="mt-3 space-y-1.5 rounded-xl bg-gray-50 px-3 py-3 text-[12.5px] font-medium leading-snug text-gray-600">
                  {notes.map((n) => <li key={n} className="flex gap-2"><i aria-hidden className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /><span>{n}</span></li>)}
                </ul>
                <CopyShare className="mt-3" text={summary} title={L.title} say={say} labels={L} />
              </>
            ) : (
              <>
                <p className="text-[12.5px] font-semibold text-gray-500">{r.kind === 'neg' ? L.neg.kick : L.bad.kick}</p>
                <p className="text-[22px] font-extrabold leading-tight text-black">{problem?.t}</p>
                <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-gray-700">{problem?.x}</p>
                {r.kind === 'neg' && (r.bleed === null ? <p className="mt-2 text-[14px] font-medium leading-relaxed text-gray-700"><Rich text={L.neg.never} /></p> : (
                  <>
                    <p className="mt-2 text-[14px] font-medium text-gray-700"><Rich text={fill(L.neg.bleed, { p: f0(r.bleed) })} /></p>
                    <button type="button" onClick={() => setS((p) => ({ ...p, p1: r.bleed as number }))} className="mx-auto mt-3 block min-h-12 rounded-xl bg-primary px-6 text-[15px] font-semibold text-white active:scale-[0.97]">{fill(L.neg.btn, { p: f0(r.bleed) })}</button>
                  </>
                ))}
              </>
            )}
          </Card>
        </div>

        {ok && (
          <Card>
            <SectionHead title={L.sum.title} help={L.sum.help} className="mb-3" />
            <div className="grid grid-cols-3 gap-1.5">
              {(['o2', 'he', 'top'] as const).map((g) => (
                <Tile key={g} label={<><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: colorOf(g) }} />{gasName(g)}</>} value={<>{f0(Math.max(0, ok.add[g]) * s.vol)}<U>L</U></>} sub={`${f1(ok.steps.find((x) => x.gas === g)?.addGauge ?? 0)} bar`} />
              ))}
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <Tile label={L.sum.max} value={<>{Math.floor(depthMax)}<U>m</U></>} sub={fill(L.sum.maxSub, { d: Math.floor(mod(q.o2, 1.6)) })} />
              <Tile label={L.sum.min} value={floor > 0 ? <>{Math.ceil(floor)}<U>m</U></> : L.sum.surface} sub={floor > 0 ? L.sum.hypo : L.sum.surfSub} tone={floor > 0 ? 'mid' : undefined} />
              <Tile label={L.sum.end} value={<>{Math.max(0, Math.ceil(end(depthMax, q.h2)))}<U>m</U></>} sub={L.sum.endSub} />
              <Tile label={L.sum.dens} value={<>{f1(dens)}<U>g/L</U></>} sub={dens > 6.2 ? L.sum.dens62 : dens >= 5.2 ? L.sum.dens52 : L.sum.densOk} tone={dens > 6.2 ? 'low' : dens >= 5.2 ? 'mid' : undefined} />
            </div>
            <Fold title={L.cost.title} sub={sum > 0 ? eur(sum) : L.cost.optional}>
              <div className="flex flex-col gap-2">
                <Stepper label={L.gas.he} unit="€ / m³" ariaLabel={L.cost.heAria} {...stp('pHe')} />
                <Stepper label={L.gas.o2} unit="€ / m³" ariaLabel={L.cost.o2Aria} {...stp('pO2')} />
                <Stepper label={L.cost.top} unit="€ / m³" ariaLabel={L.cost.topAria} {...stp('pTop')} />
              </div>
              {cost && sum > 0 ? <Verdict tone="ok" title={eur(sum)}>{`${L.gas.he} ${eur(cost.he)} (${f1(vol(ok.add.he))} m³) · ${L.gas.o2} ${eur(cost.o2)} (${f1(vol(ok.add.o2))} m³) · ${top} ${eur(cost.top)}`}</Verdict> : <p className={`mt-2 ${T.small}`}>{L.cost.hint}</p>}
            </Fold>
          </Card>
        )}

        <Card className="lg:flex-1">
          <SectionHead title={L.ana.title} help={L.ana.help} className="mb-3" />
          <div className="flex flex-col gap-2">
            <Stepper label={L.ana.o} unit="% O₂" ariaLabel={L.ana.o} {...ana('ao')} />
            <Stepper label={L.ana.h} unit="% He" ariaLabel={L.ana.h} {...ana('ah')} />
          </div>
          {s.ao + s.ah > 100 ? <p className="mt-2 text-[13px] font-semibold text-red-700">{L.over}</p> : (
            <>
              <Verdict tone={conform ? 'ok' : 'mid'} title={conform ? L.ana.ok : L.ana.ko}>{fill(L.ana.gap, { o: sign(dO), h: sign(dH) })}</Verdict>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                <Tile label={L.ana.label} value={<span className="whitespace-nowrap text-[13.5px] sm:text-[20px]">{name(s.ao, s.ah)}</span>} />
                <Tile label={L.sum.max} value={ao > 0 ? <>{Math.floor(aMod)}<U>m</U></> : '—'} sub={aFloor > 0 && ao > 0 ? fill(L.ana.min, { d: Math.ceil(aFloor) }) : undefined} />
                <Tile label="END" value={ao > 0 ? <>{Math.max(0, Math.ceil(end(aMod, ah)))}<U>m</U></> : '—'} />
              </div>
              {!conform && <p className={`mt-2 ${T.help}`}>{fill(L.ana.warn, { m: name(s.ao, s.ah) })}</p>}
            </>
          )}
        </Card>
      </div>

      <div className="lg:col-span-2"><HowCard title={L.how.title}><HowBlocks sections={L.how.sections} foot={L.how.foot} /></HowCard></div>

      <MobileBar onClick={() => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} tone={ok ? 'ok' : 'low'}
        main={ok ? `${name(s.o2, s.h2)} · ${f0(s.p2)} bar` : r.kind === 'neg' ? (r.bleed === null ? L.bar.never : fill(L.bar.bleed, { p: f0(r.bleed) })) : L.bar.bad}
        sub={ok ? shown.map((x) => `${gasName(x.gas)} ${f0(x.after)}`).join(' → ') : L.bar.see} />
      {toast}
    </div>
  )
}
