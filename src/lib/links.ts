/** Les autres projets Orque et les réseaux (accueil, pied de page, page « Qui suis-je »). */
export const CONTACT = 'https://blog.orque.co/contact/'
export const INSTAGRAM = 'https://www.instagram.com/orquefrance/'

export const ORQUE = 'https://orque.co'

export const asterUrl = (locale: string, path = '') => `https://www.asterdive.com/${locale}${path && `/${path}`}`

/** Destinations mises en avant : mêmes adresses de recherche que l'accueil d'Aster. */
const place = (location: string, shown: { fr: string; en: string }, where: string) => (l: string) =>
  asterUrl(l, `experiences?location=${encodeURIComponent(location)}&displayLocation=${encodeURIComponent(l === 'fr' ? shown.fr : shown.en)}&${where}&place_type=country`)
export const ASTER_PLACES = [
  { id: 'martinique', href: place('Martinique, Caribbean', { fr: 'Martinique, Antilles', en: 'Martinique, Caribbean' }, 'lat=14.6506&lng=-61.0189&radius=76&bbox=-61.4955%2C14.1617%2C-60.5423%2C15.1395') },
  { id: 'guadeloupe', href: place('Guadeloupe, Caribbean', { fr: 'Guadeloupe, Antilles', en: 'Guadeloupe, Caribbean' }, 'lat=16.1792&lng=-61.405&radius=100&bbox=-62.078%2C15.5844%2C-60.732%2C16.774') },
  { id: 'reunion', href: place('Réunion', { fr: 'La Réunion', en: 'Réunion' }, 'lat=-21.1316&lng=55.52705&radius=87&bbox=54.9433%2C-21.6504%2C56.1108%2C-20.6128') },
  { id: 'mayotte', href: place('Mayotte', { fr: 'Mayotte', en: 'Mayotte' }, 'lat=-12.82615&lng=45.12535&radius=75&bbox=44.6837%2C-13.3333%2C45.567%2C-12.319') },
] as const

export const PROJECT_LINKS: Record<string, (locale: string) => string> = {
  aster: (l) => asterUrl(l),
  blog: () => 'https://blog.orque.co',
  narcose: () => 'https://blog.orque.co/narcose/',
  youtube: () => 'https://www.youtube.com/@orquefrance',
  shop: () => 'https://shop.orque.co/',
  instagram: () => INSTAGRAM,
}

export const SOCIALS = [
  { name: 'Instagram', href: INSTAGRAM, path: 'M12 2c2.717 0 3.056.01 4.122.06 1.065.05 1.79.217 2.428.465.66.254 1.216.598 1.772 1.153.509.5.902 1.105 1.153 1.772.247.637.415 1.363.465 2.428.047 1.066.06 1.405.06 4.122 0 2.717-.01 3.056-.06 4.122-.05 1.065-.218 1.79-.465 2.428a4.883 4.883 0 01-1.153 1.772c-.5.508-1.105.902-1.772 1.153-.637.247-1.363.415-2.428.465-1.066.047-1.405.06-4.122.06-2.717 0-3.056-.01-4.122-.06-1.065-.05-1.79-.218-2.428-.465a4.89 4.89 0 01-1.772-1.153 4.904 4.904 0 01-1.153-1.772c-.247-.637-.415-1.363-.465-2.428C2.013 15.056 2 14.717 2 12c0-2.717.01-3.056.06-4.122.05-1.066.217-1.79.465-2.428.247-.67.645-1.276 1.153-1.772a4.904 4.904 0 011.772-1.153c.637-.247 1.362-.415 2.428-.465C8.944 2.013 9.283 2 12 2zm0 5a5 5 0 100 10 5 5 0 000-10zm6.5-.25a1.25 1.25 0 10-2.5 0 1.25 1.25 0 002.5 0zM12 9a3 3 0 110 6 3 3 0 010-6z' },
  { name: 'YouTube', href: 'https://www.youtube.com/@orquefrance', path: 'M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z' },
  { name: 'TikTok', href: 'https://www.tiktok.com/@max.hiblot', path: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
  { name: 'Facebook', href: 'https://www.facebook.com/OrqueFrance', path: 'M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z' },
  { name: 'Narcose, le podcast', href: 'https://creators.spotify.com/pod/profile/narcose/', path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.62.62 0 0 1-.86.2c-2.35-1.43-5.3-1.76-8.79-.96a.62.62 0 1 1-.28-1.22c3.82-.87 7.09-.5 9.73 1.12.3.18.39.57.2.86zm1.22-2.73a.78.78 0 0 1-1.07.26c-2.69-1.65-6.79-2.13-9.97-1.17a.78.78 0 1 1-.45-1.49c3.63-1.1 8.15-.57 11.24 1.33.36.22.48.7.25 1.07zm.1-2.84C14.69 8.91 9.37 8.73 6.29 9.67a.94.94 0 1 1-.54-1.8c3.54-1.07 9.42-.87 13.14 1.34a.94.94 0 0 1-.97 1.62z' },
]
