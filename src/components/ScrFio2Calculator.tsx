'use client'

import { useMemo, useRef } from 'react'
import type fr from '@/i18n/dictionaries/fr'
import { DEFAULT_STATE, EFFORTS, HYPOXIA, LOW, LOW_FLOW, NOZZLES, PPS, SPECS, STORAGE_KEY, calc, ppAt, sanitizeState } from '@/lib/scr-fio2/engine'
import type { ScrState } from '@/lib/scr-fio2/engine'
import {
  COL_OPEN, Card, Choice, CopyShare, HowBlocks, HowCard, MobileBar, SectionHead, Stepper, SubLabel, T, TWO_COLS, Tile, U, Verdict, ZONE_SWATCH,
  fill, makeNum, makeStepper, usePersistentState, useToast,
} from './tool-ui'
import type { Lvl } from './tool-ui'

type Labels = typeof fr.scrfio2
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9

export default function ScrFio2Calculator({ labels: L }: { labels: Labels }) {
  const [s, setS] = usePersistentState<ScrState>(STORAGE_KEY, DEFAULT_STATE, sanitizeState)
  const N = useMemo(() => makeNum(L.numberLocale), [L.numberLocale])
  const nf = N.d
  const fq = (x: number) => N.r(x, 1, 2)
  const pct = (f: number) => nf(Math.round(f * 1000) / 10, 1)
  const fmin = (m: number) => (!Number.isFinite(m) ? '—' : m < 1 ? '< 1' : nf(Math.ceil(m)))
  const { say, node: toast } = useToast(true)
  const resRef = useRef<HTMLDivElement>(null)
  const stp = makeStepper(s, setS, SPECS, N, L.stepper)

  const r = calc(s)
  const valid = Number.isFinite(r.fLo) && Number.isFinite(r.fHi) && r.fLo > 0
  const level: Lvl = valid ? r.level : 'low'
  const resKo = s.res >= s.p
  const aut = resKo ? 0 : r.aut
  const sonicKo = r.sonic < r.modSrc
  const noz = NOZZLES.find((n) => n.fs === s.fs)
  const qsMin = nf(Math.ceil(r.qsMin * 10) / 10, 1)

  const hint = !noz ? L.s1.hintFree
    : s.qs < noz.min - 1e-9 ? fill(L.s1.hintLow, { n: noz.fs, v: fq(noz.min) })
      : s.qs > noz.max + 1e-9 ? fill(L.s1.hintHigh, { n: noz.fs })
        : fill(L.s1.hintOk, { n: noz.fs, v: fq(noz.nom) })
  const alert: { tone: Lvl; t: string; x: string } = !valid || r.level === 'low'
    ? { tone: 'low', t: L.a.hypoT, x: valid ? fill(L.a.hypo, { f: pct(r.fLo), q: qsMin }) : fill(L.a.impossible, { q: qsMin }) }
    : r.level === 'mid' ? { tone: 'mid', t: L.a.poorT, x: fill(L.a.poor, { f: pct(r.fLo), q: qsMin }) }
      : s.qs < LOW_FLOW ? { tone: 'mid', t: L.a.flowT, x: fill(L.a.flow, { q: nf(LOW_FLOW, 1) }) }
        : { tone: 'ok', t: L.a.okT, x: fill(L.a.ok, { v: nf(Math.floor(r.vo2Lim * 100) / 100, 2) }) }

  const used = valid ? Math.min(100, (r.used / r.o2in) * 100) : 100
  const depths: number[] = []
  for (let d = 0; d <= Math.min(Math.max(10, Math.ceil((r.modSrc + 5) / 5) * 5), 100); d += 5) depths.push(d)
  const ppCls = (pp: number) => (pp > s.pp + 1e-9 || pp < HYPOXIA ? 'bg-red-50 text-red-700' : pp < LOW ? 'bg-amber-50 text-amber-700' : 'text-black')

  const summary = () => [
    fill(L.copyTpl.l1, { n: nf(s.fs), q: fq(s.qs) }),
    fill(L.copyTpl.l2, { a: nf(r.vmin, 2), b: nf(r.vmax, 2), f: valid ? fill(L.copyTpl.range, { a: pct(r.fLo), b: pct(r.fHi) }) : L.copyTpl.impossible }),
    fill(L.copyTpl.l3, { d: r.modSrc, pp: nf(s.pp, 1) }),
    fill(L.copyTpl.l4, { m: aut, v: nf(s.vol, 1), p: nf(s.p), r: nf(s.res) }),
    fill(L.copyTpl.l5, { d: r.sonic, m: valid ? fmin(3 * r.tauS) : '—' }),
  ].join('\n')

  return (
    <div className={TWO_COLS}>
      <div className={COL_OPEN}>
        <Card>
          <SectionHead no={1} title={L.s1.title} help={L.s1.help} />
          <SubLabel first>{L.s1.nozzles}</SubLabel>
          <div className="mb-2.5 grid grid-cols-4 gap-1.5">
            {NOZZLES.map((n) => (
              <Choice key={n.fs} on={n.fs === s.fs && s.qs >= n.min - 1e-9 && s.qs <= n.max + 1e-9} onClick={() => setS((p) => ({ ...p, fs: n.fs, qs: n.min }))} className="py-1.5 leading-tight">
                Nx{n.fs}<small className="block whitespace-nowrap text-[10.5px] font-medium tracking-tight opacity-80">{fq(n.min)}–{fq(n.max)}</small>
              </Choice>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Stepper label={L.s1.fs} sub={L.s1.fsSub} unit="% O₂" ariaLabel={L.s1.fsAria} {...stp('fs')} />
            <Stepper label={L.s1.qs} sub={L.s1.qsSub} unit="L/min" ariaLabel={L.s1.qsAria} {...stp('qs')} />
          </div>
          <p className={`mt-2 ${T.small}`}>{hint}</p>
        </Card>

        <Card>
          <SectionHead no={2} title={L.s2.title} help={L.s2.help} />
          <div className="mb-2.5 grid grid-cols-4 gap-1.5">
            {EFFORTS.map(([a, b], i) => (
              <Choice key={b} on={near(a, s.vmin) && near(b, s.vmax)} onClick={() => setS((p) => ({ ...p, vmin: a, vmax: b }))} className="py-1.5 leading-tight">
                {L.s2.levels[i]}<small className="block text-[11px] font-medium opacity-80">{nf(a, 1)}–{nf(b, 1)}</small>
              </Choice>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Stepper label={L.s2.vmin} sub={L.s2.vminSub} unit="L/min" ariaLabel={L.s2.vminAria} {...stp('vmin')} />
            <Stepper label={L.s2.vmax} sub={L.s2.vmaxSub} unit="L/min" ariaLabel={L.s2.vmaxAria} {...stp('vmax')} />
          </div>
        </Card>

        <Card>
          <SectionHead no={3} title={L.s3.title} help={L.s3.help} />
          <Stepper label={L.s3.pp} unit="bar" ariaLabel={L.s3.ppAria} {...stp('pp')} />
          <div className="mb-2.5 mt-2 grid grid-cols-3 gap-1.5">
            {PPS.map((v) => <Choice key={v} on={near(v, s.pp)} onClick={() => setS((p) => ({ ...p, pp: v }))}>{nf(v, 1)} bar</Choice>)}
          </div>
          <div className="flex flex-col gap-2">
            <Stepper label={L.s3.vol} unit="L" ariaLabel={L.s3.volAria} {...stp('vol')} />
            <Stepper label={L.s3.p} unit="bar" ariaLabel={L.s3.pAria} {...stp('p')} />
            <Stepper label={L.s3.res} sub={L.s3.resSub} unit="bar" ariaLabel={L.s3.resAria} {...stp('res')} />
          </div>
        </Card>
      </div>

      <div className={COL_OPEN}>
        <div ref={resRef} className="order-2 scroll-mt-24 lg:order-none">
          <Card aria-live="polite" className="border-l-[6px] border-l-primary">
            <p className="text-[12.5px] font-semibold text-gray-500">{L.r.cap}</p>
            <p className={`text-[44px] font-extrabold leading-[1.1] tabular-nums max-[380px]:text-[38px] ${level === 'low' ? 'text-red-700' : 'text-black'}`}>
              {!valid ? '—' : Math.abs(r.fHi - r.fLo) < 0.0005 ? pct(r.fLo) : <>{pct(r.fLo)}<span className="mx-2 text-[0.5em] font-semibold text-gray-500">{L.r.to}</span>{pct(r.fHi)}</>}
              {valid && <U>%</U>}
            </p>
            <p className={`mt-1 ${T.help}`}>
              {valid ? fill(L.r.sub, { n: nf(s.fs), q: fq(s.qs), lo: pct(r.fLo), vb: nf(r.vmax, 2), hi: pct(r.fHi), va: nf(r.vmin, 2) }) : L.r.subKo}
            </p>
            <div aria-hidden>
              <div className="relative mt-4 h-4 rounded-full bg-gray-100">
                <i className="absolute inset-y-0 left-0 rounded-l-full" style={{ width: '16%', ...ZONE_SWATCH.bad }} />
                <i className="absolute inset-y-0" style={{ left: '16%', width: '4%', ...ZONE_SWATCH.mid }} />
                {valid && <i className={`absolute inset-y-0 min-w-1.5 rounded-full transition-all duration-300 ${level === 'low' ? 'bg-red-600' : level === 'mid' ? 'bg-amber-500' : 'bg-primary'}`} style={{ left: `${r.fLo * 100}%`, width: `${Math.max(0, r.fHi - r.fLo) * 100}%` }} />}
                <i className="absolute -bottom-1 -top-1 w-[3px] -translate-x-1/2 rounded-full bg-black" style={{ left: `${s.fs}%` }} />
              </div>
              <div className="relative mt-1.5 h-4 text-[11px] font-medium tabular-nums text-gray-500">
                {[0, 16, 21, 50, 100].map((v) => (
                  <span key={v} className="absolute whitespace-nowrap" style={{ left: `${v === 21 ? 20 : v}%`, transform: v === 0 ? 'none' : v === 100 ? 'translateX(-100%)' : v === 16 ? 'translateX(-70%)' : v === 21 ? 'translateX(-10%)' : 'translateX(-50%)' }}>{v === 21 ? 20 : v}{v === 100 || v === 0 ? ' %' : ''}</span>
                ))}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium text-gray-500">
                <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] bg-primary align-[-1px]" />{L.r.lgLoop}</span>
                <span><i className="mr-1.5 inline-block h-3 w-[3px] rounded-full bg-black align-[-2px]" />{L.r.lgSrc}</span>
              </div>
            </div>
            <Verdict tone={alert.tone} title={alert.t}>{alert.x}</Verdict>
            {sonicKo && <Verdict tone="mid" title={fill(L.a.sonicT, { d: r.sonic })}>{fill(L.a.sonic, { p: nf(s.ip, 1), d: r.sonic })}</Verdict>}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Tile label={L.r.mod} value={<>{r.modSrc}<U>m</U></>} sub={fill(L.r.modSub, { n: nf(s.fs), pp: nf(s.pp, 1) })} />
              <Tile label={L.r.aut} value={<>{nf(aut)}<U>min</U></>} sub={resKo ? L.r.autKo : fill(L.r.autSub, { p: nf(s.p - s.res) })} tone={resKo ? 'low' : undefined} />
              <Tile label={L.r.modl} value={valid ? <>{r.modLoop}<U>m</U></> : '—'} sub={valid ? fill(L.r.modlSub, { f: pct(r.fHi) }) : undefined} />
              <Tile label={L.r.gas} value={<>{nf(r.gas)}<U>L</U></>} sub={fill(L.r.gasSub, { v: nf(s.vol, 1), p: nf(Math.max(0, s.p - s.res)) })} />
              <Tile label={L.r.tau} value={valid ? <>{fmin(3 * r.tauS)}<U>min</U></> : '—'} sub={valid ? fill(L.r.tauSub, { m: fmin(3 * r.tauD), d: r.modSrc }) : undefined} />
              <Tile label={L.r.son} value={<>{r.sonic}<U>m</U></>} sub={sonicKo ? L.r.sonKo : fill(L.r.sonSub, { p: nf(s.ip, 1) })} tone={sonicKo ? 'mid' : undefined} />
            </div>
          </Card>
        </div>

        <Card className="order-2 lg:order-none">
          <SectionHead title={L.b.title} className="mb-3" />
          <div className="flex h-8 overflow-hidden rounded-lg text-[13px] font-bold text-white">
            <div className={`flex items-center justify-center transition-[width] duration-300 ${valid ? 'bg-primary' : 'bg-red-600'}`} style={{ width: `${used}%` }}>{used > 18 ? `${nf(used)} %` : ''}</div>
            <div className="flex items-center justify-center bg-gray-400 transition-[width] duration-300" style={{ width: `${100 - used}%` }}>{100 - used > 18 ? `${nf(100 - used)} %` : ''}</div>
          </div>
          <dl className="mt-2.5 space-y-1.5 text-[13.5px] font-medium text-gray-600">
            {([[L.b.in, r.o2in, ''], ...(valid ? [[L.b.used, r.used, 'bg-primary'], [L.b.lost, r.lost, 'bg-gray-400']] : [[L.b.asked, r.vmax, 'bg-red-600']])] as [string, number, string][]).map(([t, v, c]) => (
              <div key={t} className="flex items-center justify-between gap-3">
                <dt>{c && <i className={`mr-2 inline-block h-2.5 w-2.5 rounded-[3px] ${c}`} />}{t}</dt><dd className="font-bold tabular-nums text-black">{nf(v, 2)} L/min</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="order-2 lg:order-none lg:flex lg:flex-1 lg:flex-col">
          <SectionHead title={L.t.title} className="mb-3" />
          <div className="overflow-hidden rounded-xl border border-gray-200">
            <table className="w-full text-center text-[13px] tabular-nums">
              <thead className="bg-gray-50 text-xs font-semibold text-gray-500"><tr>{L.t.cols.map((c) => <th key={c} className="px-1.5 py-2 leading-tight">{c}</th>)}</tr></thead>
              <tbody className="font-semibold">
                {depths.map((d) => {
                  const lim = d <= r.modSrc && d + 5 > r.modSrc
                  return (
                    <tr key={d} className={lim ? 'border-b-2 border-t border-b-primary border-t-gray-100' : 'border-t border-gray-100'}>
                      <td className="py-1.5 text-gray-700">{d} m</td>
                      {[r.fLo, r.fHi].map((f, i) => <td key={i} className={valid ? ppCls(ppAt(f, d)) : 'text-gray-400'}>{valid ? nf(ppAt(f, d), 2) : '—'}</td>)}
                      <td className={ppCls(ppAt(r.fs, d))}>{nf(ppAt(r.fs, d), 2)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className={`mt-2 ${T.small}`}>{L.t.note}</p>
          <CopyShare className="mt-3 lg:mt-auto lg:pt-3" text={summary} title={L.title} say={say} labels={L} />
        </Card>
      </div>

      <Card className="order-1 lg:order-none lg:col-span-2">
        <SectionHead no={4} title={L.s4.title} help={L.s4.help} />
        <div className="grid gap-2 lg:grid-cols-2">
          <Stepper label={L.s4.vloop} sub={L.s4.vloopSub} unit="L" ariaLabel={L.s4.vloopAria} {...stp('vloop')} />
          <Stepper label={L.s4.ip} sub={L.s4.ipSub} unit="bar" ariaLabel={L.s4.ipAria} {...stp('ip')} />
        </div>
        <p className={`mt-2 ${T.small}`}>{L.s4.hint}</p>
      </Card>

      <div className="order-3 lg:order-none lg:col-span-2"><HowCard title={L.how.title}><HowBlocks sections={L.how.sections} foot={L.how.foot} /></HowCard></div>

      <MobileBar onClick={() => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} tone={level}
        main={valid ? `FiO₂ ${pct(r.fLo)}–${pct(r.fHi)} %` : alert.t} sub={fill(L.bar, { d: r.modSrc, m: nf(aut) })} />
      {toast}
    </div>
  )
}
