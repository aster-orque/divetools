import Image from 'next/image'
import { Branded } from '@/components/Brand'
import { asterUrl, ASTER_PLACES } from '@/lib/links'
import type { FamilyId } from '@/lib/tools'
import type fr from '@/i18n/dictionaries/fr'

type T = (typeof fr)['site']['aster']
const Check = () => <svg aria-hidden viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-primary" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.500 9.500 18 20 6.500" /></svg>
const cta = 'inline-flex items-center justify-center rounded-full bg-primary font-bold text-white transition-colors hover:bg-primary-600'

/** Accueil : la suite logique du calcul, réserver sa plongée. */
export function AsterBand({ t, locale }: { t: T; locale: string }) {
  return (
    <div>
      <div className="grid overflow-hidden rounded-2xl border border-gray-200 lg:grid-cols-2">
        <div className="relative aspect-[16/10] lg:order-2 lg:aspect-auto lg:min-h-[440px]">
          <Image src="/photos/start-bapteme.jpg" alt={t.photoAlt} fill sizes="(max-width: 1024px) 94vw, 600px" className="object-cover" />
        </div>
        <div className="flex flex-col items-start justify-center p-6 sm:p-10 lg:p-12">
          <p className="flex items-center gap-3 text-[15px] font-semibold text-gray-600"><Image src="/photos/logo-aster.png" alt="Aster" width={92} height={36} className="h-7 w-auto" /><span><Branded text={t.by} /></span></p>
          <h2 id="t-aster" className="h2 mt-5">{t.title.map((l) => <span key={l} className="block">{l}</span>)}</h2>
          <p className="mt-4 text-base font-medium leading-relaxed text-gray-600 sm:text-[17px]">{t.text}</p>
          <ul className="mt-5 space-y-2.5">
            {t.points.map((p) => <li key={p} className="flex gap-2.5 text-base font-semibold text-black"><Check />{p}</li>)}
          </ul>
          <a href={asterUrl(locale, 'experiences')} className={`${cta} mt-7 min-h-[52px] px-7 text-base`}>{t.cta}</a>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 lg:mt-6 lg:grid-cols-4 lg:gap-x-6">
        {ASTER_PLACES.map((p) => (
          <li key={p.id}>
            <a href={p.href(locale)} className="group block">
              <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl"><Image src={`/photos/i-${p.id}.jpg`} alt="" fill sizes="(max-width: 1024px) 46vw, 290px" className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]" /></span>
              <span className="mt-3 block text-lg font-extrabold leading-snug text-black transition-colors group-hover:text-primary">{t.places[p.id].name}</span>
              <span className="block text-sm font-medium leading-snug text-gray-600">{t.places[p.id].text}</span>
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
