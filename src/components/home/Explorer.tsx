'use client'

import { useEffect, useId } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import ToolCard, { type ToolCardView } from '@/components/ToolCard'
import type { FamilyId } from '@/lib/tools'
import { useTabs } from './useTabs'

export type FamilyView = { id: FamilyId; href: string; name: string; text: string; tools: ToolCardView[] }

/** Tous les outils, une famille à la fois : la photo change avec l'onglet, chaque outil a sa carte. */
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
          <div className="blue-panel grid sm:grid-cols-2">
            <div className="order-2 flex flex-col items-start justify-center p-6 sm:order-1 sm:p-8 lg:p-12">
              <h3 className="text-[26px] font-extrabold leading-tight tracking-tight text-black lg:text-[36px]">{f.name}</h3>
              <p className="mt-2 max-w-[40ch] text-base font-medium leading-relaxed text-gray-700 lg:text-[17px]">{f.text}</p>
              <Link href={f.href} className="press mt-5 inline-flex min-h-12 items-center rounded-full bg-primary px-6 text-[15px] font-bold text-white hover:bg-primary-600">{see}<span className="sr-only"> {f.name}</span></Link>
            </div>
            <div className="panel-photo relative order-1 min-h-[190px] overflow-hidden bg-primary-700 sm:order-2 sm:min-h-[280px] lg:min-h-[320px]">
              <Image src={`/photos/${f.id}.jpg`} alt="" fill sizes="(max-width: 640px) 94vw, 596px" className="object-cover" />
            </div>
          </div>
          <ul className={`mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:mt-5 lg:gap-5 ${f.tools.length === 6 ? 'lg:grid-cols-3' : 'xl:grid-cols-4'}`}>
            {f.tools.map((x, i) => <li key={x.id} className="panel-card" style={{ '--i': i } as React.CSSProperties}><ToolCard tool={x} small /></li>)}
          </ul>
        </div>
      ))}
    </div>
  )
}
