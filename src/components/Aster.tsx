import Image from 'next/image'
import { Branded } from '@/components/Brand'
import { ASTER_SEARCH } from '@/lib/aster'
import { asterUrl } from '@/lib/links'
import type { FamilyId } from '@/lib/tools'
import type fr from '@/i18n/dictionaries/fr'

type T = (typeof fr)['site']['aster']
const cta = 'inline-flex items-center justify-center rounded-full bg-primary font-bold text-white transition-colors hover:bg-primary-600'

const NEEDS = [{ id: 'explore', photo: 'aster-explorer' }, { id: 'baptism', photo: 'aster-tortue' }, { id: 'training', photo: 'start-bapteme' }] as const

/** Accueil : ce qu'est Aster, puis trois envies, avec le nombre d'offres en ligne. */
export function AsterIntro({ t, locale, counts }: { t: T; locale: string; counts: Record<(typeof NEEDS)[number]['id'], number> }) {
  return (
    <>
      <div className="lg:flex lg:items-end lg:justify-between lg:gap-12">
        <div className="max-w-[680px]">
          <Image src="/photos/logo-aster.png" alt="Aster, by Orque" width={92} height={36} className="h-11 w-auto sm:h-12" />
          <h2 id="t-aster" className="h2 mt-4">{t.title.map((l) => <span key={l} className="block">{l}</span>)}</h2>
          <p className="mt-3 text-base font-medium leading-relaxed text-gray-600 sm:text-[17px]">{t.text}</p>
        </div>
        <a href={asterUrl(locale, 'experiences')} className={`${cta} press mt-6 min-h-[52px] shrink-0 px-7 text-base lg:mt-0`}>{t.cta}</a>
      </div>
      <ul className="mt-8 grid gap-4 md:grid-cols-3 lg:mt-10 lg:gap-5">
        {NEEDS.map((n) => (
          <li key={n.id}>
            <a href={asterUrl(locale, ASTER_SEARCH[n.id])} className="press group relative flex min-h-[220px] items-end overflow-hidden rounded-[28px] bg-primary-700 md:min-h-[380px]">
              <Image src={`/photos/${n.photo}.jpg`} alt="" fill sizes="(max-width: 768px) 94vw, 390px" className="object-cover transition-transform duration-500 ease-out-expo group-hover:scale-[1.03]" />
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#06243a]/90 to-transparent" />
              {counts[n.id] > 0 && <span className="absolute left-5 top-5 rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-primary-600">{t.count.replace('{n}', String(counts[n.id]))}</span>}
              <span className="relative p-6 text-white lg:p-7">
                <span className="block text-[26px] font-extrabold leading-tight tracking-tight lg:text-[30px]">{t.needs[n.id].title}</span>
                <span className="mt-1.5 block text-[15px] font-medium leading-relaxed sm:text-base">{t.needs[n.id].text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Accueil : comment se passe une réservation, en trois étapes. */
export function AsterHow({ t }: { t: T }) {
  return (
    <div className="blue-panel p-6 py-8 sm:p-10 lg:p-12">
      <h3 className="text-2xl font-extrabold leading-tight tracking-tight text-black sm:text-[28px]">{t.howTitle}</h3>
      <ol className="path-row mt-7 grid lg:grid-cols-3">
        {t.how.map((s, i) => (
          <li key={s.title} className="path-step relative flex gap-4 pb-7 last:pb-0 lg:block lg:pb-0 lg:pr-8">
            <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-base font-extrabold text-white">{i + 1}</span>
            <div className="lg:mt-5">
              <p className="text-lg font-extrabold leading-snug text-black sm:text-xl">{s.title}</p>
              <p className="mt-1 text-[15px] font-medium leading-relaxed text-gray-700 sm:text-base">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-7 border-t border-primary-200 pt-5 text-base font-bold text-black">{t.help}</p>
    </div>
  )
}

/** Bas de chaque outil : un encart discret, selon la famille. */
export function AsterCard({ t, locale, family }: { t: T; locale: string; family: FamilyId }) {
  const kind = family === 'nitrox' || family === 'oxygene' ? 'training' : 'explore'
  const c = t.cards[kind]
  return (
    <div className="mt-10 flex flex-col overflow-hidden rounded-2xl border border-gray-200 sm:flex-row sm:items-center">
      <div className="relative aspect-[16/8] sm:aspect-auto sm:h-40 sm:w-56 sm:shrink-0">
        <Image src={kind === 'training' ? '/photos/start-bapteme.jpg' : '/photos/s-recif.jpg'} alt="" fill sizes="(max-width: 640px) 94vw, 224px" className="object-cover" />
      </div>
      <div className="flex-1 p-5 sm:px-7">
        <p className="text-sm font-semibold text-gray-600"><Branded text={t.cardBy} /></p>
        <p className="mt-1 text-xl font-extrabold leading-snug text-black">{c.title}</p>
        <p className="mt-1 text-[15px] font-medium leading-relaxed text-gray-600">{c.text}</p>
      </div>
      <a href={asterUrl(locale, ASTER_SEARCH[kind])} className={`${cta} mx-5 mb-5 min-h-12 px-6 text-[15px] sm:mb-0 sm:ml-0 sm:mr-7 sm:shrink-0`}>{c.cta}</a>
    </div>
  )
}
