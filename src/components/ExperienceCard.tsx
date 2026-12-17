import Image from 'next/image'
import type { AsterExperience } from '@/lib/aster'
import type fr from '@/i18n/dictionaries/fr'

/** Une expérience Aster : photo, titre, lieu, centre et prix final. */
export default function ExperienceCard({ x, t, locale }: { x: AsterExperience; t: (typeof fr)['site']['aster']['live']; locale: string }) {
  const price = new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
  const places: Record<string, string> = t.places
  return (
    <a href={x.href} className="press group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white hover:border-primary">
      <span className="relative block aspect-[3/2] w-full overflow-hidden bg-primary-50">
        <Image src={x.image} alt="" fill unoptimized sizes="290px" className="object-cover" />
        <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[13px] font-bold text-primary-600">{t.kinds[x.kind]}</span>
      </span>
      <span className="flex flex-1 flex-col p-4">
        <span lang="fr" className="line-clamp-3 min-h-[3.9em] text-base font-extrabold leading-[1.3] text-black transition-colors group-hover:text-primary">{x.title}</span>
        <span className="mt-1.5 block text-sm font-medium leading-snug text-gray-600">{places[x.country] ?? x.country}, {x.center}</span>
        <span className="mt-auto flex items-baseline justify-between gap-3 pt-3">
          <span className="text-sm font-medium text-gray-600">{x.dives > 0 && `${x.dives} ${x.dives > 1 ? t.dives : t.dive}`}</span>
          <span className="text-lg font-extrabold text-primary-600">{price.format(x.price)}</span>
        </span>
      </span>
    </a>
  )
}
