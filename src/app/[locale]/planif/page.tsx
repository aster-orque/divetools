import type { Metadata } from 'next'
import DivePlanCalculator from '@/components/DivePlanCalculator'
import ToolPage from '@/components/ToolPage'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const m = dict.metadata.planif
  return {
    title: m.title,
    description: m.description,
    keywords: m.keywords,
    alternates: getAlternates('/planif', locale),
    ...socialMeta(locale, '/planif', { title: m.ogTitle, description: m.ogDescription, image: '/og-planif.png' }),
  }
}

export default async function DivePlanPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.planif
  return (
    <ToolPage t={t} dict={dict} locale={locale} slug="planif" icon="🗒️">
      <DivePlanCalculator labels={t} />
    </ToolPage>
  )
}
