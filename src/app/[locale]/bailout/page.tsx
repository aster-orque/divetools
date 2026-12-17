import type { Metadata } from 'next'
import BailoutCalculator from '@/components/BailoutCalculator'
import ToolPage from '@/components/ToolPage'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const m = dict.metadata.bailout
  return {
    title: m.title,
    description: m.description,
    keywords: m.keywords,
    alternates: getAlternates('/bailout', locale),
    ...socialMeta(locale, '/bailout', { title: m.ogTitle, description: m.ogDescription, image: '/og-bailout.png' }),
  }
}

export default async function BailoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.bailout
  return (
    <ToolPage t={t} dict={dict} locale={locale} slug="bailout" icon="🛟">
      <BailoutCalculator labels={t} />
    </ToolPage>
  )
}
