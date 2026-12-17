import Link from 'next/link'
import ToolIcon from '@/components/ToolIcon'
import type { ToolId } from '@/lib/tools'

export type ToolCardView = { id: ToolId; href: string; short: string; question: string; does: string; give: string; get: string }

/** Fiche complète d'un outil : sa question, ce qu'il permet, ce qu'on lui donne et ce qu'il rend. Toute la carte est cliquable. */
export default function ToolCard({ tool: x, labels: t }: { tool: ToolCardView; labels: { give: string; get: string; open: string } }) {
  return (
    <article className="press group relative flex h-full flex-col rounded-[24px] border border-gray-200 bg-white p-5 hover:border-primary sm:p-7">
      <div className="flex items-center gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white"><ToolIcon id={x.id} /></span>
        <p className="text-base font-bold leading-snug text-primary-600">{x.short}</p>
      </div>
      <h3 className="mt-4 text-xl font-extrabold leading-snug tracking-tight text-black sm:text-[22px]"><Link href={x.href} className="after:absolute after:inset-0 after:rounded-[24px]">{x.question}</Link></h3>
      <p className="mt-2 text-base font-medium leading-relaxed text-gray-600">{x.does}</p>
      <dl className="mb-6 mt-5 space-y-3 border-t border-gray-200 pt-5 text-[15px] leading-snug">
        {[[t.give, x.give], [t.get, x.get]].map(([k, v], i) => (
          <div key={k}>
            <dt className={`font-bold ${i ? 'text-primary-600' : 'text-gray-600'}`}>{k}</dt>
            <dd className={`mt-0.5 ${i ? 'font-bold text-black' : 'font-medium text-black'}`}>{v}</dd>
          </div>
        ))}
      </dl>
      <span aria-hidden className="mt-auto inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-primary px-6 text-[15px] font-bold text-primary-600 transition-colors group-hover:bg-primary group-hover:text-white sm:self-start">{t.open}</span>
    </article>
  )
}
