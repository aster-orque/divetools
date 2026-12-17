import Image from 'next/image'
import { Branded } from '@/components/Brand'
import { asterUrl, ASTER_PLACES } from '@/lib/links'
import type { FamilyId } from '@/lib/tools'
import type fr from '@/i18n/dictionaries/fr'

type T = (typeof fr)['site']['aster']
const Check = ({ light = false }) => <svg aria-hidden viewBox="0 0 24 24" className={`mt-0.5 h-5 w-5 shrink-0 ${light ? 'text-primary-300' : 'text-primary'}`} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.500 9.500 18 20 6.500" /></svg>
const cta = 'inline-flex items-center justify-center rounded-full bg-primary font-bold text-white transition-colors hover:bg-primary-600'

/** Accueil : la suite logique du calcul, réserver sa plongée. */
export function AsterBand({ t, locale }: { t: T; locale: string }) {
  return (
    <div>
      <div className="relative flex min-h-[560px] items-end overflow-hidden rounded-[28px] bg-primary-700 lg:min-h-[540px]">
        <Image src="/photos/aster-recif.jpg" alt={t.photoAlt} fill sizes="(max-width: 1240px) 96vw, 1192px" className="object-cover" />
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#06243a]/90 via-[#06243a]/55 to-[#06243a]/5 lg:bg-gradient-to-r lg:from-[#06243a]/90 lg:via-[#06243a]/60 lg:to-transparent" />
        <div className="relative max-w-[620px] p-6 text-white sm:p-10 lg:p-14">
          <span className="inline-flex h-11 items-center rounded-full bg-white px-5"><Image src="/photos/logo-aster.png" alt="Aster, by Orque" width={92} height={36} className="h-6 w-auto" /></span>
          <h2 id="t-aster" className="h2 mt-5 !text-white">{t.title.map((l) => <span key={l} className="block">{l}</span>)}</h2>
          <p className="mt-4 text-base font-medium leading-relaxed sm:text-[17px]">{t.text}</p>
          <ul className="mt-5 space-y-2.5">
            {t.points.map((p) => <li key={p} className="flex gap-2.5 text-[15px] font-semibold sm:text-base"><Check light />{p}</li>)}
          </ul>
          <a href={asterUrl(locale, 'experiences')} className={`${cta} press mt-7 min-h-[52px] px-7 text-base`}>{t.cta}</a>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:mt-5 lg:grid-cols-4 lg:gap-5">
        {ASTER_PLACES.map((p) => (
          <li key={p.id}>
            <a href={p.href(locale)} className="press group relative flex aspect-[4/5] items-end overflow-hidden rounded-2xl bg-primary-700 lg:aspect-square">
              <Image src={`/photos/i-${p.id}.jpg`} alt="" fill sizes="(max-width: 1024px) 46vw, 290px" className="object-cover transition-transform duration-500 ease-out-expo group-hover:scale-[1.04]" />
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#06243a]/85 to-transparent" />
              <span className="relative p-4 text-white sm:p-5">
                <span className="block text-lg font-extrabold leading-snug sm:text-[22px]">{t.places[p.id].name}</span>
                <span className="mt-0.5 block text-[13px] font-medium leading-snug sm:text-sm">{t.places[p.id].text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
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
      <a href={asterUrl(locale, kind === 'training' ? 'experiences?family=TRAINING' : 'experiences?subFamily=RECREATIONAL&family=DIVING')} className={`${cta} mx-5 mb-5 min-h-12 px-6 text-[15px] sm:mb-0 sm:ml-0 sm:mr-7 sm:shrink-0`}>{c.cta}</a>
    </div>
  )
}
