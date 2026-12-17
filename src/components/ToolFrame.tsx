/** Habillage commun des pages outil : en-tête (famille, titre) et suite (outils voisins, auteur, rappel de sécurité). */
import Image from 'next/image'
import Link from 'next/link'
import { AsterCard } from '@/components/Aster'
import ToolIcon from '@/components/ToolIcon'
import { familyHref, familyOf, NEXT, toolItems, type ToolId } from '@/lib/tools'
import type fr from '@/i18n/dictionaries/fr'

type Dict = typeof fr

export function ToolHeader({ id, dict, locale, title, subtitle }: { id: ToolId; dict: Dict; locale: string; title: string; subtitle: string }) {
  const family = familyOf(id)
  const home = dict.site.nav.tools
  return (
    <div className="mb-6 md:mb-10">
      <nav aria-label={home} className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-gray-600">
        <Link href={`/${locale}`} className="inline-flex min-h-9 items-center transition-colors hover:text-primary">{home}</Link>
        <span aria-hidden className="text-gray-300">/</span>
        <Link href={familyHref(locale, family)} className="inline-flex min-h-9 items-center text-primary-600 transition-colors hover:underline">{dict.site.families[family].name}</Link>
      </nav>
      <div className="mt-2 flex items-start gap-3 md:items-center md:gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary md:h-14 md:w-14"><ToolIcon id={id} className="h-6 w-6 md:h-7 md:w-7" /></span>
        <h1 className="text-[26px] font-extrabold leading-[1.12] tracking-tight text-black md:text-[42px]">{title}</h1>
      </div>
      <p className="mt-3 max-w-2xl text-[15px] font-medium leading-relaxed text-gray-600 md:text-[17px]">{subtitle}</p>
    </div>
  )
}

export function ToolOutro({ id, dict, locale }: { id: ToolId; dict: Dict; locale: string }) {
  const t = dict.site.tool
  const items = toolItems(dict, locale)
  return (
    <aside className="mx-auto mt-14 max-w-6xl border-t border-gray-200 px-4 pb-14 pt-10 md:px-6">
      <h2 className="text-2xl font-extrabold tracking-tight text-black">{t.next}</h2>
      <ul className="mt-4 grid gap-x-8 md:grid-cols-3">
        {NEXT[id].map((x) => {
          const n = items.find((i) => i.id === x)!
          return (
            <li key={x}>
              <Link href={n.href} className="group flex h-full gap-3.5 border-b border-gray-200 py-4 md:border-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white"><ToolIcon id={x} /></span>
                <span>
                  <span className="block text-base font-extrabold leading-snug text-black transition-colors group-hover:text-primary">{n.title}</span>
                  <span className="mt-0.5 block text-sm font-medium leading-snug text-gray-600">{n.description}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <AsterCard t={dict.site.aster} locale={locale} family={familyOf(id)} />
      <div className="mt-8 flex items-center gap-4">
        <span className="flex shrink-0 -space-x-3">
          {dict.site.team.members.map((m) => <Image key={m.id} src={`/photos/${m.id}-portrait.png`} alt="" width={56} height={56} className="h-14 w-14 rounded-full bg-white" />)}
        </span>
        <p className="text-sm font-medium leading-relaxed text-gray-600">
          <Link href={`/${locale}/a-propos`} className="font-bold text-black hover:text-primary">{t.by}</Link>
          <br />{t.safety}{' '}
          <Link href={`/${locale}/a-propos#methode`} className="font-bold text-primary-600 underline underline-offset-2">{t.method}</Link>
        </p>
      </div>
    </aside>
  )
}
