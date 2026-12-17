import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Branded } from '@/components/Brand'
import ToolIcon from '@/components/ToolIcon'
import ToolSearch from '@/components/ToolSearch'
import DepthScrubber from '@/components/home/DepthScrubber'
import Paths from '@/components/home/Paths'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, BASE_URL, getAlternates } from '@/i18n/config'
import { INSTAGRAM, PROJECT_LINKS } from '@/lib/links'
import { mod, modRaw, pMax } from '@/lib/mod/engine'
import { FAMILIES, PATHS, POPULAR, TOOL_IDS, toolItems } from '@/lib/tools'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  return {
    title: dict.metadata.home.title,
    description: dict.metadata.home.description,
    alternates: getAlternates('', locale),
  }
}

const primaryBtn = 'inline-flex min-h-[52px] items-center justify-center rounded-full bg-primary px-7 text-base font-bold text-white transition-colors hover:bg-primary-600'
const outlineBtn = 'inline-flex min-h-[52px] items-center justify-center rounded-full border-[1.5px] border-primary bg-white px-7 text-base font-bold text-primary-600 transition-colors hover:bg-primary-50'
const wrap = 'mx-auto max-w-[1240px] px-4 sm:px-6'

function Head({ sub, title, text, id }: { sub: string; title: string; text?: string; id?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-lg font-bold text-primary-600">{sub}</p>
      <h2 id={id} className="h2 mt-1">{title}</h2>
      {text && <p className="mt-3 text-base font-medium leading-relaxed text-gray-600 sm:text-[17px]">{text}</p>}
    </div>
  )
}

const FACT_ICONS = [
  <path key="0" d="M4 12.500 9.500 18 20 6.500" />,
  <g key="1"><circle cx="12" cy="8" r="4" /><path d="M4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500M3 3l18 18" /></g>,
  <path key="2" d="M17 5H7l6 7-6 7h10" />,
  <g key="3"><rect x="7" y="2.500" width="10" height="19" rx="2.500" /><path d="M11 18.500h2" /></g>,
]

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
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

      {/* ── Ouverture : la recherche, et la photo qui sert d'échelle de profondeur ── */}
      <section className={`${wrap} grid items-center gap-10 pb-12 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:gap-12 lg:pb-16 lg:pt-10`}>
        <div>
          <h1 className="h1">{t.hero.title.map((l) => <span key={l} className="block">{l}</span>)}</h1>
          <p className="mt-5 max-w-[520px] text-[17px] font-medium leading-relaxed text-gray-600 sm:text-lg">{num(t.hero.lead)}</p>
          <div className="mt-7 max-w-[520px]"><ToolSearch tools={tools} labels={t.search} /></div>
          <p className="mt-6 text-sm font-bold text-gray-700">{t.hero.popular}</p>
          <ul className="mt-2.5 flex max-w-[540px] flex-wrap gap-2">
            {POPULAR.map((id) => (
              <li key={id}>
                <Link href={tool(id).href} className="inline-flex h-11 items-center gap-2 rounded-full border border-gray-300 px-4 text-sm font-bold text-black transition-colors hover:border-primary hover:text-primary">
                  <ToolIcon id={id} className="h-5 w-5 text-primary" />{tool(id).short}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <DepthScrubber locale={locale} labels={t.scrubber} photoAlt={t.hero.photoAlt} names={{ convertisseur: tool('convertisseur').short, ppo2: tool('ppo2').short, consommation: tool('consommation').short }} />
      </section>

      <section className={wrap}>
        <ul className="grid gap-x-8 gap-y-5 border-y border-gray-200 py-7 min-[430px]:grid-cols-2 lg:grid-cols-4">
          {t.facts.map((f, i) => (
            <li key={f.title} className="flex items-start gap-3">
              <svg aria-hidden viewBox="0 0 24 24" className="mt-0.5 h-6 w-6 shrink-0 text-primary" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{FACT_ICONS[i]}</svg>
              <span><span className="block text-base font-extrabold text-black">{f.title}</span><span className="block text-sm font-medium leading-snug text-gray-600">{num(f.text)}</span></span>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Par où commencer ── */}
      <section id="parcours" aria-labelledby="t-parcours" className={`${wrap} scroll-mt-20 py-16 lg:py-24`}>
        <Head id="t-parcours" sub={t.paths.sub} title={t.paths.title} text={t.paths.text} />
        <div className="mt-7"><Paths paths={paths} label={t.paths.tabs} /></div>
      </section>

      {/* ── Les cinq familles ── */}
      <section id="outils" aria-labelledby="t-outils" className={`${wrap} scroll-mt-20 pb-16 lg:pb-24`}>
        <Head id="t-outils" sub={t.catalog.sub} title={num(t.catalog.title)} text={t.catalog.text} />
        <div className="mt-10 space-y-14 lg:mt-12 lg:space-y-20">
          {FAMILIES.map((f) => (
            <div key={f.id} id={f.id} className="grid scroll-mt-24 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <div className="relative aspect-[16/9] overflow-hidden rounded-2xl lg:aspect-[4/3]">
                  <Image src={`/photos/${f.id}.jpg`} alt="" fill sizes="(max-width: 1024px) 94vw, 390px" className="object-cover" />
                </div>
                <h3 className="mt-5 text-2xl font-extrabold leading-tight tracking-tight text-black sm:text-[28px]">{t.families[f.id].name}</h3>
                <p className="mt-2 text-base font-medium leading-relaxed text-gray-600">{t.families[f.id].text}</p>
              </div>
              <ul className="grid content-start sm:grid-cols-2 sm:gap-x-8">
                {f.tools.map((id) => (
                  <li key={id} className="border-b border-gray-200">
                    <Link href={tool(id).href} className="group flex h-full items-center gap-4 py-3 sm:items-start sm:py-5">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white"><ToolIcon id={id} /></span>
                      <span>
                        <span className="block text-[17px] font-extrabold leading-snug text-black transition-colors group-hover:text-primary">{tool(id).title}</span>
                        <span className="mt-1 hidden text-sm font-medium leading-relaxed text-gray-600 sm:block">{tool(id).description}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pourquoi t'y fier : un calcul posé, puis les preuves ── */}
      <section aria-labelledby="t-confiance" className={`${wrap} pb-16 lg:pb-24`}>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <Head id="t-confiance" sub={t.trust.sub} title={t.trust.title} text={t.trust.text} />
            <ol className="mt-7 border-t border-gray-200">
              {t.trust.steps.map((s, i) => {
                const last = i === t.trust.steps.length - 1
                return (
                  <li key={s.text} className="border-b border-gray-200 py-5">
                    <p className={`font-extrabold leading-none tracking-tight tabular-nums ${last ? 'text-[56px] text-primary' : 'text-[26px] text-black sm:text-[32px]'}`}>
                      {calc(s.calc)}<span className={`ml-1.5 font-bold tracking-normal ${last ? 'text-2xl' : 'text-base text-gray-600'}`}>{s.unit}</span>
                    </p>
                    <p className="mt-2 text-[15px] font-medium leading-relaxed text-gray-600">{calc(s.text)}</p>
                  </li>
                )
              })}
            </ol>
          </div>
          <div className="flex flex-col lg:pt-9">
            <ul className="space-y-7">
              {t.trust.points.map((p) => (
                <li key={p.title}>
                  <p className="text-xl font-extrabold leading-snug text-black">{p.title}</p>
                  <p className="mt-1.5 text-base font-medium leading-relaxed text-gray-600">{p.text}</p>
                </li>
              ))}
            </ul>
            <div className="mb-10 mt-8"><Link href={`/${locale}/a-propos#methode`} className={outlineBtn}>{t.trust.cta}</Link></div>
            <div className="rounded-2xl border-2 border-primary p-6 lg:mt-auto">
              <p className="text-xl font-extrabold leading-snug text-black">{t.trust.warnTitle}</p>
              <p className="mt-2 text-base font-medium leading-relaxed text-gray-600">{t.trust.warn}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Maxime ── */}
      <section aria-labelledby="t-maxime" className={`${wrap} pb-16 lg:pb-24`}>
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <Image src="/photos/maxime-portrait.png" alt={t.maxime.portraitAlt} width={500} height={500} sizes="(max-width: 1024px) 260px, 420px" className="w-[220px] sm:w-[280px] lg:mx-auto lg:w-full lg:max-w-[420px]" />
          <div>
            <p className="text-lg font-bold text-primary-600">{t.maxime.sub}</p>
            <h2 id="t-maxime" className="h2 mt-1">{t.maxime.title.map((l) => <span key={l} className="block">{l}</span>)}</h2>
            {t.maxime.text.map((p) => <p key={p} className="mt-4 text-base font-medium leading-relaxed text-gray-600 sm:text-[17px]"><Branded text={p} /></p>)}
            <ul className="mt-6 grid gap-x-8 border-t border-gray-200 min-[430px]:grid-cols-2">
              {t.maxime.creds.map((c) => (
                <li key={c.title} className="border-b border-gray-200 py-3.5"><span className="block text-base font-extrabold text-black">{c.title}</span><span className="block text-sm font-medium text-gray-600">{c.text}</span></li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={`/${locale}/a-propos`} className={primaryBtn}>{t.maxime.more}</Link>
              <a href={INSTAGRAM} className={outlineBtn}>{t.maxime.instagram}</a>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section aria-labelledby="t-faq" className={`${wrap} grid gap-8 pb-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12 lg:pb-24`}>
        <Head id="t-faq" sub={t.faq.sub} title={t.faq.title} />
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

      {/* ── Les autres projets ── */}
      <section aria-labelledby="t-projets" className={`${wrap} pb-16 lg:pb-24`}>
        <h2 id="t-projets" className="text-2xl font-extrabold tracking-tight text-black sm:text-[28px]"><Branded text={t.projects.title} /></h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {t.projects.items.map((p) => (
            <li key={p.id}>
              <a href={PROJECT_LINKS[p.id](locale)} className="flex h-full items-center gap-4 rounded-2xl border border-gray-200 p-4 transition-colors hover:border-primary">
                <ProjectMark id={p.id} />
                <span><span className="block text-[17px] font-extrabold text-black">{p.title}</span><span className="block text-sm font-medium leading-snug text-gray-600">{p.text}</span></span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function ProjectMark({ id }: { id: string }) {
  const box = 'flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white'
  if (id === 'aster') return <span className={box}><Image src="/photos/logo-aster.png" alt="" width={46} height={18} /></span>
  if (id === 'narcose') return <span className={box}><Image src="/photos/narcose.jpg" alt="" width={56} height={56} /></span>
  if (id === 'youtube') return <span className={box}><svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8"><rect x="1.500" y="5" width="21" height="14" rx="4" fill="#f00" /><path d="m10 9 5 3-5 3z" fill="#fff" /></svg></span>
  return <span className={`${box} text-2xl font-extrabold text-black`}>O<span className="text-primary">.</span></span>
}
