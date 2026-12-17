import type { Metadata } from 'next'
import TrimixPpCalculator from '@/components/TrimixPpCalculator'
import ToolPage from '@/components/ToolPage'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const m = dict.metadata.txpp
  return {
    title: m.title,
    description: m.description,
    keywords: m.keywords,
    alternates: getAlternates('/trimix-pp', locale),
    ...socialMeta(locale, '/trimix-pp', { title: m.ogTitle, description: m.ogDescription, image: '/og-trimix-pp.png' }),
  }
}

export default async function TrimixPpPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.txpp
  return (
    <ToolPage t={t} dict={dict} locale={locale} slug="trimix-pp" icon="He">
      <TrimixPpCalculator labels={t} />
    </ToolPage>
  )
}
