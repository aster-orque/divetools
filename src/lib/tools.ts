/**
 * Registre unique des outils en ligne : familles, ordre, suites logiques et parcours.
 * L'accueil, le menu, la recherche, les pages outil, le sitemap et le middleware le lisent :
 * ajouter un outil ici (+ ses textes dans `home.tools` et `nav.links`) le branche partout.
 * Le slug de l'URL est toujours l'`id`.
 */

export const FAMILIES = [
  { id: 'preparer', tools: ['planif', 'consommation', 'lestage', 'courants', 'bilan-thermique', 'plongee-altitude', 'convertisseur', 'saturation-azote'] },
  { id: 'nitrox', tools: ['nitrox', 'best-mix', 'mod', 'ppo2', 'ead', 'etiquette-nitrox'] },
  { id: 'oxygene', tools: ['cns', 'cns-intervalle', 'cns-reduction', 'otu'] },
  { id: 'trimix', tools: ['gas-blender', 'trimix-composition', 'end', 'trimix-pp', 'trimix-stick', 'trimix-stick-double', 'trimix-masse', 'compresseur'] },
  { id: 'recycleur', tools: ['scr-fio2', 'scr-metabolique', 'buse-sonique', 'bailout'] },
] as const

export type FamilyId = (typeof FAMILIES)[number]['id']
export type ToolId = (typeof FAMILIES)[number]['tools'][number]

/** Page de chaque famille : /fr/outils/<adresse>. */
export const FAMILY_SLUGS: Record<FamilyId, string> = { preparer: 'preparer-sa-plongee', nitrox: 'nitrox', oxygene: 'oxygene', trimix: 'trimix-gonflage', recycleur: 'recycleur' }
export const familyHref = (locale: string, id: FamilyId) => `/${locale}/outils/${FAMILY_SLUGS[id]}`

export const TOOL_IDS: ToolId[] = FAMILIES.flatMap((f) => [...f.tools])

export function familyOf(id: ToolId): FamilyId {
  return FAMILIES.find((f) => (f.tools as readonly string[]).includes(id))!.id
}

/** Les trois outils utiles juste après celui-ci. */
export const NEXT: Record<ToolId, [ToolId, ToolId, ToolId]> = {
  planif: ['consommation', 'courants', 'lestage'],
  consommation: ['planif', 'lestage', 'convertisseur'],
  lestage: ['consommation', 'bilan-thermique', 'planif'],
  courants: ['planif', 'bilan-thermique', 'consommation'],
  'bilan-thermique': ['lestage', 'courants', 'planif'],
  'plongee-altitude': ['ead', 'mod', 'lestage'],
  convertisseur: ['consommation', 'ppo2', 'planif'],
  'saturation-azote': ['ead', 'plongee-altitude', 'planif'],
  nitrox: ['best-mix', 'etiquette-nitrox', 'cns'],
  'best-mix': ['gas-blender', 'mod', 'cns'],
  mod: ['etiquette-nitrox', 'ppo2', 'best-mix'],
  ppo2: ['mod', 'cns', 'best-mix'],
  ead: ['mod', 'nitrox', 'plongee-altitude'],
  'etiquette-nitrox': ['mod', 'cns', 'ead'],
  cns: ['cns-intervalle', 'otu', 'cns-reduction'],
  'cns-intervalle': ['cns-reduction', 'cns', 'otu'],
  'cns-reduction': ['cns-intervalle', 'cns', 'otu'],
  otu: ['cns', 'cns-reduction', 'ppo2'],
  'gas-blender': ['etiquette-nitrox', 'mod', 'compresseur'],
  'trimix-composition': ['end', 'trimix-pp', 'trimix-masse'],
  end: ['trimix-composition', 'trimix-pp', 'mod'],
  'trimix-pp': ['trimix-masse', 'trimix-stick', 'end'],
  'trimix-stick': ['trimix-stick-double', 'trimix-pp', 'end'],
  'trimix-stick-double': ['trimix-stick', 'trimix-masse', 'end'],
  'trimix-masse': ['trimix-pp', 'trimix-composition', 'end'],
  compresseur: ['gas-blender', 'trimix-stick-double', 'etiquette-nitrox'],
  'scr-fio2': ['scr-metabolique', 'buse-sonique', 'bailout'],
  'scr-metabolique': ['scr-fio2', 'buse-sonique', 'bailout'],
  'buse-sonique': ['scr-fio2', 'scr-metabolique', 'bailout'],
  bailout: ['scr-fio2', 'consommation', 'cns'],
}

/** Parcours de l'accueil : pour chaque plongée, les outils dans l'ordre où on s'en sert. Textes dans `site.paths`. */
export const PATHS = [
  { id: 'loisir', steps: ['courants', 'lestage', 'consommation', 'planif'] },
  { id: 'nitrox', steps: ['best-mix', 'gas-blender', 'etiquette-nitrox', 'cns'] },
  { id: 'successive', steps: ['cns', 'cns-intervalle', 'cns-reduction', 'otu'] },
  { id: 'trimix', steps: ['trimix-composition', 'end', 'trimix-pp', 'cns'] },
  { id: 'recycleur', steps: ['buse-sonique', 'scr-fio2', 'scr-metabolique', 'bailout'] },
  { id: 'gonflage', steps: ['gas-blender', 'trimix-stick-double', 'etiquette-nitrox', 'compresseur'] },
] as const satisfies readonly { id: string; steps: readonly ToolId[] }[]

export type PathId = (typeof PATHS)[number]['id']

/** Parcours montré sur la page de chaque famille. */
export const FAMILY_PATH: Record<FamilyId, PathId> = { preparer: 'loisir', nitrox: 'nitrox', oxygene: 'successive', trimix: 'trimix', recycleur: 'recycleur' }

export const POPULAR: ToolId[] = ['nitrox', 'consommation', 'mod', 'lestage', 'gas-blender']

/** Outil prêt à afficher (menu, recherche). */
export type ToolItem = { id: ToolId; href: string; short: string; title: string; description: string; family: FamilyId; search: string }

/** Minuscules, sans accents ni indices : « PpO₂ » et « ppo2 » se trouvent pareil. */
export function normalize(s: string) {
  return s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

type Texts = {
  home: { tools: readonly { id: string; title: string; description: string; keywords: readonly string[]; tag: string }[] }
  nav: { links: readonly { id: string; label: string }[] }
  site: { families: Record<FamilyId, { name: string }>; aliases: Partial<Record<ToolId, string>> }
}

export function toolItems(dict: Texts, locale: string): ToolItem[] {
  return TOOL_IDS.map((id) => {
    const t = dict.home.tools.find((x) => x.id === id)!
    const short = dict.nav.links.find((x) => x.id === id)!.label
    const family = familyOf(id)
    return {
      id,
      href: `/${locale}/${id}`,
      short,
      title: t.title,
      description: t.description,
      family,
      search: normalize([short, t.title, t.tag, ...t.keywords, dict.site.aliases[id] ?? '', dict.site.families[family].name, t.description].join(' ')),
    }
  })
}
