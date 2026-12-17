import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

/** Onglets au clavier (flèches, Début, Fin) : la sélection suit le focus. */
export function useTabs<T extends string>(ids: readonly T[]) {
  const [current, setCurrent] = useState<T>(ids[0])
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const tab = (id: T, i: number) => ({
    ref: (el: HTMLButtonElement | null) => { refs.current[i] = el },
    type: 'button' as const,
    role: 'tab',
    'aria-selected': current === id,
    tabIndex: current === id ? 0 : -1,
    onClick: () => setCurrent(id),
    onKeyDown: (e: KeyboardEvent) => {
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: ids.length - 1 }[e.key]
      if (to === undefined) return
      e.preventDefault()
      const n = (to + ids.length) % ids.length
      setCurrent(ids[n])
      refs.current[n]?.focus()
    },
  })
  return { current, setCurrent, tab }
}
