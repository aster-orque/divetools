'use client'

import Image from 'next/image'
import { useState } from 'react'
import type { AsterExperience } from '@/lib/aster'
import type fr from '@/i18n/dictionaries/fr'

type T = (typeof fr)['site']['aster']['live']

/** Bandeau déroulant d'expériences Aster. Il s'arrête au survol, au clavier et avec le bouton ; on peut aussi le faire glisser au doigt. */
export default function AsterMarquee({ items, t, locale }: { items: AsterExperience[]; t: T; locale: string }) {
  const [paused, setPaused] = useState(false)
  const price = new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
  const places: Record<string, string> = t.places
  const list = (copy: boolean) => (
    <ul className="flex shrink-0 gap-4 pr-4 lg:gap-5 lg:pr-5" inert={copy} aria-hidden={copy || undefined}>
      {items.map((x) => (
        <li key={x.id} className="w-[260px] shrink-0 sm:w-[290px]">
          <a href={x.href} className="press group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white hover:border-primary">
            <span className="relative block aspect-[3/2] w-full overflow-hidden bg-primary-50">
              <Image src={x.image} alt="" fill unoptimized sizes="290px" className="object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[13px] font-bold text-primary-600">{t.kinds[x.kind]}</span>
            </span>
            <span className="flex flex-1 flex-col p-4">
              <span lang="fr" className="line-clamp-3 min-h-[3.9em] text-base font-extrabold leading-[1.3] text-black transition-colors group-hover:text-primary">{x.title}</span>
              <span className="mt-1.5 block truncate text-sm font-medium text-gray-600">{places[x.country] ?? x.country}, {x.center}</span>
              <span className="mt-auto flex items-baseline justify-between gap-3 pt-3">
                <span className="text-sm font-medium text-gray-600">{x.dives > 0 && `${x.dives} ${x.dives > 1 ? t.dives : t.dive}`}</span>
                <span className="text-lg font-extrabold text-primary-600">{price.format(x.price)}</span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
  return (
    <div className="mt-8 lg:mt-10">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6">
        <h3 className="text-xl font-extrabold leading-snug tracking-tight text-black sm:text-2xl">{t.title}</h3>
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? t.play : t.pause} className="marquee-toggle press flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gray-300 text-black hover:border-primary hover:text-primary">
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">{paused ? <path d="M8 5.500v13l11-6.500z" /> : <path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" />}</svg>
        </button>
      </div>
      <div className="marquee mt-4" data-paused={paused}>
        <div className="marquee-track" style={{ '--n': items.length } as React.CSSProperties}>{list(false)}{list(true)}</div>
      </div>
    </div>
  )
}
