import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ExperienceCard from '@/components/ExperienceCard'
import ToolCard from '@/components/ToolCard'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, BASE_URL, getAlternates, LOCALES, socialMeta } from '@/i18n/config'
import { ASTER_SEARCH, getFamilyExperiences } from '@/lib/aster'
import { asterUrl } from '@/lib/links'
import { FAMILIES, FAMILY_PATH, FAMILY_SLUGS, familyHref, PATHS, toolItems } from '@/lib/tools'

type Params = { params: Promise<{ locale: string; famille: string }> }

export const dynamicParams = false
export const generateStaticParams = () => LOCALES.flatMap((locale) => Object.values(FAMILY_SLUGS).map((famille) => ({ locale, famille })))

async function load(params: Params['params']) {
  const { locale, famille } = await params
  const family = FAMILIES.find((f) => FAMILY_SLUGS[f.id] === famille)
  if (!family) notFound()
  const dict = await getDictionary(locale as Locale)
  const num = (s: string) => s.replace('{n}', String(family.tools.length))
  return { locale, family, dict, num, t: dict.site.family, p: dict.site.family.pages[family.id] }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, family, num, p } = await load(params)
  const path = `/outils/${FAMILY_SLUGS[family.id]}`
  const title = num(p.metaTitle)
  const description = num(p.metaDescription)
  return { title, description, alternates: getAlternates(path, locale), ...socialMeta(locale, path, { title, description, image: '/og-default.png' }) }
}

const wrap = 'mx-auto max-w-[1240px] px-4 sm:px-6'
const gap = 'pt-16 lg:pt-28'
const sub = 'text-lg font-bold text-primary-600'

export default async function FamilyPage({ params }: Params) {
  const { locale, family, dict, num, t, p } = await load(params)
  const site = dict.site
  const experiences = await getFamilyExperiences(locale, family.id)
  const items = toolItems(dict, locale)
  const item = (id: string) => items.find((x) => x.id === id)!
  const tools = family.tools.map((id) => ({ id, href: item(id).href, short: item(id).short, question: site.catalog.questions[id], ...site.cards[id] }))
  const path = PATHS.find((x) => x.id === FAMILY_PATH[family.id])!
  const steps = path.steps.map((id, i) => ({ id, href: item(id).href, short: item(id).short, ...site.paths.items[path.id].steps[i] }))
  const kind = experiences[0]?.kind === 'training' ? 'training' : 'explore'
  const url = `${BASE_URL}${familyHref(locale, family.id)}`

  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: site.families[family.id].name, url, description: num(p.metaDescription), inLanguage: locale, mainEntity: { '@type': 'ItemList', itemListElement: tools.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: item(x.id).title, url: `${BASE_URL}${x.href}` })) } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Orque Tools', item: `${BASE_URL}/${locale}` }, { '@type': 'ListItem', position: 2, name: site.families[family.id].name, item: url }] },
  ]

  return (
    <div className="pb-20 lg:pb-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ── Ouverture ── */}
      <section className={`${wrap} grid items-center gap-8 pt-6 lg:grid-cols-2 lg:gap-16 lg:pt-12`}>
        <div>
          <nav aria-label={t.crumb} className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-gray-600">
            <Link href={`/${locale}#outils`} className="inline-flex min-h-9 items-center transition-colors hover:text-primary">{t.crumb}</Link>
            <span aria-hidden className="text-gray-300">/</span>
            <span aria-current="page" className="text-primary-600">{site.families[family.id].name}</span>
          </nav>
          <h1 className="h1-page mt-3 lg:!text-[min(4vw,54px)]">{p.title.map((l) => <span key={l} className="block">{l}</span>)}</h1>
          <p className="mt-4 max-w-[540px] text-base font-medium leading-relaxed text-gray-600 sm:text-lg">{p.lead}</p>
        </div>
        <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] bg-primary-700 lg:aspect-[4/3]">
          <Image src={`/photos/${family.id}.jpg`} alt="" fill priority sizes="(max-width: 1024px) 94vw, 570px" className="object-cover" />
          <span className="absolute left-5 top-5 rounded-full bg-white px-4 py-2 text-base font-extrabold text-primary-600">{num(t.count)}</span>
        </div>
      </section>

      <nav aria-label={t.nav} className={`${wrap} mt-8 lg:mt-12`}>
        <ul className="flex flex-wrap gap-2">
          {FAMILIES.map((f) => {
            const on = f.id === family.id
            return <li key={f.id}><Link href={familyHref(locale, f.id)} aria-current={on ? 'page' : undefined} className={`press inline-flex h-11 items-center rounded-full border px-4 text-sm font-bold sm:h-12 sm:px-6 sm:text-[15px] ${on ? 'border-primary bg-primary text-white' : 'border-gray-300 bg-white text-black hover:border-primary hover:text-primary'}`}>{site.families[f.id].name}</Link></li>
          })}
        </ul>
      </nav>

      {/* ── Une carte par outil ── */}
      <section aria-labelledby="t-cartes" className={`${wrap} pt-12 lg:pt-16`}>
        <h2 id="t-cartes" className="h2">{t.toolsTitle}</h2>
        <ul className={`mt-7 grid gap-4 md:grid-cols-2 lg:gap-5 ${tools.length === 6 ? 'xl:grid-cols-3' : 'xl:grid-cols-4'}`}>
          {tools.map((x) => <li key={x.id}><ToolCard tool={x} labels={t} /></li>)}
        </ul>
      </section>

      {/* ── Dans quel ordre s'en servir ── */}
      <section aria-labelledby="t-ordre" className={`${wrap} ${gap}`}>
        <div className="blue-panel p-5 py-9 sm:p-10 lg:p-14">
          <p className={sub}>{t.orderSub}</p>
          <h2 id="t-ordre" className="h2 mt-1">{p.order}</h2>
          <ol className="path-row mt-8 grid lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.id} className="path-step relative flex gap-4 pb-7 last:pb-0 lg:block lg:pb-0 lg:pr-8">
                <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-base font-extrabold text-white">{i + 1}</span>
                <div className="lg:mt-5">
                  <h3 className="text-lg font-extrabold leading-snug text-black">{s.title}</h3>
                  <p className="mt-1 text-[15px] font-medium leading-relaxed text-gray-700">{s.text}</p>
                  <Link href={s.href} className="mt-1 inline-flex min-h-11 items-center text-[15px] font-bold text-primary-600 underline decoration-primary/40 underline-offset-4 transition-colors hover:decoration-primary">{s.short}</Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── À retenir ── */}
      <section aria-labelledby="t-retenir" className={`${wrap} ${gap}`}>
        <p className={sub}>{t.keySub}</p>
        <h2 id="t-retenir" className="h2 mt-1">{p.key}</h2>
        <ul className="mt-7 grid gap-7 md:grid-cols-3 md:gap-10">
          {p.facts.map((f) => (
            <li key={f.title} className="border-t-2 border-primary pt-5">
              <h3 className="text-xl font-extrabold leading-snug tracking-tight text-black">{f.title}</h3>
              <p className="mt-2 text-base font-medium leading-relaxed text-gray-600">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Aster, en rapport avec la famille ── */}
      {experiences.length > 2 && (
        <section aria-labelledby="t-aster" className={`${wrap} ${gap}`}>
          <div className="lg:flex lg:items-end lg:justify-between lg:gap-12">
            <div>
              <Image src="/photos/logo-aster.png" alt="Aster, by Orque" width={92} height={36} className="h-10 w-auto" />
              <h2 id="t-aster" className="h2 mt-3">{p.aster.title}</h2>
              <p className="mt-2 text-base font-medium leading-relaxed text-gray-600 sm:text-[17px]">{p.aster.text}</p>
            </div>
            <a href={asterUrl(locale, ASTER_SEARCH[kind])} className="press mt-6 inline-flex min-h-[52px] shrink-0 items-center rounded-full bg-primary px-7 text-base font-bold text-white hover:bg-primary-600 lg:mt-0">{site.aster.cards[kind].cta}</a>
          </div>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {experiences.map((x) => <li key={x.id}><ExperienceCard x={x} t={site.aster.live} locale={locale} /></li>)}
          </ul>
        </section>
      )}
    </div>
  )
}
