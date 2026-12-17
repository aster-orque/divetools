/** Expériences Aster du bandeau de l'accueil, lues côté serveur et gardées 12 h. Si Aster ne répond pas, la liste est vide et le bandeau disparaît. */
import { asterUrl } from '@/lib/links'

const API = 'https://www.asterdive.com/operations/search-experiences'
const IMAGES = 'https://imagedelivery.net/WaB-aX0zqDQOeXGLCHAdWg'
const MAX = 14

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

async function search(filters: Record<string, unknown>): Promise<Raw[]> {
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ json: filters }),
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(12000),
    })
    if (!res.ok) return []
    const list = (await res.json())?.json?.experiences
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

/** Une sélection variée : on alterne les centres, et les explorations passent en premier. */
export async function getAsterExperiences(locale: string): Promise<AsterExperience[]> {
  const pages = (family: string, subFamily: string, n: number) => Array.from({ length: n }, (_, i) => ({ family: [family], subFamily: [subFamily], page: i + 1 }))
  const raw = (await Promise.all([...pages('DIVING', 'RECREATIONAL', 6), ...pages('DIVING', 'BAPTISM', 3), ...pages('TRAINING', 'LEVEL', 3)].map(search))).flat()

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
  const rank: (string | null)[] = ['RECREATIONAL', 'BAPTISM', 'LEVEL']
  for (let turn = 0; turn < 6 && out.length < MAX; turn++) {
    for (const [, list] of byCenter) {
      const pick = list.filter((x) => !out.includes(x) && !images.has(x.images[0].cloudflareId))
      const x = pick.find((y) => y.subFamily === rank[turn % 3]) ?? pick[0]
      if (!x || out.length >= MAX) continue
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
