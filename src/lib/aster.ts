/** Expériences Aster (accueil et pages par famille), lues côté serveur et gardées 12 h. Si Aster ne répond pas, les listes sont vides et les cartes disparaissent. */
import { asterUrl } from '@/lib/links'
import type { FamilyId } from '@/lib/tools'

const API = 'https://www.asterdive.com/operations/search-experiences'
const IMAGES = 'https://imagedelivery.net/WaB-aX0zqDQOeXGLCHAdWg'

type Raw = {
  id: number; slug: string; title: string; country: string | null; family: string; subFamily: string | null
  priceEUR: number | null; divesCount: string | null
  provider: { name: string; commissionRate: number | null; isVerified: boolean } | null
  sessions: { startDate: string; remainingPlaces: number | null; status: string; closed: boolean }[]
  images: { cloudflareId: string }[]
}
export type AsterExperience = { id: number; title: string; country: string; center: string; dives: number; price: number; image: string; href: string; kind: 'explore' | 'baptism' | 'training' }

/** Prix payé par le plongeur : même formule que asterdive.com (src/utils/pricing.js du dépôt Aster). */
const publicPrice = (p: number, rate: number) => Math.ceil(p + (p * (rate + 0.0315 + 0.005) + 0.6) / (1 / 1.2 - 0.0315 - 0.004) - 1e-9)

type Result = { total: number; list: Raw[] }

async function search(family: string, subFamily: string | null, page = 1): Promise<Result> {
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ json: { family: [family], ...(subFamily && { subFamily: [subFamily] }), page } }),
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(12000),
    })
    if (!res.ok) return { total: 0, list: [] }
    const data = (await res.json())?.json
    return { total: Number(data?.total) || 0, list: Array.isArray(data?.experiences) ? data.experiences : [] }
  } catch {
    return { total: 0, list: [] }
  }
}

const pages = async (family: string, subFamily: string, n: number) => (await Promise.all(Array.from({ length: n }, (_, i) => search(family, subFamily, i + 1)))).flatMap((r) => r.list)

/** Une sélection variée d'offres réservables : on alterne les centres, sans répéter une photo. `rank` donne les types à alterner. */
function select(raw: Raw[], max: number, locale: string, rank: string[] = []): AsterExperience[] {
  const today = new Date().toISOString().slice(0, 10)
  const byCenter = new Map<string, Raw[]>()
  const seen = new Set<number>()
  for (const x of raw) {
    const bookable = x.sessions?.some((s) => s.status === 'ACTIVE' && !s.closed && s.startDate.slice(0, 10) > today && (s.remainingPlaces ?? 1) > 0)
    if (seen.has(x.id) || !bookable || !x.priceEUR || !x.country || !x.provider?.isVerified || !x.images?.[0]?.cloudflareId) continue
    seen.add(x.id)
    byCenter.set(x.provider.name, [...(byCenter.get(x.provider.name) ?? []), x])
  }

  const out: Raw[] = []
  const images = new Set<string>()
  for (let turn = 0; turn < 6 && out.length < max; turn++) {
    for (const [n, list] of [...byCenter.values()].entries()) {
      const pick = list.filter((x) => !out.includes(x) && !images.has(x.images[0].cloudflareId))
      const x = pick.find((y) => y.subFamily === rank[(turn + n) % rank.length]) ?? pick[0]
      if (!x || out.length >= max) continue
      out.push(x)
      images.add(x.images[0].cloudflareId)
    }
  }
  return out.map((x) => ({
    id: x.id,
    title: x.title,
    country: x.country!,
    center: x.provider!.name,
    dives: Number(x.divesCount) || 0,
    price: publicPrice(x.priceEUR!, x.provider!.commissionRate ?? 0.1),
    image: `${IMAGES}/${x.images[0].cloudflareId}/experiencecard`,
    href: asterUrl(locale, `${encodeURIComponent(x.provider!.name)}/${x.slug}`),
    kind: x.subFamily === 'BAPTISM' ? 'baptism' : x.family === 'TRAINING' ? 'training' : 'explore',
  }))
}

/** Bandeau de l'accueil. */
export async function getAsterExperiences(locale: string) {
  const raw = (await Promise.all([pages('DIVING', 'RECREATIONAL', 6), pages('DIVING', 'BAPTISM', 3), pages('TRAINING', 'LEVEL', 3)])).flat()
  return select(raw, 14, locale, ['RECREATIONAL', 'BAPTISM', 'LEVEL'])
}

/** Nombre d'offres en ligne, par envie (0 si Aster ne répond pas : le nombre n'est alors pas affiché). */
export async function getAsterCounts() {
  const [explore, baptism, training] = await Promise.all([search('DIVING', 'RECREATIONAL'), search('DIVING', 'BAPTISM'), search('TRAINING', null)])
  return { explore: explore.total, baptism: baptism.total, training: training.total }
}

/** Page d'une famille : des offres en rapport avec elle (formations nitrox, plongée profonde, sinon explorations). */
export async function getFamilyExperiences(locale: string, family: FamilyId) {
  const topic = { nitrox: /nitrox/i, oxygene: /nitrox/i, trimix: /deep|profonde/i, preparer: null, recycleur: null }[family]
  if (!topic) return select(await pages('DIVING', 'RECREATIONAL', 6), 4, locale)
  return select((await pages('TRAINING', 'SPECIALTY', 9)).filter((x) => topic.test(x.title) && !/pack/i.test(x.title)), 4, locale)
}

/** Recherches Aster vers lesquelles mènent les boutons. */
export const ASTER_SEARCH = { explore: 'experiences?subFamily=RECREATIONAL&family=DIVING', baptism: 'experiences?subFamily=BAPTISM&family=DIVING', training: 'experiences?family=TRAINING' } as const
