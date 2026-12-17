import type { Locale } from './config'

/** Typographie française : espace insécable avant « : ; ? ! » et « % », pour ne jamais laisser un signe seul en début de ligne. */
function nbsp<T>(value: T): T {
  if (typeof value === 'string') return value.replace(/ ([:;?!%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/% (?=O|He|d'|CNS)/g, '%\u00a0') as T
  if (Array.isArray(value)) return value.map(nbsp) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, nbsp(v)])) as T
  return value
}

const dictionaries = {
  fr: () => import('./dictionaries/fr').then((m) => nbsp(m.default)),
  en: () => import('./dictionaries/en').then((m) => m.default),
}

export async function getDictionary(locale: Locale) {
  return dictionaries[locale]()
}
