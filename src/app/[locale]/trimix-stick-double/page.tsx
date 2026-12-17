import type { Metadata } from 'next'
import TrimixDoubleStickCalculator from '@/components/TrimixDoubleStickCalculator'
import ToolPage from '@/components/ToolPage'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const m = dict.metadata.txstick2
  return {
    title: m.title,
    description: m.description,
    keywords: m.keywords,
    alternates: getAlternates('/trimix-stick-double', locale),
    ...socialMeta(locale, '/trimix-stick-double', { title: m.ogTitle, description: m.ogDescription, image: '/og-trimix-stick-double.png' }),
  }
}

export default async function TrimixDoubleStickPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.txstick2
  return (
    <ToolPage t={t} dict={dict} locale={locale} slug="trimix-stick-double" icon="He">
      <TrimixDoubleStickCalculator labels={t} />
    </ToolPage>
  )
}
