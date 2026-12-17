import Link from 'next/link'
import { Branded, Orque } from '@/components/Brand'
import { ORQUE, PROJECT_LINKS, SOCIALS } from '@/lib/links'
import { FAMILIES, familyHref } from '@/lib/tools'
import type fr from '@/i18n/dictionaries/fr'

export default function Footer({ locale, site }: { locale: string; site: (typeof fr)['site'] }) {
  const t = site.footer
  const head = 'text-base font-extrabold text-black'
  const link = 'inline-flex min-h-9 items-center text-[15px] font-medium text-gray-600 transition-colors hover:text-primary'
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Link href={`/${locale}`} className="text-[28px] leading-none tracking-tight"><Orque /> <span className="text-lg font-semibold tracking-normal text-gray-600">Tools</span></Link>
            <p className="mt-4 max-w-xs text-[15px] font-medium leading-relaxed text-gray-600">{t.tagline}</p>
            <div className="-ml-1 mt-4 flex flex-wrap gap-2">
              {SOCIALS.map((s) => (
                <a key={s.name} href={s.href} aria-label={s.name} className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 text-black transition-colors hover:border-primary hover:text-primary">
                  <svg aria-hidden className="h-[18px] w-[18px]" fill="currentColor" viewBox="0 0 24 24"><path d={s.path} /></svg>
                </a>
              ))}
            </div>
          </div>
          <nav aria-label={t.tools}>
            <p className={head}>{t.tools}</p>
            <ul className="mt-3">{FAMILIES.map((f) => <li key={f.id}><Link href={familyHref(locale, f.id)} className={link}>{site.families[f.id].name}</Link></li>)}</ul>
          </nav>
          <nav aria-label={t.projects.replace('{orque}', 'Orque')}>
            <p className={head}><Branded text={t.projects} /></p>
            <ul className="mt-3">{site.projects.items.map((p) => <li key={p.id}><a href={PROJECT_LINKS[p.id](locale)} className={link}>{p.title}</a></li>)}
              <li><a href={ORQUE} className={link}>{t.site}</a></li>
            </ul>
          </nav>
          <nav aria-label={t.more}>
            <p className={head}>{t.more}</p>
            <ul className="mt-3">
              <li><Link href={`/${locale}/a-propos`} className={link}>{site.nav.about}</Link></li>
              <li><Link href={`/${locale}/a-propos#methode`} className={link}>{site.nav.method}</Link></li>
              <li><a href="https://blog.orque.co/contact/" className={link}>{t.contact}</a></li>
              <li><a href="https://blog.orque.co/mentions-legales/" className={link}>{t.legal}</a></li>
              <li><a href="https://blog.orque.co/confidentialite/" className={link}>{t.privacy}</a></li>
            </ul>
          </nav>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-gray-200 pt-6 text-sm font-medium text-gray-600 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} <Orque /></p>
          <p>{t.note}</p>
        </div>
      </div>
    </footer>
  )
}
