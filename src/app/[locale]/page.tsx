import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Branded } from '@/components/Brand'
import ToolSearch from '@/components/ToolSearch'
import DepthScrubber from '@/components/home/DepthScrubber'
import Paths from '@/components/home/Paths'
import Explorer from '@/components/home/Explorer'
import Team from '@/components/Team'
import { AsterHow, AsterIntro } from '@/components/Aster'
import AsterMarquee from '@/components/home/AsterMarquee'
import { getAsterCounts, getAsterExperiences } from '@/lib/aster'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, BASE_URL, getAlternates } from '@/i18n/config'
import { PROJECT_LINKS, SOCIALS } from '@/lib/links'
import { mod, modRaw, pMax } from '@/lib/mod/engine'
import { FAMILIES, familyHref, PATHS, POPULAR, TOOL_IDS, toolItems } from '@/lib/tools'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  return {
    title: dict.metadata.home.title,
    description: dict.metadata.home.description,
    alternates: getAlternates('', locale),
  }
}

const outlineBtn = 'press inline-flex min-h-[52px] items-center justify-center rounded-full border-[1.5px] border-primary bg-white px-7 text-center text-base font-bold text-primary-600 hover:bg-primary-50'
const wrap = 'mx-auto max-w-[1240px] px-4 sm:px-6'
const gap = 'pt-20 lg:pt-32'

function Head({ sub, title, text, id }: { sub: string; title: string; text?: string; id?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-lg font-bold text-primary-600">{sub}</p>
      <h2 id={id} className="h2 mt-1">{title}</h2>
      {text && <p className="mt-3 text-base font-medium leading-relaxed text-gray-600 sm:text-[17px]">{text}</p>}
    </div>
  )
}

const social = (name: string) => <svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor"><path d={SOCIALS.find((x) => x.name === name)!.path} /></svg>
const PROJECT_MARKS: Record<string, React.ReactNode> = {
  aster: <Image src="/photos/logo-aster.png" alt="" width={92} height={36} className="h-auto w-[50px]" />,
  blog: <span aria-hidden className="text-[15px]"><Branded text="{orque}" /></span>,
  narcose: <Image src="/photos/narcose-cover.jpg" alt="" width={120} height={120} className="h-full w-full object-cover" />,
  youtube: social('YouTube'),
  shop: <svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 8h14l1 12.500H4zM8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500" /></svg>,
  instagram: social('Instagram'),
}

const FACT_ICONS = [
  <path key="0" d="M4 12.500 9.500 18 20 6.500" />,
  <g key="1"><circle cx="12" cy="8" r="4" /><path d="M4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500M3 3l18 18" /></g>,
  <path key="2" d="M17 5H7l6 7-6 7h10" />,
  <g key="3"><rect x="7" y="2.500" width="10" height="19" rx="2.500" /><path d="M11 18.500h2" /></g>,
]

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const [experiences, counts] = await Promise.all([getAsterExperiences(locale), getAsterCounts()])
  const dict = await getDictionary(locale as Locale)
  const t = dict.site
  const tools = toolItems(dict, locale)
  const tool = (id: string) => tools.find((x) => x.id === id)!
  const n = TOOL_IDS.length
  const num = (s: string) => s.replace('{n}', String(n))

  /* Exemple « refais le calcul » : sorti du moteur de l'outil MOD, pas recopié à la main. */
  const nf = (x: number, d: number) => new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: d }).format(x)
  const PP = 1.4
  const O2 = 32
  const vars: Record<string, string> = { pp: nf(PP, 1), fo2: nf(O2 / 100, 2), pabs: nf(pMax(PP, O2), 3), raw: nf(modRaw(PP, O2), 2), mod: String(mod(PP, O2)) }
  const calc = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k])

  const paths = PATHS.map((p) => {
    const txt = t.paths.items[p.id]
    return { id: p.id, name: txt.name, steps: p.steps.map((id, i) => ({ tool: id, href: tool(id).href, short: tool(id).short, ...txt.steps[i] })) }
  })

  const families = FAMILIES.map((f) => ({ id: f.id, href: familyHref(locale, f.id), name: t.families[f.id].name, text: t.families[f.id].text, tools: f.tools.map((id) => ({ id, href: tool(id).href, short: tool(id).short, question: t.catalog.questions[id], does: t.cards[id].does })) }))

  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Orque Tools', url: `${BASE_URL}/${locale}`, description: dict.metadata.home.ogDescription, inLanguage: locale },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Orque',
      url: 'https://orque.co',
      logo: `${BASE_URL}/logo-icon-orque-black.jpeg`,
      founder: { '@type': 'Person', name: 'Maxime Hiblot', url: `${BASE_URL}/${locale}/a-propos` },
    },
    { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: tools.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.title, url: `${BASE_URL}${x.href}` })) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faq.items.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ── Ouverture : une photo, un titre, une recherche ── */}
      <section className="relative flow-root">
        <div className="absolute inset-0 overflow-hidden bg-primary-700">
          <Image src="/photos/hero.jpg" alt={t.hero.coverAlt} width={2146} height={1533} priority sizes="(max-width: 1279px) 1280px, 100vw" className="h-[900px] w-full max-w-none object-cover object-[41%_0] xl:h-auto" />
        </div>
        <div className={`${wrap} relative flex min-h-[640px] flex-col items-center pt-12 text-center sm:pt-16 lg:min-h-[max(660px,51vw)] lg:pt-[4.4vw]`}>
          <h1 className="h1-hero">{t.hero.title.map((l, i) => <span key={l} className="hero-in block" style={{ '--i': i } as React.CSSProperties}>{l}</span>)}</h1>
          <p className="hero-in mt-4 max-w-[560px] lg:mt-6 text-base font-semibold leading-relaxed text-white sm:text-xl" style={{ '--i': 2 } as React.CSSProperties}>{num(t.hero.lead)}</p>
          <div className="hero-in relative z-20 mt-6 w-full max-w-[640px] sm:mt-7" style={{ '--i': 3 } as React.CSSProperties}><ToolSearch tools={tools} labels={{ ...t.search, popular: t.hero.popular }} suggest={POPULAR} /></div>
        </div>
        <div className={`${wrap} relative -mb-16 lg:-mb-10`}>
          <ul className="grid grid-cols-2 overflow-hidden rounded-2xl border border-gray-200 bg-white lg:grid-cols-4">
            {t.facts.map((f, i) => (
              <li key={f.title} className="-mb-px -mr-px flex flex-col gap-2 border-b border-r border-gray-200 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6 sm:py-5">
                <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-primary" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{FACT_ICONS[i]}</svg>
                <span><span className="block text-[15px] font-extrabold leading-snug text-black">{f.title}</span><span className="mt-0.5 block text-[13px] font-medium leading-snug text-gray-600">{num(f.text)}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Trouver son outil ── */}
      <section id="outils" aria-labelledby="t-outils" className={`${wrap} relative scroll-mt-20 pt-28 sm:pt-32 lg:pt-36`}>
        {FAMILIES.map((f) => <span key={f.id} id={f.id} className="absolute top-12 scroll-mt-16" />)}
        <Head id="t-outils" sub={t.catalog.sub} title={t.catalog.title} text={num(t.catalog.text)} />
        <div className="mt-7"><Explorer families={families} see={t.family.see} label={t.catalog.tabs} /></div>
      </section>

      {/* ── Essayer : la photo qui sert d'échelle de profondeur ── */}
      <section aria-labelledby="t-descente" className={`${wrap} ${gap}`}>
        <DepthScrubber locale={locale} labels={t.scrubber} photoAlt={t.hero.photoAlt} names={{ convertisseur: tool('convertisseur').short, ppo2: tool('ppo2').short, consommation: tool('consommation').short }} />
      </section>

      {/* ── Par où commencer ── */}
      <section id="parcours" aria-labelledby="t-parcours" className={`${wrap} ${gap} scroll-mt-0`}>
        <Paths paths={paths} label={t.paths.tabs} sub={t.paths.sub} title={t.paths.title} text={t.paths.text} />
      </section>

      {/* ── Aster : la suite logique, plonger ── */}
      <section aria-labelledby="t-aster" className={gap}>
        <div className={wrap}><AsterIntro t={t.aster} locale={locale} counts={counts} /></div>
        {experiences.length > 3 && <AsterMarquee items={experiences} t={t.aster.live} locale={locale} />}
        <div className={`${wrap} mt-8 lg:mt-12`}><AsterHow t={t.aster} /></div>
      </section>

      {/* ── Pourquoi t'y fier : les preuves, et un calcul posé ── */}
      <section aria-labelledby="t-confiance" className={`${wrap} ${gap}`}>
        <div className="grid gap-9 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <Head id="t-confiance" sub={t.trust.sub} title={t.trust.title} />
            <ul className="mt-7 space-y-6">
              {t.trust.points.map((p) => (
                <li key={p.title} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary"><svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.500 9.500 18 20 6.500" /></svg></span>
                  <span>
                    <span className="block pt-1 text-lg font-extrabold leading-snug text-black">{p.title}</span>
                    <span className="mt-1 block text-base font-medium leading-relaxed text-gray-600">{p.text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-8"><Link href={`/${locale}/a-propos#methode`} className={outlineBtn}>{t.trust.cta}</Link></div>
          </div>
          <div className="rounded-[28px] border border-gray-200 p-6 sm:p-10">
            <p className="text-base font-semibold leading-relaxed text-black sm:text-[17px]">{t.trust.text}</p>
            <ol className="mt-6 space-y-5">
              {t.trust.steps.map((s, i) => {
                const last = i === t.trust.steps.length - 1
                return (
                  <li key={s.text} className={last ? 'rounded-2xl bg-primary p-6 text-white' : ''}>
                    <p className={`font-extrabold leading-none tracking-tight tabular-nums ${last ? 'text-[56px]' : 'text-[24px] text-black sm:text-[32px]'}`}>
                      {calc(s.calc)}<span className={`ml-1.5 font-bold tracking-normal ${last ? 'text-2xl' : 'text-base text-gray-600'}`}>{s.unit}</span>
                    </p>
                    <p className={`mt-2 text-[15px] font-medium leading-relaxed ${last ? '' : 'text-gray-600'}`}>{calc(s.text)}</p>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* ── L'équipe ── */}
      <section aria-labelledby="t-equipe" className={`${wrap} ${gap}`}>
        <div className="blue-panel grid gap-10 p-5 py-9 sm:p-10 lg:grid-cols-2 lg:items-center lg:gap-16 lg:p-14">
          <div>
            <p className="text-lg font-bold text-primary-600">{t.team.sub}</p>
            <h2 id="t-equipe" className="h2 mt-1">{t.team.title}</h2>
            {t.team.home.map((x) => <p key={x} className="mt-4 text-base font-medium leading-relaxed text-gray-700 sm:text-[17px]">{x}</p>)}
            <div className="mt-7"><Link href={`/${locale}/a-propos#methode`} className={outlineBtn}>{t.team.more}</Link></div>
          </div>
          <Team t={t.team} />
        </div>
      </section>

      {/* ── FAQ ── */}
      <section aria-labelledby="t-faq" className={`${wrap} ${gap} grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16`}>
        <div>
          <Head id="t-faq" sub={t.faq.sub} title={t.faq.title} />
          <p className="mt-6 text-lg font-extrabold leading-snug text-black">{t.trust.warnTitle}</p>
          <p className="mt-1.5 text-base font-medium leading-relaxed text-gray-600">{t.trust.warn}</p>
        </div>
        <div className="border-t border-gray-200">
          {t.faq.items.map((x) => (
            <details key={x.q} className="faq group border-b border-gray-200">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 text-[17px] font-extrabold leading-snug text-black transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                {x.q}
                <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-primary transition-transform duration-200 group-open:rotate-45" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
              </summary>
              <p className="max-w-[68ch] pb-6 text-base font-medium leading-relaxed text-gray-600">{x.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── L'écosystème Orque ── */}
      <section aria-labelledby="t-projets" className={`${wrap} ${gap} pb-20 lg:pb-28`}>
        <p className="text-lg font-bold text-primary-600">{t.projects.sub}</p>
        <h2 id="t-projets" className="h2 mt-1"><Branded text={t.projects.title} /></h2>
        <p className="mt-3 max-w-2xl text-base font-medium leading-relaxed text-gray-600 sm:text-[17px]">{t.projects.text}</p>
        <ul className="mt-7 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5">
          {t.projects.items.map((p) => (
            <li key={p.id}>
              <a href={PROJECT_LINKS[p.id](locale)} className="press flex h-full items-center gap-4 rounded-2xl border border-gray-200 p-4 hover:border-primary sm:p-5">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white text-primary">{PROJECT_MARKS[p.id]}</span>
                <span>
                  <span className="block text-lg font-extrabold leading-snug text-black">{p.title}</span>
                  <span className="mt-0.5 block text-[15px] font-medium leading-snug text-gray-600">{p.text}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
