'use client'

import { useState } from 'react'
import ExperienceCard from '@/components/ExperienceCard'
import type { AsterExperience } from '@/lib/aster'
import type fr from '@/i18n/dictionaries/fr'

type T = (typeof fr)['site']['aster']['live']

/** Bandeau déroulant d'expériences Aster. Il s'arrête au survol, au clavier et avec le bouton ; on peut aussi le faire glisser au doigt. */
export default function AsterMarquee({ items, t, locale }: { items: AsterExperience[]; t: T; locale: string }) {
  const [paused, setPaused] = useState(false)
  const list = (copy: boolean) => (
    <ul className="flex shrink-0 gap-4 pr-4 lg:gap-5 lg:pr-5" inert={copy} aria-hidden={copy || undefined}>
      {items.map((x) => (
        <li key={x.id} className="w-[260px] shrink-0 sm:w-[290px]">
          <ExperienceCard x={x} t={t} locale={locale} />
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
