import Image from 'next/image'
import Link from 'next/link'
import ToolIcon from '@/components/ToolIcon'
import type { FamilyId, ToolId } from '@/lib/tools'

/* Les compartiments : les grandes familles prennent toute la hauteur, oxygène et recycleur se partagent une colonne. */
const PLACE: Record<FamilyId, string> = {
  preparer: 'lg:col-start-1 lg:row-span-2 lg:row-start-1',
  nitrox: 'lg:col-start-2 lg:row-span-2 lg:row-start-1',
  oxygene: 'lg:col-start-3 lg:row-start-1',
  trimix: 'sm:max-lg:order-last sm:max-lg:col-span-2 lg:col-start-4 lg:row-span-2 lg:row-start-1',
  recycleur: 'lg:col-start-3 lg:row-start-2',
}

/** La boîte à outils de l'accueil : tous les outils visibles d'un coup, un compartiment par famille. */
export default function Toolbox({ families }: { families: { id: FamilyId; href: string; name: string; tools: { id: ToolId; href: string; short: string }[] }[] }) {
  return (
    <div className="tool-visual grid gap-2 rounded-[28px] p-2 sm:grid-cols-2 sm:gap-3 sm:p-3 lg:grid-cols-4 lg:grid-rows-[auto_1fr]">
      {families.map((f) => (
        <section key={f.id} aria-labelledby={`boite-${f.id}`} className={`flex flex-col overflow-hidden rounded-[20px] bg-white p-2 sm:p-3 ${PLACE[f.id]}`}>
          <h2 id={`boite-${f.id}`} className="text-[17px] font-extrabold leading-snug tracking-tight sm:text-lg">
            <Link href={f.href} className="flex min-h-11 items-center px-2 text-black transition-colors hover:text-primary">{f.name}</Link>
          </h2>
          <ul className={`grid grid-cols-2 max-[349px]:grid-cols-1 sm:grid-cols-1 ${f.id === 'trimix' ? 'sm:max-lg:grid-cols-2' : ''} ${f.tools.length === 8 ? 'lg:flex-1 lg:auto-rows-fr' : ''}`}>
            {f.tools.map((x) => (
              <li key={x.id}>
                <Link href={x.href} className="press group flex min-h-12 items-center gap-2 rounded-xl px-2 py-1 text-sm max-[379px]:gap-1.5 max-[379px]:px-1 max-[379px]:text-[13px] font-semibold leading-tight text-black hover:bg-primary-50 hover:text-primary-600 sm:min-h-[46px] sm:gap-3 sm:text-[15px]">
                  <ToolIcon id={x.id} className="h-[22px] w-[22px] shrink-0 text-primary sm:h-6 sm:w-6" />
                  <span className="min-w-0">{x.short}</span>
                </Link>
              </li>
            ))}
          </ul>
          {f.id === 'nitrox' && (
            <div className="relative mt-3 hidden flex-1 overflow-hidden rounded-xl lg:block">
              <Image src="/photos/nitrox.jpg" alt="" fill sizes="280px" className="object-cover" />
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
