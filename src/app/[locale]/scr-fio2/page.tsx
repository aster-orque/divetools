import type { Metadata } from 'next'
import ScrFio2Calculator from '@/components/ScrFio2Calculator'
import ToolPage from '@/components/ToolPage'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, getAlternates, socialMeta } from '@/i18n/config'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const m = dict.metadata.scrfio2
  return {
    title: m.title,
    description: m.description,
    keywords: m.keywords,
    alternates: getAlternates('/scr-fio2', locale),
    ...socialMeta(locale, '/scr-fio2', { title: m.ogTitle, description: m.ogDescription, image: '/og-scr-fio2.png' }),
  }
}

export default async function ScrFio2Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)
  const t = dict.scrfio2
  return (
    <ToolPage t={t} dict={dict} locale={locale} slug="scr-fio2" icon="O₂">
      <ScrFio2Calculator labels={t} />
    </ToolPage>
  )
}
