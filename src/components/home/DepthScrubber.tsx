'use client'

/**
 * La photo de l'accueil sert d'échelle de profondeur : on fait descendre la ligne, la pression, la PpO2
 * et l'air consommé suivent. Les chiffres viennent des moteurs des outils MOD et PpO2 (aucun calcul propre).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { mod, pabs, pp } from '@/lib/ppo2/engine'

const MAX_DEPTH = 40
const START = 18
const PP_LIMIT = 1.4
const SAC = 20 // L/min en surface, repère de l'exemple
/** Place de 0 m et de 40 m sur la photo, en % de sa hauteur. */
const TOP = 5
const SPAN = 88
const GASES = [21, 32, 36] as const
const TICKS = [0, 10, 20, 30, 40]
const y = (d: number) => TOP + (d / MAX_DEPTH) * SPAN

type Labels = {
  title: string; hint: string; depth: string; gas: string; air: string
  pressure: string; pressureSub: string; ppo2: string; ppo2Sub: string; use: string; useUnit: string; useSub: string
  limit: string; ok: string; okAir: string; over: string; open: string
}

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (a, k: string) => (k in v ? String(v[k]) : a))

export default function DepthScrubber({ locale, labels: t, photoAlt, names }: {
  locale: string; labels: Labels; photoAlt: string; names: { convertisseur: string; ppo2: string; consommation: string }
}) {
  const [depth, setDepth] = useState(START)
  const [o2, setO2] = useState<(typeof GASES)[number]>(32)
  const photo = useRef<HTMLDivElement>(null)
  const raf = useRef(0)
  const dragging = useRef(false)

  const glide = useCallback((from: number, to: number, ms: number) => {
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setDepth(to)
    const t0 = performance.now()
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms)
      setDepth(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }, [])

  /* La seule animation qui part toute seule : la descente de 0 à 18 m à l'ouverture de la page. */
  useEffect(() => {
    glide(0, START, 1600)
    return () => cancelAnimationFrame(raf.current)
  }, [glide])

  const at = (e: PointerEvent) => {
    const r = photo.current!.getBoundingClientRect()
    const d = (((e.clientY - r.top) / r.height) * 100 - TOP) / SPAN * MAX_DEPTH
    return Math.round(Math.min(MAX_DEPTH, Math.max(0, d)))
  }
  const down = (e: PointerEvent<HTMLElement>) => {
    e.preventDefault()
    e.stopPropagation()
    cancelAnimationFrame(raf.current)
    dragging.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    setDepth(at(e))
  }
  const move = (e: PointerEvent<HTMLElement>) => { if (dragging.current) setDepth(at(e)) }
  const up = () => { dragging.current = false }
  const key = (e: KeyboardEvent) => {
    const by: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 10, PageUp: -10, End: MAX_DEPTH, Home: -MAX_DEPTH }
    if (!(e.key in by)) return
    e.preventDefault()
    cancelAnimationFrame(raf.current)
    setDepth((d) => Math.min(MAX_DEPTH, Math.max(0, d + by[e.key])))
  }

  const nf = (d: number) => new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d })
  const gasName = (g: number) => (g === 21 ? t.air : `Nx${g}`)
  const p = pabs(depth)
  const ppo2 = Math.ceil(pp(o2, depth) * 100 - 1e-6) / 100 // affichée vers le haut, comme dans l'outil PpO2
  const limit = mod(o2, PP_LIMIT)
  const over = depth > limit
  const gas = gasName(o2)

  const rows = [
    { slug: 'convertisseur', name: names.convertisseur, label: t.pressure, value: nf(1).format(p), unit: 'bar', sub: t.pressureSub, warn: false },
    { slug: 'ppo2', name: names.ppo2, label: t.ppo2, value: nf(2).format(ppo2), unit: 'bar', sub: t.ppo2Sub, warn: over },
    { slug: 'consommation', name: names.consommation, label: t.use, value: nf(0).format(SAC * p), unit: t.useUnit, sub: t.useSub, warn: false },
  ]

  return (
    <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_208px] sm:gap-7">
      <div className="flex gap-2">
        {/* Échelle, hors de la photo pour rester lisible */}
        <div aria-hidden className="relative w-7 shrink-0 text-right text-xs font-bold text-gray-600">
          {TICKS.map((d) => <span key={d} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(d)}%` }}>{d}</span>)}
        </div>
        <div
          ref={photo}
          className="relative h-[380px] min-w-0 flex-1 cursor-ns-resize select-none overflow-hidden rounded-2xl bg-primary-700 sm:h-[min(600px,calc(100svh-200px))] sm:min-h-[460px]"
          onPointerDown={(e) => { if (e.pointerType === 'mouse') down(e) }}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClick={(e) => { if ((e.nativeEvent as unknown as globalThis.PointerEvent).pointerType !== 'mouse') glide(depth, at(e as unknown as PointerEvent), 400) }}
        >
          <Image src="/photos/maxime-tortue.jpg" alt={photoAlt} fill priority draggable={false} sizes="(max-width: 640px) 90vw, 420px" className="object-cover object-[40%_50%]" />

          {limit < MAX_DEPTH && (
            <div className="pointer-events-none absolute inset-x-0 transition-[top] duration-300 ease-out-expo" style={{ top: `${y(limit)}%` }}>
              <span className="block border-t-2 border-dashed border-amber-300" />
              <span className="absolute left-3 top-2 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-black">{fill(t.limit, { gas, m: limit })}</span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0" style={{ top: `${y(depth)}%` }}>
            <span className={`absolute inset-x-0 -top-px h-0.5 ${over ? 'bg-red-600' : 'bg-white'}`} />
            <div
              role="slider"
              tabIndex={0}
              aria-label={t.depth}
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={MAX_DEPTH}
              aria-valuenow={depth}
              aria-valuetext={`${depth} m, ${t.ppo2} ${nf(2).format(ppo2)} bar`}
              onKeyDown={key}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onClick={(e) => e.stopPropagation()}
              className={`pointer-events-auto absolute right-3 flex h-12 -translate-y-1/2 cursor-grab touch-none items-center gap-2 rounded-full pl-4 pr-3 text-white active:cursor-grabbing ${over ? 'bg-red-600' : 'bg-primary'}`}
            >
              <span className="min-w-[3.2ch] text-right text-xl font-extrabold tabular-nums">{depth} m</span>
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="m8 9 4-4 4 4M8 15l4 4 4-4" /></svg>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col">
        <p className="text-lg font-extrabold leading-tight text-black">{t.title}</p>
        <p className="mt-1 text-sm font-medium text-gray-600">{t.hint}</p>

        <div role="group" aria-label={t.gas} className="mt-4 flex gap-1.5">
          {GASES.map((g) => (
            <button key={g} type="button" aria-pressed={g === o2} onClick={() => setO2(g)}
              className={`h-11 flex-1 rounded-full border text-sm font-bold transition-colors ${g === o2 ? 'border-primary bg-primary text-white' : 'border-gray-300 bg-white text-black hover:border-primary hover:text-primary'}`}>
              {gasName(g)}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-x-3 sm:block">
          {rows.map((r) => (
            <Link key={r.slug} href={`/${locale}/${r.slug}`} aria-label={`${r.label} ${r.value} ${r.unit}. ${fill(t.open, { tool: r.name })}`} className="group block border-gray-200 py-3 sm:border-b sm:py-4">
              <span className="block text-[13px] font-bold text-gray-700 transition-colors group-hover:text-primary sm:text-sm">{r.label}</span>
              <span className={`mt-0.5 block whitespace-nowrap text-2xl font-extrabold leading-none tracking-tight tabular-nums sm:text-[34px] ${r.warn ? 'text-red-600' : 'text-black'}`}>
                {r.value}<span className="ml-1 text-xs font-bold tracking-normal text-gray-600 sm:text-sm">{r.unit}</span>
              </span>
              <span className="mt-1.5 block text-xs font-medium leading-snug text-gray-600">{r.sub}</span>
            </Link>
          ))}
        </div>
        <p role="status" className={`mt-2 min-h-10 text-sm font-bold leading-snug sm:mt-4 ${over ? 'text-red-600' : 'text-primary-600'}`}>
          {over ? fill(t.over, { gas, m: limit }) : o2 === 21 ? t.okAir : fill(t.ok, { gas })}
        </p>
      </div>
    </div>
  )
}
