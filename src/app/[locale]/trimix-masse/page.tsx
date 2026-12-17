import type { Metadata } from 'next'
import TrimixWeightCalculator from '@/components/TrimixWeightCalculator'
import ToolPage from '@/components/ToolPage'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const m = dict.metadata.txmasse
  return {
    title: m.title,
    description: m.description,
    keywords: m.keywords,
    alternates: getAlternates('/trimix-masse', locale),
    ...socialMeta(locale, '/trimix-masse', { title: m.ogTitle, description: m.ogDescription, image: '/og-trimix-masse.png' }),
  }
}

export default async function TrimixWeightPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.txmasse
  return (
    <ToolPage t={t} dict={dict} locale={locale} slug="trimix-masse" icon="kg">
      <TrimixWeightCalculator labels={t} />
    </ToolPage>
  )
}
