'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Orque } from '@/components/Brand'
import ToolSearch from '@/components/ToolSearch'
import { LOCALES } from '@/i18n/config'
import { FAMILIES, familyHref, type FamilyId, type ToolItem } from '@/lib/tools'

type Labels = {
  tools: string; family: string; allTools: string; paths: string; method: string; about: string; blog: string
  search: string; book: string; openMenu: string; closeMenu: string; main: string; language: string
}
type SearchLabels = { label: string; placeholder: string; empty: string; results: string; clear: string; close: string }

const Cross = () => <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
const Glass = () => <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
const Chevron = ({ className = '' }: { className?: string }) => <svg aria-hidden viewBox="0 0 24 24" className={`h-4 w-4 ${className}`} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>

export default function Navbar({ locale, labels: t, search, tools, families }: {
  locale: string
  labels: Labels
  search: SearchLabels
  tools: ToolItem[]
  families: Record<FamilyId, { name: string }>
}) {
  const pathname = usePathname()
  const [menu, setMenu] = useState(false) // panneau « Outils » (ordinateur)
  const [mobile, setMobile] = useState(false)
  const header = useRef<HTMLElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [searching, setSearching] = useState(false)

  const current = tools.find((x) => x.href === pathname)
  const home = `/${locale}`
  const links = [
    { href: `${home}#parcours`, label: t.paths },
    { href: `${home}/a-propos#methode`, label: t.method },
    { href: `${home}/a-propos`, label: t.about, current: pathname === `${home}/a-propos` },
  ]

  const closeAll = () => { setMenu(false); setMobile(false) }
  useEffect(closeAll, [pathname])

  useEffect(() => {
    if (!menu && !mobile) return
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') closeAll() }
    const onDown = (e: MouseEvent) => { if (!header.current?.contains(e.target as Node)) closeAll() }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [menu, mobile])

  // La page ne défile pas derrière le menu mobile
  useEffect(() => {
    document.documentElement.style.overflow = mobile ? 'hidden' : ''
    return () => { document.documentElement.style.overflow = '' }
  }, [mobile])

  const openSearch = () => { closeAll(); setSearching(true); dialog.current?.showModal() }
  const closeSearch = () => dialog.current?.close()

  const navLink = 'whitespace-nowrap text-[15px] font-semibold text-black transition-colors hover:text-primary'

  return (
    <>
      <header ref={header} className="sticky top-0 z-50 border-b border-gray-200 bg-white">
        <nav aria-label={t.main} className="mx-auto flex h-16 max-w-[1240px] items-center gap-5 px-4 sm:px-6 lg:h-[76px] xl:gap-6">
          <Link href={home} className="mr-auto shrink-0 text-[26px] leading-none tracking-tight lg:mr-2 lg:text-[28px]">
            <Orque /> <span className="text-[17px] font-semibold tracking-normal text-gray-600 lg:text-lg">Tools</span>
          </Link>

          <div className="hidden flex-1 items-center gap-5 lg:flex xl:gap-6">
            <button type="button" aria-expanded={menu} aria-controls="menu-outils" onClick={() => setMenu((v) => !v)} className={`flex h-11 items-center gap-1.5 ${navLink} ${menu || current ? 'text-primary' : ''}`}>
              {t.tools}<Chevron className={`transition-transform duration-200 ${menu ? 'rotate-180' : ''}`} />
            </button>
            {links.map((l, i) => <Link key={l.href} href={l.href} onClick={closeAll} aria-current={l.current ? 'page' : undefined} className={`${i === 0 ? 'hidden xl:block' : ''} ${navLink} ${l.current ? 'text-primary' : ''}`}>{l.label}</Link>)}
            <a href="https://blog.orque.co" className={`hidden xl:block ${navLink}`}>{t.blog}</a>
          </div>

          <button type="button" onClick={openSearch} aria-label={t.search} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gray-300 text-black transition-colors hover:border-primary hover:text-primary">
            <Glass />
          </button>
          <LangSwitch locale={locale} pathname={pathname} label={t.language} className="hidden lg:flex" />
          <a href={`https://www.asterdive.com/${locale}`} className="hidden h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-primary px-5 text-[15px] font-bold text-white transition-colors hover:bg-primary-600 lg:flex">{t.book}</a>

          <button type="button" aria-expanded={mobile} aria-controls="menu-mobile" aria-label={mobile ? t.closeMenu : t.openMenu} onClick={() => setMobile((v) => !v)} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-black lg:hidden">
            {mobile ? <Cross /> : <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M4 8h16M4 16h16" /></svg>}
          </button>
        </nav>

        {/* Ordinateur : les cinq familles d'un coup d'œil */}
        {menu && (
          <div id="menu-outils" className="animate-menu absolute inset-x-0 top-full hidden max-h-[calc(100vh-76px)] overflow-y-auto border-b border-gray-200 bg-white lg:block">
            <div className="mx-auto grid max-w-[1240px] grid-cols-5 gap-6 px-6 py-9">
              {FAMILIES.map((f) => (
                <div key={f.id}>
                  <Link href={familyHref(locale, f.id)} onClick={closeAll} className="text-[15px] font-extrabold leading-snug text-primary-600 hover:underline">{families[f.id].name}</Link>
                  <ul className="mt-2">
                    {tools.filter((x) => x.family === f.id).map((x) => (
                      <li key={x.id}>
                        <Link href={x.href} onClick={closeAll} aria-current={x.href === pathname ? 'page' : undefined} className={`block py-1.5 text-[15px] font-medium leading-snug transition-colors hover:text-primary ${x.href === pathname ? 'font-bold text-primary' : 'text-black'}`}>{x.short}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Téléphone et tablette : tout l'écran */}
        {mobile && (
          <div id="menu-mobile" className="animate-menu absolute inset-x-0 top-full flex h-[calc(100dvh-64px)] flex-col overflow-y-auto bg-white px-4 pb-8 pt-2 sm:px-6 lg:hidden">
            {FAMILIES.map((f) => (
              <details key={f.id} name="familles" open={current?.family === f.id} className="group border-b border-gray-200">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between text-lg font-extrabold text-black [&::-webkit-details-marker]:hidden">
                  {families[f.id].name}<Chevron className="h-5 w-5 text-primary transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <ul className="grid grid-cols-1 pb-3 min-[430px]:grid-cols-2 min-[430px]:gap-x-4">
                  <li className="min-[430px]:col-span-2"><Link href={familyHref(locale, f.id)} onClick={closeAll} className="flex min-h-11 items-center text-base font-bold text-primary-600">{t.family}</Link></li>
                  {tools.filter((x) => x.family === f.id).map((x) => (
                    <li key={x.id}>
                      <Link href={x.href} onClick={closeAll} aria-current={x.href === pathname ? 'page' : undefined} className={`flex min-h-11 items-center text-base font-medium ${x.href === pathname ? 'font-bold text-primary' : 'text-gray-700'}`}>{x.short}</Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
            <div className="mt-3">
              {[...links, { href: 'https://blog.orque.co', label: t.blog }].map((l) => <Link key={l.href} href={l.href} onClick={closeAll} className="flex min-h-12 items-center text-base font-bold text-black">{l.label}</Link>)}
            </div>
            <div className="mt-auto flex items-center gap-3 pt-6">
              <a href={`https://www.asterdive.com/${locale}`} className="flex h-[52px] flex-1 items-center justify-center rounded-full bg-primary px-4 text-base font-bold text-white">{t.book}</a>
              <LangSwitch locale={locale} pathname={pathname} label={t.language} className="flex" />
            </div>
          </div>
        )}
      </header>

      <dialog ref={dialog} aria-label={t.search} onClose={() => setSearching(false)} onClick={(e) => { if (e.target === e.currentTarget) closeSearch() }}
        className="search-dialog m-0 mx-auto mt-[8vh] w-[min(640px,calc(100vw-24px))] max-w-none rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
        {searching && (
          <div className="min-h-[58px]">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-lg font-extrabold text-black">{search.label}</p>
              <button type="button" onClick={closeSearch} aria-label={search.close} className="flex h-11 w-11 items-center justify-center rounded-full text-black transition-colors hover:text-primary"><Cross /></button>
            </div>
            <ToolSearch tools={tools} labels={search} autoFocus inline onPick={closeSearch} />
          </div>
        )}
      </dialog>
    </>
  )
}

function LangSwitch({ locale, pathname, label, className }: { locale: string; pathname: string; label: string; className: string }) {
  return (
    <div role="group" aria-label={label} className={`shrink-0 items-center text-sm font-bold ${className}`}>
      {LOCALES.map((l) => (
        <Link key={l} href={pathname.replace(`/${locale}`, `/${l}`)} hrefLang={l} lang={l} aria-current={l === locale ? 'true' : undefined}
          className={`flex h-11 min-w-9 items-center justify-center px-1.5 uppercase transition-colors hover:text-primary ${l === locale ? 'text-primary underline decoration-2 underline-offset-[6px]' : 'text-gray-600'}`}>{l}</Link>
      ))}
    </div>
  )
}
