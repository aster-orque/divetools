'use client'

import { useId, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import ToolIcon from '@/components/ToolIcon'
import { normalize, type ToolId, type ToolItem } from '@/lib/tools'

const MAX = 6

/** Note d'un outil pour une recherche : tous les mots doivent être trouvés, le nom court et le titre passent devant. */
function rank(tools: ToolItem[], query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return tools
    .filter((t) => words.every((w) => t.search.includes(w)))
    .map((t) => {
      const name = normalize(`${t.short} ${t.title}`)
      const score = words.reduce((s, w) => s + (normalize(t.short) === w ? 4 : 0) + (name.split(/\W+/).some((n) => n.startsWith(w)) ? 2 : name.includes(w) ? 1 : 0), 0)
      return { t, score }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX)
    .map((x) => x.t)
}

/** Recherche d'outil (champ + liste), au clavier comme au doigt. */
export default function ToolSearch({ tools, labels, autoFocus = false, inline = false, suggest, onPick }: {
  tools: ToolItem[]
  labels: { label: string; placeholder: string; empty: string; results: string; clear: string; popular?: string }
  autoFocus?: boolean
  /** Liste dans le flux (fenêtre de recherche, menu mobile) au lieu de flotter sous le champ. */
  inline?: boolean
  /** Grand champ de l'accueil : bouton rond, et ces outils proposés dès qu'on clique dedans. */
  suggest?: ToolId[]
  onPick?: () => void
}) {
  const id = useId()
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(suggest ? -1 : 0)
  const typed = query.trim() !== ''
  const found = useMemo(() => (typed || !suggest ? rank(tools, query) : suggest.map((x) => tools.find((y) => y.id === x)!)), [tools, query, typed, suggest])
  const show = (open || inline) && (typed || !!suggest)

  const go = (t: ToolItem) => {
    setOpen(false)
    onPick?.()
    router.push(t.href)
  }

  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}>
      <div className={`flex items-center gap-3 rounded-full bg-white pl-5 ${suggest ? 'h-16 pr-2 focus-within:ring-4 focus-within:ring-white/40 sm:h-[68px] sm:pl-7' : 'h-14 border border-gray-300 pr-2 transition-colors focus-within:border-primary'}`}>
        {!suggest && <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-gray-500" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>}
        <input
          ref={input}
          type="text"
          inputMode="search"
          enterKeyHint="go"
          autoComplete="off"
          autoFocus={autoFocus}
          role="combobox"
          aria-label={labels.label}
          aria-expanded={show && found.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={show && found[active] ? `${id}-${found[active].id}` : undefined}
          placeholder={labels.placeholder}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setActive(e.target.value.trim() || !suggest ? 0 : -1); setOpen(true) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && found.length) { e.preventDefault(); setActive((a) => (a + 1) % found.length) }
            else if (e.key === 'ArrowUp' && found.length) { e.preventDefault(); setActive((a) => (a <= 0 ? found.length : a) - 1) }
            else if (e.key === 'Enter' && found[active]) { e.preventDefault(); go(found[active]) }
            else if (e.key === 'Escape' && query) { e.preventDefault(); e.stopPropagation(); setQuery('') }
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-base font-medium text-black outline-none placeholder:text-gray-500"
        />
        {query && (
          <button type="button" aria-label={labels.clear} onClick={() => { setQuery(''); input.current?.focus() }} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:text-primary">
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        )}
        {suggest && (
          <button type="button" aria-label={labels.label} onClick={() => { if (typed && found[active]) go(found[active]); else { input.current?.focus(); setOpen(true) } }} className="press flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-primary-600 sm:h-[52px] sm:w-[52px]">
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
          </button>
        )}
      </div>

      {show && (
        <div className={inline ? 'mt-3' : 'absolute inset-x-0 top-full z-30 mt-2 rounded-2xl border border-gray-200 bg-white p-2 text-left'}>
          {!typed && labels.popular && <p className="px-3 pb-1 pt-2 text-sm font-bold text-primary-600">{labels.popular}</p>}
          <ul id={`${id}-list`} role="listbox" aria-label={labels.results}>
            {found.map((t, i) => (
              <li key={t.id} id={`${id}-${t.id}`} role="option" aria-selected={i === active}>
                <Link
                  href={t.href}
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => setActive(i)}
                  onClick={() => { setOpen(false); onPick?.() }}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${i === active ? 'bg-primary-50' : ''}`}
                >
                  <ToolIcon id={t.id} className="h-6 w-6 shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold leading-snug text-black">{t.title}</span>
                    <span className="line-clamp-1 text-[13px] font-medium text-gray-600">{t.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p role="status" className={found.length ? 'sr-only' : 'px-3 py-3 text-sm font-medium text-gray-600'}>
            {found.length ? `${labels.results} : ${found.length}` : labels.empty}
          </p>
        </div>
      )}
    </div>
  )
}
