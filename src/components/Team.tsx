import Image from 'next/image'
import type fr from '@/i18n/dictionaries/fr'

/** Les deux personnes derrière Orque Tools, à la même taille (accueil et page « L'équipe »). */
export default function Team({ t }: { t: (typeof fr)['site']['team'] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 text-center sm:gap-x-8">
      {t.members.map((m) => (
        <li key={m.id}>
          <Image src={`/photos/${m.id}-portrait.png`} alt={t.alt.replace('{name}', m.name)} width={500} height={500} sizes="(max-width: 640px) 40vw, 230px" className="mx-auto w-full max-w-[230px] rounded-full bg-white" />
          <p className="mt-4 text-xl font-extrabold leading-snug text-black sm:text-2xl">{m.name}</p>
          <p className="mx-auto mt-0.5 max-w-[22ch] text-sm font-bold leading-snug text-primary-600 sm:text-base">{m.role}</p>
        </li>
      ))}
    </ul>
  )
}
