import type { Metadata } from 'next'
import SonicNozzleCalculator from '@/components/SonicNozzleCalculator'
import ToolPage from '@/components/ToolPage'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const m = dict.metadata.buse
  return {
    title: m.title,
    description: m.description,
    keywords: m.keywords,
    alternates: getAlternates('/buse-sonique', locale),
    ...socialMeta(locale, '/buse-sonique', { title: m.ogTitle, description: m.ogDescription, image: '/og-buse-sonique.png' }),
  }
}

export default async function SonicNozzlePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.buse
  return (
    <ToolPage t={t} dict={dict} locale={locale} slug="buse-sonique" icon="◎">
      <SonicNozzleCalculator labels={t} />
    </ToolPage>
  )
}
