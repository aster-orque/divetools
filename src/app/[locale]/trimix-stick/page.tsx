import type { Metadata } from 'next'
import TrimixStickCalculator from '@/components/TrimixStickCalculator'
import ToolPage from '@/components/ToolPage'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const m = dict.metadata.txstick
  return {
    title: m.title,
    description: m.description,
    keywords: m.keywords,
    alternates: getAlternates('/trimix-stick', locale),
    ...socialMeta(locale, '/trimix-stick', { title: m.ogTitle, description: m.ogDescription, image: '/og-trimix-stick.png' }),
  }
}

export default async function TrimixStickPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.txstick
  return (
    <ToolPage t={t} dict={dict} locale={locale} slug="trimix-stick" icon="He">
      <TrimixStickCalculator labels={t} />
    </ToolPage>
  )
}
