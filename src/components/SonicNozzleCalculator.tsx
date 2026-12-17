'use client'

import { useMemo, useRef } from 'react'
import type fr from '@/i18n/dictionaries/fr'
import { DEFAULT_STATE, GASES, PRESSURES, SPECS, STORAGE_KEY, compute, flowAt, sanitizeState } from '@/lib/buse-sonique/engine'
import type { BuseState, Ref, Stage } from '@/lib/buse-sonique/engine'
import {
  COL, Card, Choice, CopyShare, HowBlocks, HowCard, MobileBar, Pill, SectionHead, Segmented, Stepper, T, TWO_COLS, U, Verdict, ZONE_FILL, ZoneDefs,
  ZoneLegend, clampTo, fill, makeNum, makeStepper, usePersistentState, useToast,
} from './tool-ui'
import type { Lvl } from './tool-ui'

type Labels = typeof fr.buse
const DI = '#1284c7', MONO = '#9ca3af'

/** Colonne d'eau : zone sonique en bleu, au-delà en hachures rouges, repère du plongeur. */
function DepthGauge({ zMax, z, aria }: { zMax: number; z: number; aria: string }) {
  const top = 14, H = 300, bot = H - 10
  const scale = Math.max(60, Math.ceil((Math.max(zMax, z) + 15) / 20) * 20)
  const y = (d: number) => top + (bot - top) * Math.min(1, Math.max(0, d / scale))
  const yl = y(Math.max(0, zMax))
  const ticks: number[] = []
  for (let d = 0; d <= scale; d += scale > 120 ? 40 : 20) ticks.push(d)
  return (
    <svg viewBox="0 0 112 300" role="img" aria-label={aria} className="mx-auto block h-[260px] w-auto sm:h-[340px]">
      <ZoneDefs />
      <rect x="32" y={top} width="72" height={bot - top} rx="8" fill="#f3f4f6" />
      <rect x="32" y={top} width="72" height={Math.max(0, yl - top)} rx="8" fill={ZONE_FILL.ok} />
      {yl < bot && <rect x="32" y={yl} width="72" height={bot - yl} fill={ZONE_FILL.bad} />}
      <line x1="28" x2="108" y1={yl} y2={yl} stroke="#dc2626" strokeWidth="2.5" strokeDasharray="5 3" />
      {ticks.map((d) => (
        <g key={d}>
          <line x1="22" x2="28" y1={y(d)} y2={y(d)} stroke="#9ca3af" />
          <text x="18" y={y(d) + 4} textAnchor="end" fontSize="10" fill="#6b7280">{d}</text>
        </g>
      ))}
      {z > 0 && (
        <g transform={`translate(68,${y(z)})`}>
          <rect x="-26" y="-10" width="52" height="20" rx="10" fill="#fff" stroke={z <= zMax ? DI : '#dc2626'} strokeWidth="2" />
          <text y="4" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#131418">{z} m</text>
        </g>
      )}
    </svg>
  )
}

export default function SonicNozzleCalculator({ labels: L }: { labels: Labels }) {
  const [s, setS] = usePersistentState<BuseState>(STORAGE_KEY, DEFAULT_STATE, sanitizeState)
  const N = useMemo(() => makeNum(L.numberLocale), [L.numberLocale])
  const nf = N.d
  const { say, node: toast } = useToast(true)
  const resRef = useRef<HTMLDivElement>(null)
  const stp = makeStepper(s, setS, SPECS, N, L.stepper)

  const comp = s.stage === 'comp'
  const R = compute(s.mono, s.p, s.ref, s.stage)
  const zMax = R.zMax, zFloor = Math.floor(Math.max(0, zMax))
  const pTxt = N.upTo(s.p, 1)

  const setStage = (stage: Stage) => setS((p) => (stage === 'comp' && p.ref === 'abs' ? { ...p, stage, p: Math.max(2, p.p - 1), ref: 'rel' } : { ...p, stage }))
  // Même pression physique quand on passe de relative à absolue
  const setRef = (ref: Ref) => setS((p) => (p.ref === ref ? p : { ...p, ref, p: clampTo(p.p + (ref === 'abs' ? 1 : -1), SPECS.p.min, SPECS.p.max) }))

  // ── Profondeur prévue ──
  let z: { tone: Lvl; t: string; x: string } | null = null
  if (s.z > 0) {
    const pct = flowAt(R, s.z), mrg = zMax - s.z, up = nf(Math.round(pct - 100))
    if (comp && mrg >= 0) z = { tone: 'ok', t: fill(L.z.compOkT, { v: up }), x: fill(L.z.compOk, { d: s.z, v: up }) }
    else if (comp) z = { tone: 'mid', t: L.z.compOverT, x: fill(L.z.compOver, { d: s.z, v: up }) }
    else if (mrg >= 5) z = { tone: 'ok', t: L.z.okT, x: fill(L.z.ok, { v: nf(Math.floor(mrg)) }) }
    else if (mrg >= 0) z = { tone: 'mid', t: L.z.edgeT, x: L.z.edge }
    else if (pct >= 95) z = { tone: 'mid', t: fill(L.z.overT, { v: nf(Math.floor(pct)) }), x: fill(L.z.over, { d: s.z, v: nf(Math.ceil(-mrg)) }) }
    else z = { tone: 'low', t: fill(L.z.lowT, { v: nf(Math.floor(pct)) }), x: fill(L.z.low, { d: s.z }) }
  }

  // ── Tableau ──
  const depths: number[] = []
  const start = comp ? 0 : Math.max(10, Math.max(0, Math.floor((zMax - 10) / 10) * 10))
  for (let d = start; depths.length < 7; d += 10) depths.push(d)
  if (s.z > 0 && !depths.includes(s.z) && s.z >= depths[0] && s.z <= depths[depths.length - 1]) depths.push(s.z)
  depths.sort((a, b) => a - b)
  const maxPct = Math.max(100, ...depths.map((d) => flowAt(R, d)))

  const kpis: [string, string, string][] = [
    [L.k.pc, L.k.pcSub, `${nf(R.pc, 2)} bar`],
    [L.k.rc, L.k.rcSub, nf(R.rc, 3)],
    [L.k.k, L.k.kSub, nf(R.k, 3)],
    [comp ? L.k.pAbsComp : L.k.pAbs, '', `${nf(R.pAbs, 1)} bar`],
    [L.k.rule, comp ? L.k.ruleSubComp : L.k.ruleSub, `${nf(Math.max(0, Math.floor(R.zRule2)))} m`],
    [L.k.sens, L.k.sensSub, `− ${nf(R.sens, 1)} m`],
  ]
  const summary = () => [
    fill(L.copyTpl.l1, { p: pTxt, ref: comp ? L.s2.comp : s.ref === 'rel' ? L.s2.rel : L.s2.abs, m: s.mono }),
    `${comp ? L.res.capComp : L.res.cap} : ${zFloor} m`,
    z ? `${s.z} m : ${z.t}` : '',
  ].filter(Boolean).join('\n')

  return (
    <div className={TWO_COLS}>
      <div className={COL}>
        <Card>
          <SectionHead no={1} title={L.s1.title} help={L.s1.help} />
          <Stepper label={L.s1.mono} sub={L.s1.monoSub} unit="%" ariaLabel={L.s1.monoAria} {...stp('mono')} />
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {GASES.map((m, i) => (
              <Choice key={m} on={s.mono === m} onClick={() => setS((p) => ({ ...p, mono: m }))} className="py-1.5 leading-tight">
                {L.s1.gases[i]}<small className="block text-[11px] font-medium opacity-80">{m} % {L.s1.he}</small>
              </Choice>
            ))}
          </div>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-gray-100" aria-hidden>
            <i className="transition-[width] duration-300" style={{ width: `${100 - s.mono}%`, background: DI }} />
            <i className="transition-[width] duration-300" style={{ width: `${s.mono}%`, background: MONO }} />
          </div>
          <div className="mt-1.5 flex justify-between text-xs font-medium text-gray-500">
            <span>O₂ + N₂ <b className="text-black">{nf(100 - s.mono)} %</b></span><span>He + Ar <b className="text-black">{nf(s.mono)} %</b></span>
          </div>
        </Card>

        <Card>
          <SectionHead no={2} title={L.s2.title} help={L.s2.help} />
          <Segmented<Stage> ariaLabel={L.s2.title} value={s.stage} onChange={setStage} className="mb-2"
            options={[{ v: 'fix', label: L.s2.fix, sub: L.s2.fixSub }, { v: 'comp', label: L.s2.comp, sub: L.s2.compSub }]} />
          <Stepper label={L.s2.p} sub={comp ? L.s2.pSubComp : s.ref === 'rel' ? L.s2.pSubRel : L.s2.pSubAbs} unit="bar" ariaLabel={L.s2.pAria} {...stp('p')} />
          <div className="mb-2 mt-2 flex flex-wrap gap-1.5">
            {PRESSURES.map((v) => <Pill key={v} on={s.p === v} onClick={() => setS((q) => ({ ...q, p: v }))}>{v} bar</Pill>)}
          </div>
          {!comp && (
            <Segmented<Ref> ariaLabel={L.s2.p} value={s.ref} onChange={setRef}
              options={[{ v: 'rel', label: L.s2.rel, sub: L.s2.relSub }, { v: 'abs', label: L.s2.abs, sub: L.s2.absSub }]} />
          )}
          <p className={`mt-2 ${T.small}`}>{comp ? fill(L.s2.hintComp, { p: pTxt }) : s.ref === 'rel' ? fill(L.s2.hintRel, { p: nf(R.pAbs, 1) }) : L.s2.hintAbs}</p>
        </Card>

        <Card>
          <SectionHead no={3} title={L.s3.title} help={L.s3.help} />
          <Stepper label={L.s3.z} unit="m" ariaLabel={L.s3.z} {...stp('z')} />
          {z && <Verdict tone={z.tone} title={z.t}>{z.x}</Verdict>}
        </Card>
      </div>

      <div className={COL}>
        <div ref={resRef} className="scroll-mt-24">
          <Card aria-live="polite" className="border-l-[6px] border-l-primary">
            <div className="grid grid-cols-[minmax(0,1fr)_104px] gap-3 sm:grid-cols-[minmax(0,1fr)_130px]">
              <div>
                <p className="text-[12.5px] font-semibold text-gray-500">{comp ? L.res.capComp : L.res.cap}</p>
                <p key={zFloor} className="animate-number-pop text-[52px] font-extrabold leading-[1.05] tabular-nums text-black">{zMax < 1 ? 0 : nf(zFloor)}<U>m</U></p>
                <p className={`mt-1 text-[13px] font-medium leading-snug ${zMax < 1 ? 'text-red-700' : 'text-gray-600'}`}>
                  {zMax < 1 ? L.res.none : fill(comp ? L.res.txtComp : L.res.txt, { z: zFloor })}
                </p>
                <div className="mt-3"><ZoneLegend items={[{ k: 'ok', label: L.res.lgOk }, { k: 'bad', label: L.res.lgBad }]} /></div>
              </div>
              <div className="sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:self-center"><DepthGauge zMax={zMax} z={s.z} aria={fill(L.res.aria, { z: zFloor })} /></div>
            <dl className="col-span-2 divide-y divide-gray-100 border-t border-gray-100 sm:col-span-1">
              {kpis.map(([t, sub, v]) => (
                <div key={t} className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-[13.5px] font-semibold leading-snug text-gray-700">{t}{sub && <small className="block text-xs font-medium text-gray-500">{sub}</small>}</dt>
                  <dd className="shrink-0 text-[17px] font-extrabold tabular-nums text-black">{v}</dd>
                </div>
              ))}
            </dl>
            </div>
            <CopyShare className="mt-2" text={summary} title={L.title} say={say} labels={L} />
          </Card>
        </div>

        <Card className="lg:flex-1">
          <SectionHead title={comp ? L.tbl.titleComp : L.tbl.title} help={comp ? L.tbl.helpComp : L.tbl.help} className="mb-3" />
          <table className="w-full text-[13px] tabular-nums">
            <thead className="text-xs font-semibold text-gray-500">
              <tr><th className="py-1.5 pl-2 text-left">{L.tbl.cols[0]}</th><th className="px-2 text-left">{L.tbl.cols[1]}</th><th className="pr-2 text-right">{L.tbl.cols[2]}</th></tr>
            </thead>
            <tbody className="font-semibold text-black">
              {depths.map((d) => {
                const pct = flowAt(R, d), sonic = d <= zMax + 1e-9
                const c = sonic ? 'bg-primary' : pct >= 80 ? 'bg-amber-500' : 'bg-red-600'
                return (
                  <tr key={d} className={`border-t border-gray-100 ${d === s.z ? 'bg-primary-50' : ''}`}>
                    <td className="w-16 py-2 pl-2">{d} m</td>
                    <td className="px-2"><div className="h-2.5 overflow-hidden rounded-full bg-gray-100"><i className={`block h-full rounded-full transition-[width] duration-300 ${c}`} style={{ width: `${Math.min(100, (pct / maxPct) * 100)}%` }} /></div></td>
                    <td className={`w-20 pr-2 text-right ${sonic ? '' : pct >= 80 ? 'text-amber-700' : 'text-red-700'}`}>{!comp && pct >= 99.95 ? 100 : nf(comp ? Math.round(pct) : Math.floor(pct))} %</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      </div>

      <div className="lg:col-span-2"><HowCard title={L.how.title}><HowBlocks sections={L.how.sections} foot={L.how.foot} /></HowCard></div>

      <MobileBar onClick={() => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} tone={z?.tone ?? 'ok'}
        main={`${zMax < 1 ? 0 : zFloor} m`} sub={comp ? L.res.capComp : L.res.cap} right={z ? `${s.z} m : ${nf(Math.floor(flowAt(R, s.z)))} %` : undefined} />
      {toast}
    </div>
  )
}
