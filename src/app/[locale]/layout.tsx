import type { Metadata } from 'next'
import { Poppins } from 'next/font/google'
import { getDictionary } from '@/i18n/get-dictionary'
import { Locale, LOCALES, BASE_URL, getAlternates } from '@/i18n/config'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { toolItems } from '@/lib/tools'
import '../globals.css'

/* Servie par notre domaine (pas d'appel à Google Fonts chez le visiteur). */
const poppins = Poppins({ subsets: ['latin', 'latin-ext'], weight: ['400', '500', '600', '700', '800'], variable: '--font-poppins', display: 'swap' })

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)

  return {
    metadataBase: new URL(BASE_URL),
    title: {
      default: dict.metadata.home.title,
      template: '%s | Orque Tools',
    },
    description: dict.metadata.home.description,
    keywords: ['plongée', 'nitrox', 'calculateur plongée', 'outils plongeur', 'MOD nitrox'],
    authors: [{ name: 'Maxime Hiblot', url: `${BASE_URL}/${locale}/a-propos` }],
    creator: 'Orque',
    openGraph: {
      type: 'website',
      locale: locale === 'fr' ? 'fr_FR' : 'en_US',
      url: `${BASE_URL}/${locale}`,
      siteName: 'Orque Tools',
      title: dict.metadata.home.ogTitle,
      description: dict.metadata.home.ogDescription,
      images: [{ url: '/og-default.png', width: 1200, height: 630, alt: 'Orque Tools' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: dict.metadata.home.ogTitle,
      description: dict.metadata.home.ogDescription,
      images: ['/og-default.png'],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: getAlternates('', locale),
  }
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const dict = await getDictionary(locale as Locale)

  return (
    <html lang={locale} className={poppins.variable}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32" />
        <link rel="icon" href="/favicon-16x16.png" type="image/png" sizes="16x16" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <link rel="dns-prefetch" href="https://www.asterdive.com" />
        <link rel="dns-prefetch" href="https://blog.orque.co" />
        <link rel="dns-prefetch" href="https://imagedelivery.net" />
      </head>
      <body className="min-h-screen flex flex-col bg-white text-black">
        <a href="#contenu" className="sr-only z-[110] rounded-full bg-primary px-5 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">{dict.site.nav.skip}</a>
        <Navbar locale={locale} labels={{ ...dict.site.nav, family: dict.site.family.all }} search={dict.site.search} tools={toolItems(dict, locale)} families={dict.site.families} />
        <main id="contenu" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <Footer locale={locale} site={dict.site} />
      </body>
    </html>
  )
}
