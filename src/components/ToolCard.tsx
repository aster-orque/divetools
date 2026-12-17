import Link from 'next/link'
import ToolVisual from '@/components/ToolVisual'
import type { ToolId } from '@/lib/tools'

export type ToolCardView = { id: ToolId; href: string; short: string; question: string; does: string; ex: { from: string; value: string; unit: string; label: string } }

/** Carte d'un outil : un dessin avec un exemple de résultat, la question à laquelle il répond et ce qu'il permet. `small` : version accueil, en ligne au téléphone. */
export default function ToolCard({ tool: x, small }: { tool: ToolCardView; small?: boolean }) {
  return (
    <Link href={x.href} className={`press group flex h-full overflow-hidden rounded-[24px] border border-gray-200 bg-white hover:border-primary ${small ? 'items-stretch sm:flex-col' : 'flex-col'}`}>
      <ToolVisual id={x.id} ex={x.ex} small={small} />
      <span className={`flex min-w-0 flex-1 flex-col ${small ? 'justify-center px-4 py-3 sm:justify-start sm:p-5' : 'p-5'}`}>
        <span className="block text-sm font-bold text-primary-600">{x.short}</span>
        <span role="heading" aria-level={3} className={`mt-1 block font-extrabold leading-snug tracking-tight text-black transition-colors group-hover:text-primary ${small ? 'text-[17px] sm:text-[19px]' : 'text-[19px]'}`}>{x.question}</span>
        <span className={`mt-1.5 text-[15px] font-medium leading-snug text-gray-600 ${small ? 'hidden sm:block' : 'block'}`}>{x.does}</span>
      </span>
    </Link>
  )
}
