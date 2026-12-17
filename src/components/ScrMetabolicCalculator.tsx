'use client'

import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type fr from '@/i18n/dictionaries/fr'
import {
  DEFAULT_STATE, DEPTHS, PRESETS, SEUILS, SPECS, STORAGE_KEY, bilan, etat, fio2, niveau, pabs, profMax, qsAt, releve, sanitizeState, stabilisation, vo2Limite,
} from '@/lib/scr-metabolique/engine'
import type { MetaState, Mode } from '@/lib/scr-metabolique/engine'
import {
  COL, Card, Choice, CopyShare, Fold, HowBlocks, HowCard, LVL_TXT, MobileBar, Rich, SectionHead, Segmented, Stepper, SubLabel, T, TWO_COLS, Tile, U, Verdict,
  fill, makeNum, makeStepper, usePersistentState, useToast,
} from './tool-ui'

type Labels = typeof fr.scrmeta
/** Du repos à l'intense : bleus Orque, puis orange et rouge. */
const ZONE = ['', '#7dd3fc', '#38bdf8', '#1284c7', '#f59e0b', '#dc2626']
const SCALE = 3

/** Case ppO2 : vide = palier non relevé, valeur attendue en grisé. */
function ReadingInput({ value, display, placeholder, aria, onSet, onNext }: {
  value: number | undefined; display: (v: number) => string; placeholder: string; aria: string; onSet: (v: number | null) => void; onNext: (el: HTMLInputElement) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="flex w-[92px] shrink-0 items-baseline justify-center gap-1 rounded-xl border border-gray-200 bg-white px-2 py-2 focus-within:border-primary lg:py-1.5">
      <input inputMode="decimal" aria-label={aria} placeholder={placeholder} data-reading
        value={draft ?? (value === undefined ? '' : display(value))}
        onFocus={(e) => { setDraft(value === undefined ? '' : display(value)); e.currentTarget.select() }}
        onChange={(e) => {
          setDraft(e.target.value)
          const v = parseFloat(e.target.value.replace(',', '.').trim())
          onSet(Number.isFinite(v) ? v : null)
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') { e.preventDefault(); onNext(e.currentTarget) } }}
        className="w-full min-w-0 bg-transparent p-0 text-center text-[19px] font-extrabold tabular-nums text-black outline-none placeholder:font-semibold placeholder:text-gray-300" />
      <small className="text-xs font-semibold text-gray-500">bar</small>
    </label>
  )
}

export default function ScrMetabolicCalculator({ labels: L }: { labels: Labels }) {
  const [s, setS] = usePersistentState<MetaState>(STORAGE_KEY, DEFAULT_STATE, sanitizeState)
  const N = useMemo(() => makeNum(L.numberLocale), [L.numberLocale])
  const nf = N.d
  const { say, node: toast } = useToast(true)
  const resRef = useRef<HTMLDivElement>(null)
  const rowsRef = useRef<HTMLDivElement>(null)
  const stp = makeStepper(s, setS, SPECS, N, L.stepper)

  const fs = s.fs / 100, { qs, mode } = s
  const inPreset = (p: (typeof PRESETS)[number]) => p.o2 === s.fs && qs >= p.lo && qs <= p.hi
  const preset = PRESETS.find((p) => p.o2 === s.fs)
  const minutes = (t: number) => (!Number.isFinite(t) ? '—' : t < 1 ? '< 1 min' : `${Math.ceil(t)} min`)
  const next = (el: HTMLInputElement) => {
    const all = [...(rowsRef.current?.querySelectorAll<HTMLInputElement>('[data-reading]') ?? [])]
    const n = all[all.indexOf(el) + 1]
    if (n) n.focus()
    else el.blur()
  }

  const list = DEPTHS.map((d) => {
    const pp = s.pp[d]
    return { d, pp, r: pp === undefined ? null : releve(fs, qs, d, pp, { mode, tol: s.tol }) }
  })
  const good = list.flatMap(({ d, r }) => (r?.ok ? [{ d, ...r }] : []))
  const b = bilan(good.map((r) => r.v))
  const lim = vo2Limite(fs, qs, s.hyp / 100)

  // ── Marge de la buse ──
  const head = fill(L.m.head, { v: nf(lim, 2), h: s.hyp })
  let margin: { tone: 'ok' | 'mid' | 'low'; t: string; x: string }
  if (lim <= 0) margin = { tone: 'low', t: L.m.koT, x: fill(L.m.ko, { o: s.fs }) }
  else if (!b) margin = { tone: 'ok', t: L.m.t, x: head }
  else {
    const fiMax = fio2(fs, qs, b.max), ln = fill(L.m.line, { v: nf(b.max, 2), f: nf(fiMax * 100, 1) })
    margin = b.max >= lim ? { tone: 'low', t: L.m.lowT, x: `${head} ${ln}` }
      : lim / b.max < 1.3 || etat(fiMax, s.hyp / 100, s.vig / 100) !== 'ok' ? { tone: 'mid', t: L.m.midT, x: `${head} ${ln} ${L.m.mid}` }
        : { tone: 'ok', t: L.m.okT, x: `${head} ${ln}` }
  }
  const efforts = ([[0, 0.3], [1, 1], [2, 2], [3, 2.5]] as [number, number][]).map(([i, v]) => ({ n: L.e.names[i], v, me: false }))
  if (b) efforts.push({ n: L.e.me, v: b.max, me: true })
  efforts.sort((x, y) => x.v - y.v)

  const pc = (v: number) => `${Math.min(100, (v / SCALE) * 100)}%`
  const summary = () => [
    fill(L.copyTpl.l1, { o: s.fs, q: nf(qs, 1) }),
    ...good.map((r) => `${r.d} m : ppO2 ${nf(r.fi * r.P, 2)} bar, VO2 ${nf(r.v, 2)} L/min`),
    b ? fill(L.copyTpl.l2, { v: nf(b.moy, 2), n: L.levels[niveau(b.moy) - 1] }) : '',
    `${margin.t} : ${margin.x.replace(/\*\*/g, '')}`,
  ].filter(Boolean).join('\n')

  return (
    <div className={TWO_COLS}>
      <div className={COL}>
        <Card>
          <SectionHead no={1} title={L.s1.title} help={L.s1.help} />
          <div className="mb-2.5 grid grid-cols-4 gap-1.5">
            {PRESETS.map((p) => (
              <Choice key={p.o2} on={inPreset(p)} onClick={() => setS((q) => ({ ...q, fs: p.o2, qs: Math.round(((p.lo + p.hi) / 2) * 10) / 10 }))} className="py-1.5 leading-tight">
                Nx{p.o2}<small className="block whitespace-nowrap text-[11px] font-medium opacity-80">{nf(p.lo, 1)}–{nf(p.hi, 1)}</small>
              </Choice>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Stepper label={L.s1.fs} sub={L.s1.fsSub} unit="% O₂" ariaLabel={L.s1.fsAria} {...stp('fs')} />
            <Stepper label={L.s1.qs} sub={L.s1.qsSub} unit="L/min" ariaLabel={L.s1.qsAria} {...stp('qs')} />
          </div>
          <p className={`mt-2 ${T.small}`}>
            {preset && mode === 'fixe' && (qs < preset.lo || qs > preset.hi) && <span className="text-amber-700">{fill(L.s1.out, { o: preset.o2, a: nf(preset.lo, 1), b: nf(preset.hi, 1) })} </span>}
            <Rich text={fill(L.s1.ref, { f: nf(fio2(fs, qs, 1) * 100, 1), s: mode === 'suit' ? L.s1.surf : '' })} />
          </p>
          <Fold title={L.adv.title}>
            <SubLabel first>{L.adv.reg}</SubLabel>
            <Segmented<Mode> ariaLabel={L.adv.reg} value={mode} onChange={(v) => setS((p) => ({ ...p, mode: v }))} className="mb-2"
              options={[{ v: 'fixe', label: L.adv.fixed, sub: L.adv.fixedSub }, { v: 'suit', label: L.adv.follow, sub: L.adv.followSub }]} />
            <div className="flex flex-col gap-2">
              <Stepper label={L.adv.vl} sub={L.adv.vlSub} unit="L" ariaLabel={L.adv.vl} {...stp('vl')} />
              <Stepper label={L.adv.tol} sub={L.adv.tolSub} unit="bar" ariaLabel={L.adv.tol} {...stp('tol')} />
              <Stepper label={L.adv.hyp} sub={L.adv.hypSub} unit="% O₂" ariaLabel={L.adv.hyp} {...stp('hyp')} />
              <Stepper label={L.adv.vig} sub={L.adv.vigSub} unit="% O₂" ariaLabel={L.adv.vig} {...stp('vig')} />
            </div>
          </Fold>
        </Card>

        <Card className="lg:flex-1">
          <SectionHead no={2} title={L.s2.title} help={L.s2.help} />
          <div ref={rowsRef} className="flex flex-col gap-1.5">
            {list.map(({ d, pp, r }) => {
              const q = qsAt(qs, d, mode), exp = fio2(fs, q, 1)
              return (
                <div key={d} className="flex items-center gap-3 rounded-xl border-l-4 bg-gray-50 py-1.5 pl-2.5 pr-3 lg:py-1" style={{ borderLeftColor: r?.ok ? ZONE[r.n] : r ? '#dc2626' : 'transparent' }}>
                  <div className="w-12 shrink-0 text-[16px] font-extrabold tabular-nums leading-tight text-black">{d} m<small className="block text-xs font-medium text-gray-500">{nf(pabs(d), 1)} bar</small></div>
                  <ReadingInput value={pp} display={(v) => nf(v, 2)} placeholder={exp > 0 ? nf(exp * pabs(d), 2) : ''} aria={fill(L.s2.aria, { d })} onNext={next}
                    onSet={(v) => setS((p) => { const n = { ...p.pp }; if (v === null) delete n[d]; else n[d] = v; return { ...p, pp: n } })} />
                  <div className="min-w-0 flex-1 text-right text-[12px] font-medium leading-snug text-gray-500">
                    {!r ? fill(L.s2.wait, { m: minutes(stabilisation(s.vl, d, q, 1)) })
                      : !r.ok ? (
                        <><b className="block text-red-700">{r.err === 'haute' ? fill(L.s2.high, { v: nf(r.ppMax, 2) }) : L.s2.low}</b>{r.err === 'haute' ? L.s2.highSub : L.s2.lowSub}</>
                      ) : (
                        <>
                          <b className="block text-[15px] font-extrabold tabular-nums text-black">{nf(r.v, 2)} <span className="text-xs font-semibold text-gray-500">L/min</span></b>
                          FiO₂ {nf(r.fi * 100, 1)} % · {L.levels[r.n - 1]}
                          {s.tol > 0 && <span className="block">{fill(L.s2.band, { a: nf(r.lo, 1), b: nf(r.hi, 1) })}</span>}
                          {r.suspect && <span className="block text-amber-700">{r.suspect === 'haute' ? L.s2.susHigh : L.s2.susLow}</span>}
                          {(pp as number) > 1.6 ? <span className="block font-bold text-red-700">{fill(L.s2.over, { v: nf(1.6, 1) })}</span> : (pp as number) > 1.4 ? <span className="block text-amber-700">{fill(L.s2.over, { v: nf(1.4, 1) })}</span> : null}
                        </>
                      )}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-2 flex items-start justify-between gap-3">
            <p className={T.small}>{L.s2.note}</p>
            <button type="button" onClick={() => setS((p) => ({ ...p, pp: {} }))} className="min-h-10 shrink-0 text-[13px] font-semibold text-primary hover:underline">{L.s2.clear}</button>
          </div>
        </Card>
      </div>

      <div className={COL}>
        <div ref={resRef} className="scroll-mt-24 lg:flex lg:flex-1 lg:flex-col">
          <Card aria-live="polite" className="lg:flex lg:flex-1 lg:flex-col border-l-[6px] border-l-primary">
            <p className="text-[12.5px] font-semibold text-gray-500">{b && b.n > 1 ? fill(L.r.capN, { n: b.n }) : L.r.cap}</p>
            {!b ? (
              <div className="my-3 rounded-xl bg-gray-50 px-4 py-6 text-center lg:flex lg:flex-1 lg:flex-col lg:justify-center">
                <svg width="40" height="40" viewBox="0 0 48 48" fill="none" stroke="#9ca3af" strokeWidth="3" className="mx-auto mb-2" aria-hidden><circle cx="24" cy="26" r="15" /><path d="M24 26l7-8" strokeLinecap="round" /><path d="M20 6h8" /></svg>
                <p className={T.help}>{L.r.empty}</p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-end justify-between gap-x-3">
                  <p className="text-[46px] font-extrabold leading-[1.1] tabular-nums text-black">{nf(b.moy, 2)}<U>L/min</U></p>
                  <span className="mb-2 rounded-full px-3 py-1 text-[13px] font-bold text-black" style={{ background: `${ZONE[niveau(b.moy)]}33` }}>{L.levels[niveau(b.moy) - 1]}</span>
                </div>
                <p className={T.help}>{fill(L.r.hour, { v: nf(b.moy * 60) })}</p>
                {b.n > 1 && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Tile label={L.r.min} value={<>{nf(b.min, 2)}<U>L/min</U></>} /><Tile label={L.r.max} value={<>{nf(b.max, 2)}<U>L/min</U></>} />
                  </div>
                )}
                <div className="mt-4 space-y-2 text-[13px] font-semibold tabular-nums" aria-hidden>
                  {good.map((r) => (
                    <div key={r.d} className="flex items-center gap-2">
                      <span className="w-9 shrink-0 text-gray-600">{r.d} m</span>
                      <div className="relative h-4 flex-1 rounded bg-gray-100">
                        <i className="absolute inset-y-0 left-0 rounded transition-[width] duration-300" style={{ width: pc(r.v), background: ZONE[r.n] }} />
                        {s.tol > 0 && <i className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded bg-black/60" style={{ left: pc(r.lo), width: `calc(${pc(r.hi)} - ${pc(r.lo)})` }} />}
                      </div>
                      <span className="w-9 shrink-0 text-right text-black">{nf(r.v, 2)}</span>
                    </div>
                  ))}
                  <div className="relative mx-11 h-4 text-[11px] font-medium text-gray-500">
                    {[0, ...SEUILS, SCALE].map((v) => <span key={v} className="absolute -translate-x-1/2" style={{ left: pc(v) }}>{N.upTo(v, 1)}</span>)}
                  </div>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-gray-500">
                  {L.levels.map((n, i) => <span key={n}><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-[-1px]" style={{ background: ZONE[i + 1] }} />{n}</span>)}
                  {s.tol > 0 && <span><i className="mr-1.5 inline-block h-[3px] w-3.5 rounded bg-black/60 align-[3px]" />{L.r.band}</span>}
                </div>
              </>
            )}
            <Verdict tone={margin.tone} title={margin.t}><Rich text={margin.x} /></Verdict>
            <CopyShare className="mt-3 lg:mt-auto lg:pt-3" text={summary} title={L.title} say={say} labels={L} />
          </Card>
        </div>

        <Card>
          <SectionHead title={L.e.title} help={L.e.help} className="mb-3" />
          <div className="overflow-hidden rounded-xl border border-gray-200">
            <table className="w-full text-[13.5px] tabular-nums">
              <thead className="bg-gray-50 text-xs font-semibold text-gray-500"><tr>{L.e.cols.map((c, i) => <th key={c} className={`px-3 py-2 ${i ? 'text-right' : 'text-left'}`}>{c}</th>)}</tr></thead>
              <tbody className="font-bold text-black">
                {efforts.map(({ n, v, me }) => {
                  const fi = fio2(fs, qs, v), empty = !(fi > 0) || v >= qs, c = etat(fi, s.hyp / 100, s.vig / 100)
                  return (
                    <tr key={n} className={`border-t border-gray-100 ${me ? 'bg-primary-50' : ''}`}>
                      <td className="px-3 py-2 lg:py-2.5">{n}<small className="block text-xs font-medium text-gray-500">{nf(v, 1)} L/min</small></td>
                      {empty ? <td colSpan={2} className="px-3 text-right text-red-700">{L.e.empty}</td> : (
                        <>
                          <td className={`px-3 text-right ${c === 'ok' ? '' : LVL_TXT[c]}`}>{nf(fi * 100, 1)} %{c !== 'ok' && <small className="block text-xs font-medium">{c === 'low' ? L.e.hypo : L.e.watch}</small>}</td>
                          <td className="px-3 text-right">{Math.floor(profMax(fs, qs, v, 1.6, mode))} m</td>
                        </>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className={`mt-2 ${T.small}`}>{L.e.note}</p>
        </Card>
        <HowCard title={L.how.title}><HowBlocks sections={L.how.sections} foot={L.how.foot} /></HowCard>
      </div>

      <MobileBar onClick={() => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} tone={b ? margin.tone : 'ok'}
        main={b ? `${nf(b.moy, 2)} L/min` : L.bar.empty} sub={b ? L.bar.sub : L.bar.emptySub} right={b ? L.levels[niveau(b.moy) - 1] : undefined} />
      {toast}
    </div>
  )
}
