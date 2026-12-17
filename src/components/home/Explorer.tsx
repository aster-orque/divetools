'use client'

import { useEffect, useId } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import ToolIcon from '@/components/ToolIcon'
import type { FamilyId, ToolId } from '@/lib/tools'
import { useTabs } from './useTabs'

export type FamilyView = { id: FamilyId; href: string; name: string; text: string; tools: { id: ToolId; href: string; short: string; question: string; does: string }[] }

/** Tous les outils, une famille à la fois : la photo change avec l'onglet, chaque outil est une question. */
export default function Explorer({ families, label, see }: { families: FamilyView[]; label: string; see: string }) {
  const id = useId()
  const { current, setCurrent, tab } = useTabs(families.map((f) => f.id))

  /* Les liens /#nitrox du menu, du pied de page et des outils ouvrent la bonne famille. */
  useEffect(() => {
    const open = (hash: string) => { const f = families.find((x) => `#${x.id}` === hash); if (f) setCurrent(f.id) }
    const onHash = () => open(window.location.hash)
    const onClick = (e: MouseEvent) => { const a = (e.target as Element).closest?.('a'); if (a?.hash) open(a.hash) }
    onHash()
    window.addEventListener('hashchange', onHash)
    document.addEventListener('click', onClick)
    return () => { window.removeEventListener('hashchange', onHash); document.removeEventListener('click', onClick) }
  }, [families, setCurrent])

  return (
    <div>
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
        {families.map((f, i) => (
          <button key={f.id} {...tab(f.id, i)} id={`${id}-tab-${f.id}`}
            className={`press h-11 rounded-full border px-4 text-sm font-bold sm:h-12 sm:px-6 sm:text-[15px] ${current === f.id ? 'border-primary bg-primary text-white' : 'border-gray-300 bg-white text-black hover:border-primary hover:text-primary'}`}>
            {f.name}
          </button>
        ))}
      </div>

      {families.map((f) => (
        <div key={f.id} role="tabpanel" aria-labelledby={`${id}-tab-${f.id}`} hidden={current !== f.id} className="mt-6 sm:mt-8">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-5">
            <div className="panel-photo relative flex min-h-[230px] items-end overflow-hidden rounded-[28px] bg-primary-700 sm:min-h-[300px] lg:min-h-[468px]">
              <Image src={`/photos/${f.id}.jpg`} alt="" fill sizes="(max-width: 1024px) 94vw, 500px" className="object-cover" />
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#06243a]/85 to-transparent" />
              <div className="relative p-6 text-white sm:p-8">
                <h3 className="text-[26px] font-extrabold leading-tight tracking-tight sm:text-[34px]">{f.name}</h3>
                <p className="mt-2 max-w-[38ch] text-[15px] font-medium leading-relaxed sm:text-base">{f.text}</p>
                <Link href={f.href} className="press mt-5 inline-flex min-h-12 items-center rounded-full bg-white px-6 text-[15px] font-bold text-primary-600 hover:bg-primary-50">{see}<span className="sr-only"> {f.name}</span></Link>
              </div>
            </div>
            <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
              {f.tools.map((x, i) => (
                <li key={x.id} className="panel-card" style={{ '--i': i } as React.CSSProperties}>
                  <Link href={x.href} className="press group flex h-full items-start gap-4 rounded-2xl border border-gray-200 p-4 hover:border-primary sm:p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white"><ToolIcon id={x.id} /></span>
                    <span className="min-w-0">
                      <span className="block text-base font-extrabold leading-snug text-black sm:text-[17px]">{x.question}</span>
                      <span className="mt-0.5 block text-sm font-bold text-primary-600">{x.short}</span>
                      <span className="mt-1.5 block text-sm font-medium leading-snug text-gray-600 sm:text-[15px]">{x.does}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  )
}
