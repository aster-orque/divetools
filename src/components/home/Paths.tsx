'use client'

import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import Link from 'next/link'
import ToolIcon from '@/components/ToolIcon'
import type { ToolId } from '@/lib/tools'

export type PathView = { id: string; name: string; steps: { tool: ToolId; href: string; short: string; title: string; text: string }[] }

/** Parcours par type de plongée : onglets + quatre étapes numérotées (elles se suivent vraiment). */
export default function Paths({ paths, label }: { paths: PathView[]; label: string }) {
  const id = useId()
  const [current, setCurrent] = useState(paths[0].id)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const key = (e: KeyboardEvent, i: number) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: paths.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const n = (to + paths.length) % paths.length
    setCurrent(paths[n].id)
    tabs.current[n]?.focus()
  }

  return (
    <div>
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
        {paths.map((p, i) => (
          <button
            key={p.id}
            ref={(el) => { tabs.current[i] = el }}
            type="button"
            role="tab"
            id={`${id}-tab-${p.id}`}
            aria-controls={`${id}-panel-${p.id}`}
            aria-selected={current === p.id}
            tabIndex={current === p.id ? 0 : -1}
            onClick={() => setCurrent(p.id)}
            onKeyDown={(e) => key(e, i)}
            className={`h-11 rounded-full border px-4 text-sm font-bold transition-colors sm:px-5 sm:text-[15px] ${current === p.id ? 'border-primary bg-primary text-white' : 'border-gray-300 bg-white text-black hover:border-primary hover:text-primary'}`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {paths.map((p) => (
        <div key={p.id} role="tabpanel" id={`${id}-panel-${p.id}`} aria-labelledby={`${id}-tab-${p.id}`} hidden={current !== p.id} className="mt-8 sm:mt-10">
          <ol className="path-steps grid lg:grid-cols-4">
            {p.steps.map((s, i) => (
              <li key={s.tool} className="path-step relative" style={{ '--i': i } as React.CSSProperties}>
                <Link href={s.href} className="group flex h-full gap-4 pb-7 lg:block lg:pb-0 lg:pr-8">
                  <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-base font-extrabold text-white">{i + 1}</span>
                  <span className="block lg:mt-5">
                    <span className="block text-lg font-extrabold leading-snug text-black transition-colors group-hover:text-primary">{s.title}</span>
                    <span className="mt-1 block text-[15px] font-medium leading-relaxed text-gray-600">{s.text}</span>
                    <span className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary-600 underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-primary">
                      <ToolIcon id={s.tool} className="h-5 w-5" />
                      {s.short}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}
