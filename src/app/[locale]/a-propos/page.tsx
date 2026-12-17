import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Branded } from '@/components/Brand'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, BASE_URL, getAlternates, socialMeta } from '@/i18n/config'
import { CONTACT, SOCIALS } from '@/lib/links'
import { toolItems } from '@/lib/tools'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = (await getDictionary(locale as Locale)).site.about
  return {
    title: { absolute: t.metaTitle },
    description: t.metaDescription,
    alternates: getAlternates('/a-propos', locale),
    ...socialMeta(locale, '/a-propos', { title: t.metaTitle, description: t.metaDescription, image: '/og-default.png' }),
  }
}

const wrap = 'mx-auto max-w-[1240px] px-4 sm:px-6'
const body = 'text-base font-medium leading-relaxed text-gray-600 sm:text-[17px]'

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.site.about
  const tools = toolItems(dict, locale)
  const url = `${BASE_URL}/${locale}/a-propos`
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url,
      inLanguage: locale,
      mainEntity: {
        '@type': 'Person',
        name: 'Maxime Hiblot',
        description: t.metaDescription,
        image: `${BASE_URL}/photos/maxime-portrait.png`,
        worksFor: { '@type': 'Organization', name: 'Orque', url: 'https://orque.co' },
        sameAs: SOCIALS.map((s) => s.href),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Orque Tools', item: `${BASE_URL}/${locale}` },
        { '@type': 'ListItem', position: 2, name: t.crumb, item: url },
      ],
    },
  ]
  const sub = 'text-lg font-bold text-primary-600'

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className={`${wrap} grid items-center gap-10 py-10 lg:grid-cols-2 lg:gap-16 lg:py-16`}>
        <div>
          <h1 className="h1-page">{t.title.map((l) => <span key={l} className="block">{l}</span>)}</h1>
          <p className="mt-5 max-w-[540px] text-lg font-medium leading-relaxed text-gray-600">{t.lead}</p>
        </div>
        <div className="relative aspect-[4/5] max-h-[600px] w-full overflow-hidden rounded-2xl sm:aspect-[4/3] lg:aspect-[5/6]">
          <Image src="/photos/maxime-tortue.jpg" alt={dict.site.hero.photoAlt} fill priority sizes="(max-width: 1024px) 94vw, 580px" className="object-cover object-[50%_56%]" />
        </div>
      </section>

      <section className={`${wrap} grid gap-8 pb-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16 lg:pb-24`}>
        <Image src="/photos/maxime-portrait.png" alt={dict.site.maxime.portraitAlt} width={500} height={500} sizes="340px" className="w-[200px] lg:w-full lg:max-w-[340px]" />
        <div>
          <p className={sub}>{t.storySub}</p>
          <h2 className="h2 mt-1">{t.storyTitle}</h2>
          {t.story.map((p) => <p key={p} className={`mt-4 max-w-[68ch] ${body}`}><Branded text={p} /></p>)}
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="https://blog.orque.co" className="inline-flex min-h-[52px] items-center rounded-full bg-primary px-7 text-base font-bold text-white transition-colors hover:bg-primary-600">{t.blog}</a>
            <a href={CONTACT} className="inline-flex min-h-[52px] items-center rounded-full border-[1.5px] border-primary px-7 text-base font-bold text-primary-600 transition-colors hover:bg-primary-50">{t.contact}</a>
          </div>
          <div className="mt-10 flex max-w-[68ch] items-start gap-4 border-t border-gray-200 pt-8 sm:items-center sm:gap-6">
            <Image src="/photos/etienne-portrait.png" alt={t.partner.alt} width={500} height={500} sizes="112px" className="w-20 shrink-0 sm:w-28" />
            <div>
              <h3 className="text-xl font-extrabold leading-snug text-black">{t.partner.title}</h3>
              <p className="text-base font-bold text-primary-600">{t.partner.role}</p>
              <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-gray-600 sm:text-base">{t.partner.text}</p>
            </div>
          </div>
        </div>
      </section>

      <section id="methode" className={`${wrap} scroll-mt-24 pb-16 lg:pb-24`}>
        <p className={sub}>{t.methodSub}</p>
        <h2 className="h2 mt-1">{t.methodTitle}</h2>
        <ol className="path-steps mt-9 grid lg:grid-cols-4">
          {t.method.map((m, i) => (
            <li key={m.title} className="path-step relative flex gap-4 pb-7 lg:block lg:pb-0 lg:pr-8">
              <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-base font-extrabold text-white">{i + 1}</span>
              <div className="lg:mt-5">
                <h3 className="text-lg font-extrabold leading-snug text-black">{m.title}</h3>
                <p className="mt-1 text-[15px] font-medium leading-relaxed text-gray-600">{m.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="sources" className={`${wrap} scroll-mt-24 pb-16 lg:pb-24`}>
        <p className={sub}>{t.sourcesSub}</p>
        <h2 className="h2 mt-1">{t.sourcesTitle}</h2>
        <table className="mt-8 block w-full text-left md:table">
          <thead className="sr-only md:not-sr-only md:table-header-group">
            <tr>{t.sourcesHead.map((h) => <th key={h} scope="col" className="border-b-2 border-black py-3 pr-6 text-sm font-bold text-black">{h}</th>)}</tr>
          </thead>
          <tbody className="block border-t border-gray-200 md:table-row-group">
            {t.sources.map((s) => (
              <tr key={s.name} className="block border-b border-gray-200 py-5 md:table-row md:py-0">
                <th scope="row" className="block text-[17px] font-extrabold leading-snug text-black md:table-cell md:w-[27%] md:py-5 md:pr-6 md:align-top">{s.name}</th>
                <td className="mt-1 block text-[15px] font-medium leading-relaxed text-gray-600 md:table-cell md:w-[38%] md:py-5 md:pr-6 md:align-top">{s.text}</td>
                <td className="mt-2 block md:table-cell md:py-5 md:align-top">
                  <ul className="flex flex-wrap gap-x-4 gap-y-1">
                    {s.tools.map((id) => {
                      const x = tools.find((y) => y.id === id)!
                      return <li key={id}><Link href={x.href} className="inline-flex min-h-8 items-center text-[15px] font-bold text-primary-600 underline decoration-primary/40 underline-offset-4 transition-colors hover:decoration-primary">{x.short}</Link></li>
                    })}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="limites" className={`${wrap} scroll-mt-24 pb-16 lg:pb-24`}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
          <div>
            <p className={sub}>{t.limitsSub}</p>
            <h2 className="h2 mt-1">{t.limitsTitle}</h2>
            <ul className="mt-6 border-t border-gray-200">
              {t.limits.map((l) => <li key={l} className="border-b border-gray-200 py-4 text-[17px] font-semibold leading-relaxed text-black">{l}</li>)}
            </ul>
          </div>
          <div className="self-end rounded-2xl border-2 border-primary p-6 sm:p-8">
            <p className="text-2xl font-extrabold leading-tight tracking-tight text-black">{t.errorTitle}</p>
            <p className={`mt-2 ${body}`}>{t.errorText}</p>
            <a href={CONTACT} className="mt-6 inline-flex min-h-[52px] items-center rounded-full bg-primary px-7 text-base font-bold text-white transition-colors hover:bg-primary-600">{t.contact}</a>
          </div>
        </div>
      </section>
    </>
  )
}
