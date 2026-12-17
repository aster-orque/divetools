import type { Metadata } from 'next'
import ScrMetabolicCalculator from '@/components/ScrMetabolicCalculator'
import ToolPage from '@/components/ToolPage'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const m = dict.metadata.scrmeta
  return {
    title: m.title,
    description: m.description,
    keywords: m.keywords,
    alternates: getAlternates('/scr-metabolique', locale),
    ...socialMeta(locale, '/scr-metabolique', { title: m.ogTitle, description: m.ogDescription, image: '/og-scr-metabolique.png' }),
  }
}

export default async function ScrMetabolicPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.scrmeta
  return (
    <ToolPage t={t} dict={dict} locale={locale} slug="scr-metabolique" icon="VO₂">
      <ScrMetabolicCalculator labels={t} />
    </ToolPage>
  )
}
