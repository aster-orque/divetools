import Image from 'next/image'
import { Branded } from '@/components/Brand'
import type fr from '@/i18n/dictionaries/fr'

/** L'équipe : quatre portraits à la même taille, Maxime en premier (accueil et page « L'équipe »). */
export default function Team({ t, compact = false }: { t: (typeof fr)['site']['team']; compact?: boolean }) {
  if (compact) return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 text-center">
      {t.members.map((m) => (
        <li key={m.id}>
          <Image src={`/photos/${m.id}-portrait.png`} alt={t.alt.replace('{name}', m.name)} width={500} height={500} sizes="(max-width: 640px) 38vw, 170px" className="mx-auto w-full max-w-[170px] rounded-full bg-white" />
          <h3 className="mt-3 text-lg font-extrabold leading-snug text-black sm:text-xl">{m.name}</h3>
          <p className="mx-auto max-w-[20ch] text-sm font-bold leading-snug text-primary-600 sm:text-[15px]"><Branded text={m.role} /></p>
        </li>
      ))}
    </ul>
  )
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-8 lg:grid-cols-4">
      {t.members.map((m) => (
        <li key={m.id}>
          <Image src={`/photos/${m.id}-portrait.png`} alt={t.alt.replace('{name}', m.name)} width={500} height={500} sizes="(max-width: 640px) 44vw, 210px" className="w-full max-w-[210px]" />
          <h3 className="mt-4 text-xl font-extrabold leading-snug text-black">{m.name}</h3>
          <p className="text-[15px] font-bold leading-snug text-primary-600"><Branded text={m.role} /></p>
          <p className="mt-2 text-[15px] font-medium leading-relaxed text-gray-600">{m.text}</p>
        </li>
      ))}
    </ul>
  )
}
