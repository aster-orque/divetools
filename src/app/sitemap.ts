import type { MetadataRoute } from 'next'
import { BASE_URL, LOCALES } from '@/i18n/config'
import { TOOL_IDS } from '@/lib/tools'

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    { path: '', priority: 1 },
    ...TOOL_IDS.map((id) => ({ path: `/${id}`, priority: 0.9 })),
    { path: '/a-propos', priority: 0.6 },
  ]
  return LOCALES.flatMap((locale) =>
    pages.map(({ path, priority }) => ({
      url: `${BASE_URL}/${locale}${path}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority,
      alternates: { languages: { fr: `${BASE_URL}/fr${path}`, en: `${BASE_URL}/en${path}` } },
    })),
  )
}
