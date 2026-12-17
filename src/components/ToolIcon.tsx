import type { ReactNode } from 'react'
import type { ToolId } from '@/lib/tools'

/* Pictogrammes au trait, grille 24, même graisse partout. Un bloc, une jauge, une courbe : des objets du plongeur. */
const tank = <path d="M8 21V10a4 4 0 0 1 8 0v11zM12 6V3M9.5 3h5" />

const ICONS: Record<ToolId, ReactNode> = {
  planif: <><path d="M3 5h3l3 12h5l2-6h2l1-6h2" /><path d="M3 21h18" /></>,
  consommation: <>{tank}<path d="M8 14h8M8 17.5h8" /></>,
  lestage: <><path d="M6 9h12l2 11H4z" /><path d="M9 9a3 3 0 1 1 6 0" /><path d="M9.5 15h5" /></>,
  courants: <><path d="M3 8c3-3 6-3 9 0s6 3 9 0" /><path d="M3 13c3-3 6-3 9 0s6 3 9 0" /><path d="M3 18c3-3 6-3 9 0s6 3 9 0" /></>,
  'bilan-thermique': <><path d="M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0z" /><path d="M12 9v8M17 6h3M17 10h2" /></>,
  'plongee-altitude': <><path d="m3 14 5.5-9 3.5 5.5L14 8l7 6z" /><path d="M5 18c2-1.5 4-1.5 6 0s4 1.5 6 0M8 21.5h8" /></>,
  convertisseur: <><path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5" /></>,
  'saturation-azote': <><path d="M3 20C6 9 10 6 13 6s4 9 8 11" /><path d="M3 4v16h18" /></>,
  nitrox: <>{tank}<path d="M10 19v-5l4 5v-5" /></>,
  'best-mix': <><circle cx="12" cy="12" r="8.5" /><path d="M12 12V3.5M12 12l6.5 5.5" /></>,
  mod: <><path d="M4 4h16M12 7v10M8.5 13.5 12 17l3.5-3.5" /><path d="M4 20.5h16" strokeDasharray="3 2.5" /></>,
  ppo2: <><path d="M4 17a8.5 8.5 0 1 1 16 0" /><path d="m12 15 4-5" /><circle cx="12" cy="15" r="1.2" /></>,
  ead: <><path d="M6 4v13M3.5 14.5 6 17l2.5-2.5M18 4v7M15.5 8.5 18 11l2.5-2.5" /><path d="M11 12h3M11 15.5h3M4 21h16" /></>,
  'etiquette-nitrox': <><path d="M4 4h8l8.5 8.5-8 8L4 12z" /><circle cx="8.3" cy="8.3" r="1.3" /></>,
  cns: <><path d="M3 12h4l2.5-6 4 12 2.5-6h5" /></>,
  'cns-intervalle': <><circle cx="12" cy="13" r="8" /><path d="M12 8.5V13l3 2M9.5 2.5h5" /></>,
  'cns-reduction': <><path d="M4 4v16h16" /><path d="M7 7c1 7 5 9.5 12 10" /></>,
  otu: <><path d="M12 4v8M12 12l-3 2.5M12 12l3 2.5" /><path d="M9 8c-3 0-5.500 5-5.500 9 0 2.500 1 3 2.500 3 2 0 3-1 3-3.500zM15 8c3 0 5.500 5 5.500 9 0 2.500-1 3-2.500 3-2 0-3-1-3-3.500z" /></>,
  'gas-blender': <><path d="M4 21V11a2.500 2.500 0 0 1 5 0v10zM15 21V11a2.500 2.500 0 0 1 5 0v10z" /><path d="M6.500 8.500V4h11v4.500M12 4v5" /></>,
  'trimix-composition': <><circle cx="12" cy="8" r="4.500" /><circle cx="8" cy="15" r="4.500" /><circle cx="16" cy="15" r="4.500" /></>,
  end: <><path d="M12 4a4 4 0 1 1 0 8 2.500 2.500 0 1 1 0-5" /><path d="M4 16.500c2.500-1.500 5-1.500 8 0s5.500 1.500 8 0M4 20.500c2.500-1.500 5-1.500 8 0s5.500 1.500 8 0" /></>,
  'trimix-pp': <>{tank}<path d="M8 12.500h8M8 16.500h8" /><path d="M19.500 8v10M18 9.500 19.500 8 21 9.500" /></>,
  'trimix-stick': <><rect x="8.500" y="3" width="7" height="18" rx="3.500" /><path d="M3 8h5.500M3 8l2-2M3 8l2 2M15.500 16H21M21 16l-2-2M21 16l-2 2" /></>,
  'trimix-stick-double': <><rect x="4" y="3" width="6" height="18" rx="3" /><rect x="14" y="3" width="6" height="18" rx="3" /><path d="M10 9h4M10 15h4" /></>,
  'trimix-masse': <><path d="M4 20h16l-1.500-9h-13z" /><path d="M6 7h12M12 7v4" /><path d="m12 17 2-2.500" /></>,
  compresseur: <><rect x="3" y="9" width="12" height="9" rx="2" /><circle cx="9" cy="13.500" r="2.200" /><path d="M15 12h3a2 2 0 0 0 2-2V5M6 18v2.500M12 18v2.500M6 9V6h5v3" /></>,
  'scr-fio2': <><path d="M5 12a7 7 0 0 1 12-5l2 2M19 12a7 7 0 0 1-12 5l-2-2" /><path d="M19 5v4h-4M5 19v-4h4" /><circle cx="12" cy="12" r="1.800" /></>,
  'scr-metabolique': <><path d="M12 20S4 15.500 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15.500 12 20 12 20z" /><path d="M7 12h3l1.500-2.500L13.500 14l1-2H17" /></>,
  'buse-sonique': <><path d="M3 5c5 0 5 5 9 5s4-5 9-5M3 19c5 0 5-5 9-5s4 5 9 5" /><path d="M4 12h15M16.500 9.800 19 12l-2.500 2.200" /></>,
  bailout: <><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="3.500" /><path d="m6 6 3.500 3.500M18 6l-3.500 3.500M6 18l3.500-3.500M18 18l-3.500-3.500" /></>,
}

export default function ToolIcon({ id, className = 'h-6 w-6' }: { id: ToolId; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[id]}
    </svg>
  )
}
