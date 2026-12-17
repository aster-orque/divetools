import type { Metadata } from 'next'
import PressureConverter from '@/components/PressureConverter'
import DisclaimerModal from '@/components/DisclaimerModal'
import { ToolHeader, ToolOutro } from '@/components/ToolFrame'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, BASE_URL, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)

  return {
    title: dict.metadata.convertisseur.title,
    description: dict.metadata.convertisseur.description,
    keywords: dict.metadata.convertisseur.keywords,
    alternates: getAlternates('/convertisseur', locale),
    ...socialMeta(locale, '/convertisseur', {
      title: dict.metadata.convertisseur.ogTitle,
      description: dict.metadata.convertisseur.ogDescription,
      image: '/og-convertisseur.png',
    }),
  }
}

export default async function ConvertisseurPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: dict.converter.jsonLd.appName,
      description: dict.converter.jsonLd.appDescription,
      url: `${BASE_URL}/${locale}/convertisseur`,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'EUR',
      },
      provider: {
        '@type': 'Organization',
        name: 'Aster',
        url: 'https://www.asterdive.com',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: dict.converter.jsonLd.breadcrumbHome,
          item: `${BASE_URL}/${locale}`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: dict.converter.jsonLd.appName,
          item: `${BASE_URL}/${locale}/convertisseur`,
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: dict.converter.faq.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    },
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <DisclaimerModal labels={dict.disclaimer} />
      <div className="mx-auto max-w-3xl px-4 py-10 md:px-6 md:py-14">
        <ToolHeader id="convertisseur" dict={dict} locale={locale} title={dict.converter.title} subtitle={dict.converter.subtitle} />

        {/* ── Converter ──────────────────────────────────────────── */}
        <PressureConverter labels={dict.converter} />

        {/* ── SEO content ─────────────────────────────────────────── */}
        <details className="group mt-12 border-t border-gray-200 pt-8">
          <summary className="mx-auto flex w-fit cursor-pointer list-none items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-black shadow-soft transition-all duration-200 ease-out-expo marker:hidden hover:border-primary hover:text-primary [&::-webkit-details-marker]:hidden">
            {dict.site.tool.learn.convertisseur}
            <span aria-hidden className="transition-transform duration-200 group-open:rotate-180">⌄</span>
          </summary>
          <div className="mt-10 animate-fade-in space-y-10">
          {dict.converter.seo.map((section) => (
            <section key={section.title}>
              <h2 className="mb-3 text-lg font-semibold text-black">
                {section.title}
              </h2>
              <p className="text-sm leading-relaxed text-gray-500">
                {section.content}
              </p>
            </section>
          ))}
          </div>
        </details>
      </div>
      <ToolOutro id="convertisseur" dict={dict} locale={locale} />
    </>
  )
}
