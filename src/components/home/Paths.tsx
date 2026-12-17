'use client'

import { useId } from 'react'
import Link from 'next/link'
import ToolIcon from '@/components/ToolIcon'
import type { ToolId } from '@/lib/tools'
import { useTabs } from './useTabs'

export type PathView = { id: string; name: string; steps: { tool: ToolId; href: string; short: string; title: string; text: string }[] }

/** « Dis-moi comment tu plonges » : on choisit sa plongée à gauche, les quatre étapes suivent à droite. */
export default function Paths({ paths, label, sub, title, text }: { paths: PathView[]; label: string; sub: string; title: string; text: string }) {
  const id = useId()
  const { current, tab } = useTabs(paths.map((p) => p.id))

  return (
    <div className="grid gap-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <div>
        <p className="text-lg font-bold text-primary-600">{sub}</p>
        <h2 id="t-parcours" className="h2 mt-1">{title}</h2>
        <p className="mt-3 text-base font-medium leading-relaxed text-gray-600 sm:text-[17px]">{text}</p>
        <div role="tablist" aria-label={label} className="mt-6 flex flex-wrap gap-2 lg:mt-8 lg:flex-col lg:gap-0">
          {paths.map((p, i) => {
            const on = current === p.id
            return (
              <button key={p.id} {...tab(p.id, i)} id={`${id}-tab-${p.id}`}
                className={`press h-11 rounded-full border px-4 text-sm font-bold lg:flex lg:h-14 lg:items-center lg:justify-between lg:rounded-2xl lg:border-0 lg:px-5 lg:text-left lg:text-xl lg:font-extrabold ${on ? 'border-primary bg-primary text-white' : 'border-gray-300 bg-white text-black hover:border-primary hover:text-primary'}`}>
                {p.name}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        {paths.map((p) => (
          <div key={p.id} role="tabpanel" aria-labelledby={`${id}-tab-${p.id}`} hidden={current !== p.id}>
            <ol>
              {p.steps.map((s, i) => (
                <li key={s.tool} className="path-step relative pb-3 pl-[60px] last:pb-0 sm:pl-[76px]" style={{ '--i': i } as React.CSSProperties}>
                  <span className="absolute left-0 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-base font-extrabold text-white">{i + 1}</span>
                  <Link href={s.href} className="press group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary sm:p-6">
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-extrabold leading-snug text-black sm:text-xl">{s.title}</span>
                      <span className="mt-1 block text-[15px] font-medium leading-relaxed text-gray-600">{s.text}</span>
                      <span className="mt-1.5 block text-sm font-bold text-primary-600">{s.short}</span>
                    </span>
                    <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white sm:flex"><ToolIcon id={s.tool} /></span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </div>
  )
}
