import type { ReactNode } from 'react'
import type { ToolId } from '@/lib/tools'

/** Visuel de chaque outil : un dessin blanc sur l'eau, dans un cadre de 120 × 150. Les niveaux dessinés suivent l'exemple écrit sur la carte. */
const SOFT = 'rgba(255,255,255,.28)'
const SKY = '#8fd6ff'
const line = { fill: 'none', stroke: '#fff', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Bloc de plongée rempli par couches, du bas vers le haut : [part du bloc, couleur]. */
function Tank({ id, layers, x = 60 }: { id: string; layers: [number, string][]; x?: number }) {
  let y = 144
  return (
    <g>
      <clipPath id={`bloc-${id}`}><rect x={x - 25} y={36} width={50} height={108} rx={20} /></clipPath>
      <rect x={x - 25} y={36} width={50} height={108} rx={20} fill={SOFT} />
      <g clipPath={`url(#bloc-${id})`}>{layers.map(([part, fill], i) => { const h = part * 108; y -= h; return <rect key={i} x={x - 25} y={y} width={50} height={h + 0.5} fill={fill} /> })}</g>
      <path d={`M${x} 34V18M${x - 14} 16h28`} {...line} strokeWidth={8} />
    </g>
  )
}

/** Colonne d'eau graduée : un ou deux repères de profondeur, de 0 (surface) à 1 (fond). */
function Depth({ marks, children }: { marks: [number, string][]; children?: ReactNode }) {
  const at = (p: number) => 28 + p * 108
  return (
    <g>
      <path d="M14 20q11-11 23 0t23 0 23 0 23 0" {...line} />
      <path d="M96 34v104" {...line} stroke={SOFT} />
      {[0.12, 0.34, 0.56, 0.78, 1].map((p) => <path key={p} d={`M84 ${at(p)}h12`} {...line} strokeWidth={3} stroke={SOFT} />)}
      {marks.map(([p, color]) => <g key={p}><path d={`M22 ${at(p)}h74`} {...line} stroke={color} /><circle cx={96} cy={at(p)} r={9} fill={color} /></g>)}
      {children}
    </g>
  )
}

/** Anneau découpé en parts de gaz. */
function Ring({ parts }: { parts: [number, string][] }) {
  let from = 0
  return <g transform="rotate(-90 60 78)">{parts.map(([p, color], i) => { const start = from; from += p; return <circle key={i} cx={60} cy={78} r={40} fill="none" stroke={color} strokeWidth={22} pathLength={100} strokeDasharray={`${p - 2} ${102 - p}`} strokeDashoffset={-start} /> })}</g>
}

/** Cadran : la part remplie de l'arc. */
function Dial({ value, cy = 92, r = 46 }: { value: number; cy?: number; r?: number }) {
  const arc = `M${60 - r} ${cy}a${r} ${r} 0 0 1 ${2 * r} 0`
  const a = Math.PI * (1 - value)
  return (
    <g>
      <path d={arc} {...line} strokeWidth={13} stroke={SOFT} />
      <path d={arc} {...line} strokeWidth={13} pathLength={100} strokeDasharray={`${value * 100} 200`} />
      <path d={`M60 ${cy}L${60 + Math.cos(a) * (r - 18)} ${cy - Math.sin(a) * (r - 18)}`} {...line} stroke={SKY} />
      <circle cx={60} cy={cy} r={7} fill={SKY} />
    </g>
  )
}

const Axes = () => <path d="M14 22v114h94" {...line} strokeWidth={4} stroke={SOFT} />
const Dot = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r={8} fill={SKY} />

const DRAWINGS: Record<ToolId, ReactNode> = {
  planif: <g><path d="M10 26h14l14 100h34l14-58h10V40h14" {...line} /><path d="M10 26h100" {...line} strokeWidth={3} stroke={SOFT} /><Dot x={72} y={126} /></g>,
  consommation: <g><Tank id="conso" layers={[[0.55, '#fff']]} x={42} /><g fill={SKY}><circle cx={92} cy={112} r={11} /><circle cx={102} cy={80} r={8} /><circle cx={90} cy={56} r={5.5} /></g></g>,
  lestage: <g><path d="M4 92h112" {...line} strokeWidth={10} stroke={SOFT} /><rect x={14} y={70} width={26} height={44} rx={8} fill="#fff" /><rect x={47} y={70} width={26} height={44} rx={8} fill="#fff" /><rect x={80} y={70} width={26} height={44} rx={8} fill={SKY} /><path d="M93 28v24M81 40h24" {...line} stroke={SKY} /></g>,
  courants: <g><path d="M4 80h112" {...line} strokeWidth={3} stroke={SOFT} /><path d="M6 80C18 26 34 26 46 80s28 54 40 0 22-44 28-34" {...line} /><Dot x={46} y={80} /></g>,
  'bilan-thermique': <g><rect x={44} y={14} width={32} height={104} rx={16} fill={SOFT} /><circle cx={60} cy={120} r={25} fill="#fff" /><path d="M60 118V74" {...line} strokeWidth={14} /><path d="M88 34h14M88 56h10M88 78h14" {...line} strokeWidth={4} stroke={SKY} /></g>,
  'plongee-altitude': <g><path d="M4 78 40 22l20 30 14-18 42 44Z" fill="#fff" /><path d="m27 42 13-20 13 20-13-6Z" fill={SKY} /><path d="M10 96q10-9 20 0t20 0 20 0 20 0 20 0" {...line} /><path d="M24 118q9-9 18 0t18 0 18 0 18 0" {...line} stroke={SOFT} /></g>,
  convertisseur: <g><rect x={16} y={16} width={36} height={126} rx={10} fill="#fff" /><rect x={68} y={16} width={36} height={126} rx={10} fill={SKY} /><g stroke="#0b5c90" strokeWidth={4} strokeLinecap="round">{[34, 56, 79, 102, 124].map((y) => <path key={y} d={`M18 ${y}h16`} />)}{[30, 44, 58, 72, 86, 100, 114, 128].map((y) => <path key={y} d={`M70 ${y}h11`} />)}</g></g>,
  'saturation-azote': <g><Axes /><path d="M14 136C26 76 44 52 66 46c10 46 22 66 42 76V136Z" fill={SOFT} /><path d="M14 134C26 76 44 52 66 46c10 46 22 66 42 74" {...line} /><Dot x={66} y={46} /></g>,
  nitrox: <Ring parts={[[32, '#fff'], [68, SOFT]]} />,
  'best-mix': <Ring parts={[[35, '#fff'], [65, SOFT]]} />,
  mod: <Depth marks={[[0.66, '#fff']]}><path d="m44 114 20 20M64 114l-20 20" {...line} stroke={SKY} /></Depth>,
  ppo2: <Dial value={0.64} />,
  ead: <Depth marks={[[0.5, '#fff'], [0.72, SKY]]} />,
  'etiquette-nitrox': <g><path d="M22 22h50l38 38v68a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10V32a10 10 0 0 1 10-10Z" fill="#fff" /><circle cx={78} cy={50} r={7} fill="#0f74b3" /><g stroke="#0f74b3" strokeWidth={6} strokeLinecap="round"><path d="M28 80h62" /><path d="M28 99h44" /><path d="M28 118h54" stroke={SKY} /></g></g>,
  cns: <Dial value={0.23} />,
  'cns-intervalle': <g><circle cx={60} cy={78} r={46} {...line} strokeWidth={9} stroke={SOFT} /><path d="M60 32a46 46 0 0 1 0 92" {...line} strokeWidth={9} /><path d="M60 50v28l16 14" {...line} strokeWidth={7} stroke={SKY} /></g>,
  'cns-reduction': <g><Axes /><path d="M14 38c14 42 40 62 94 72v26H14Z" fill={SOFT} /><path d="M14 38c14 42 40 62 94 72" {...line} /><Dot x={72} y={97} /></g>,
  otu: <g>{[[14, 44], [40, 74], [66, 58], [92, 92]].map(([x, h], i) => <rect key={x} x={x} y={132 - h} width={18} height={h} rx={6} fill={i === 3 ? SKY : '#fff'} />)}<path d="M8 26h106" {...line} strokeWidth={4} strokeDasharray="2 10" /></g>,
  'gas-blender': <Tank id="blender" layers={[[0.25, SOFT], [0.15, '#fff'], [0.6, SKY]]} />,
  'trimix-composition': <Ring parts={[[20, '#fff'], [38, SKY], [42, SOFT]]} />,
  end: <Depth marks={[[0.45, '#fff'], [0.92, SKY]]} />,
  'trimix-pp': <Tank id="pp" layers={[[0.33, SKY], [0.09, '#fff'], [0.58, SOFT]]} />,
  'trimix-stick': <g><rect x={46} y={12} width={28} height={130} rx={14} fill={SOFT} /><path d="M60 128V76" {...line} strokeWidth={16} /><path d="M86 44h12M86 60h12M86 92h12M86 108h12" {...line} strokeWidth={4} stroke={SOFT} /><path d="M86 76h26" {...line} stroke={SKY} /></g>,
  'trimix-stick-double': <g>{[[10, 92, SKY], [68, 64, '#fff']].map(([x, y, c]) => <g key={x}><rect x={Number(x)} y={12} width={42} height={130} rx={21} fill={SOFT} /><path d={`M${Number(x) + 21} 121V${y}`} {...line} strokeWidth={22} stroke={String(c)} /></g>)}</g>,
  'trimix-masse': <g><rect x={43} y={26} width={34} height={72} rx={14} fill="#fff" /><path d="M60 24V14M50 12h20" {...line} /><path d="M18 106h84l10 34H8Z" fill={SKY} /><path d="M46 123h28" {...line} stroke="#0b5c90" /></g>,
  compresseur: <g><Axes /><path d="M14 86h94" {...line} strokeWidth={3} strokeDasharray="1 9" /><path d="M14 126 40 106 66 86 108 40" {...line} /><Dot x={66} y={86} /></g>,
  'scr-fio2': <g><path d="M92 46a44 44 0 1 0 12 34" {...line} strokeWidth={10} /><path d="M98 18v30H68" {...line} strokeWidth={8} /><circle cx={60} cy={80} r={17} fill={SKY} /></g>,
  'scr-metabolique': <g><path d="M60 132C22 104 8 84 8 60a26 26 0 0 1 52-8 26 26 0 0 1 52 8c0 24-14 44-52 72Z" fill="#fff" /><path d="M14 78h26l9-20 14 38 10-18h33" fill="none" stroke="#1284c7" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /></g>,
  'buse-sonique': <g><path d="M8 30h104v22c-30 0-42 8-42 28s12 28 42 28v22H8v-22c30 0 42-8 42-28S38 52 8 52Z" fill={SOFT} transform="rotate(90 60 80)" /><path d="M60 14v128" {...line} strokeWidth={8} /><path d="M38 24v22M82 24v22M38 114v22M82 114v22" {...line} stroke={SKY} /></g>,
  bailout: <g><Tank id="bail" layers={[[0.82, '#fff']]} x={38} /><path d="M92 134V52M74 70l18-18 18 18" {...line} strokeWidth={8} stroke={SKY} /></g>,
}

/** `ex` : ce qu'on donne à l'outil, le résultat et ce qu'il veut dire. Sur l'accueil au téléphone (`small`), seul le dessin reste. */
export default function ToolVisual({ id, ex, small }: { id: ToolId; ex: { from: string; value: string; unit: string; label: string }; small?: boolean }) {
  return (
    <div className={`tool-visual relative overflow-hidden ${small ? 'h-[104px] w-[92px] shrink-0 sm:h-[190px] sm:w-full' : 'h-[190px] w-full'}`}>
      <svg aria-hidden viewBox="0 0 120 150" className={`absolute ${small ? 'inset-0 m-auto h-[76px] sm:inset-auto sm:right-5 sm:top-5 sm:m-0 sm:h-[150px]' : 'right-5 top-5 h-[150px]'}`}>{DRAWINGS[id]}</svg>
      <p className={`absolute inset-y-0 left-0 flex-col justify-between p-5 text-white ${small ? 'hidden sm:flex' : 'flex'}`}>
        <span className="text-[15px] font-bold leading-tight">{ex.from}</span>
        <span>
          <span className="block whitespace-nowrap text-[38px] font-extrabold leading-none tracking-tight">{ex.value}{ex.unit && <span className="ml-1 text-xl">{ex.unit}</span>}</span>
          <span className="mt-1.5 block whitespace-nowrap text-sm font-semibold leading-tight">{ex.label}</span>
        </span>
      </p>
    </div>
  )
}
