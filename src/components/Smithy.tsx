import { useRef, useState } from 'react'
import { PieceShape } from '@/components/PieceShape'
import {
  STAGE_LABEL,
  STAGES,
  commissionById,
  type CommissionId,
  type GameState,
} from '@/game/data'
import type { Villager } from '@/hooks/useForge'
import { tipFor } from '@/game/economy'
import { formatCoin } from '@/game/copy'

type Spark = { id: number; dx: number; dy: number }

export function Smithy({
  state,
  reduced,
  onStrike,
}: {
  state: GameState
  reduced: boolean
  onStrike: () => void
}) {
  const stage = STAGES[state.stageIndex] ?? 'heat'
  const [hitting, setHitting] = useState(false)
  const [sparks, setSparks] = useState<Spark[]>([])
  const generation = useRef(0)
  const autoHammer = state.levels.striker > 0 && stage === 'hammer'
  const bellowsLive = stage === 'heat' || state.levels.bellows > 0

  const strike = () => {
    onStrike()
    const gen = generation.current + 1
    generation.current = gen
    setHitting(true)
    if (!reduced) {
      setSparks(
        Array.from({ length: 7 }, (_, index) => ({
          id: gen * 10 + index,
          dx: (Math.random() - 0.45) * 78,
          dy: -16 - Math.random() * 58,
        })),
      )
    }
    window.setTimeout(() => {
      if (generation.current !== gen) return
      setHitting(false)
      setSparks([])
    }, 480)
  }

  const hammerClass = hitting
    ? 'hammer hammer-hit'
    : autoHammer
      ? 'hammer hammer-auto'
      : 'hammer'

  return (
    <button
      type="button"
      className="anvil-hit relative block h-full w-full cursor-pointer border-0 bg-transparent p-0"
      onClick={strike}
      aria-label={`${STAGE_LABEL[stage]}. Strike the anvil.`}
    >
      <svg
        viewBox="0 0 360 560"
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        data-stage={stage}
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-0)" />
            <stop offset="1" stopColor="var(--sky-1)" />
          </linearGradient>
          <linearGradient id="coal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--coal-core)" />
            <stop offset="1" stopColor="var(--coal-edge)" />
          </linearGradient>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="var(--coal-core)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--coal-edge)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="360" height="560" fill="url(#sky)" />
        <circle className="day-orb" cx="286" cy="78" r="26" />
        <path d="M0 168c40-28 80-8 120-24 48-18 70 10 120-8 40-14 80 6 120-10v40H0z" fill="var(--hill)" opacity="0.85" />
        <path d="M0 200c60-36 110-10 170-28 50-14 90 8 190-6v30H0z" fill="var(--hill-far)" />

        <rect x="28" y="168" width="304" height="250" fill="var(--plaster)" />
        <path d="M16 188 180 92l164 96v18L180 116 16 206z" fill="var(--timber-dark)" />
        <path d="M40 176 180 108l140 68v10L180 122 40 186z" fill="var(--timber)" />
        <rect x="28" y="168" width="14" height="250" fill="var(--timber)" />
        <rect x="318" y="168" width="14" height="250" fill="var(--timber)" />
        <rect x="28" y="168" width="304" height="16" fill="var(--timber-dark)" />

        <rect x="196" y="196" width="86" height="70" fill="var(--sky-0)" opacity="0.35" />
        <path d="M239 196v70M196 231h86" stroke="var(--timber)" strokeWidth="6" />

        <g className="forge">
          <path d="M36 300h108v78H36z" fill="var(--timber-dark)" />
          <path d="M46 250h88v58H46z" fill="#2a211c" />
          <path d="M46 250c0-28 88-28 88 0" fill="var(--iron)" />
          <g className="coals">
            <circle cx="70" cy="298" r="8" fill="#7c2d12" />
            <circle cx="88" cy="302" r="10" fill="#9a3412" />
            <circle cx="106" cy="296" r="7" fill="#7c2d12" />
            <circle cx="78" cy="292" r="5" fill="#fb923c" />
            <circle cx="96" cy="294" r="4.5" fill="#fde68a" />
            <circle cx="86" cy="286" r="3" fill="#fff4c4" />
          </g>
          <g className={bellowsLive ? 'bellows bellows-live' : 'bellows bellows-idle'}>
            <path d="M118 286h46l-8 22H126z" fill="var(--timber)" />
            <path d="M120 286h40l-6 10H126z" fill="var(--brass)" />
            <rect x="160" y="292" width="22" height="6" rx="2" fill="var(--iron-light)" />
          </g>
        </g>

        <g className="shelf">
          <rect x="132" y="292" width="150" height="8" rx="2" fill="var(--timber)" />
          <RackGoods rack={state.rack} />
        </g>

        <rect x="0" y="418" width="360" height="142" fill="var(--floor)" />
        <path d="M0 418h360" stroke="var(--floor-dark)" strokeWidth="8" />
        <ellipse cx="70" cy="470" rx="26" ry="8" fill="var(--floor-dark)" opacity="0.45" />
        <ellipse cx="180" cy="492" rx="40" ry="10" fill="var(--floor-dark)" opacity="0.35" />
        <ellipse cx="290" cy="468" rx="28" ry="8" fill="var(--floor-dark)" opacity="0.4" />

        <g className="barrel">
          <ellipse cx="300" cy="392" rx="32" ry="12" fill="var(--water)" />
          <path d="M268 392v36c0 10 64 10 64 0v-36" fill="var(--timber)" />
          <ellipse cx="300" cy="392" rx="32" ry="12" fill="none" stroke="var(--brass)" strokeWidth="3" />
          <path d="M268 410h64M268 424h64" stroke="var(--brass)" strokeWidth="3" />
          <g className="steam">
            <ellipse className="steam-puff puff-a" cx="286" cy="360" rx="7" ry="10" />
            <ellipse className="steam-puff puff-b" cx="306" cy="352" rx="9" ry="12" />
            <ellipse className="steam-puff puff-c" cx="322" cy="364" rx="6" ry="9" />
          </g>
        </g>

        <g className="anvil">
          <path
            d="M118 404h124c8 0 14 6 14 12v8H150l-10 28h-28l-8-28H92v-8c0-6 8-12 14-12z"
            fill="var(--iron)"
          />
          <path d="M132 404h96v8H132z" fill="var(--iron-light)" />
          <path d="M104 416h18v8h-18z" fill="var(--iron-light)" />
          <rect x="154" y="424" width="36" height="28" fill="var(--timber-dark)" />
        </g>

        <g
          className={`piece piece-${stage}${hitting ? ' struck' : ''}`}
          style={{ transformOrigin: '176px 392px' }}
        >
          <g transform="translate(176 372) scale(1.45)">
            <PieceShape id={state.commissionId} />
          </g>
        </g>

        <g className={hammerClass}>
          <rect x="196" y="258" width="9" height="78" rx="3" fill="var(--timber)" />
          <rect x="178" y="328" width="46" height="16" rx="3" fill="var(--iron)" />
          <rect x="182" y="332" width="16" height="8" fill="var(--iron-light)" />
        </g>

        <g className="hone-stone">
          <rect x="214" y="448" width="46" height="10" rx="2" fill="#8d8a84" />
          <path className="hone-spark" d="M220 444l6 6M236 442l4 8M250 446l5 5" />
        </g>

        <g className="embers" fill="var(--coal-edge)">
          <circle className="ember ember-a" cx="78" cy="250" r="2.2" />
          <circle className="ember ember-b" cx="104" cy="236" r="1.6" />
          <circle className="ember ember-c" cx="88" cy="228" r="1.4" />
        </g>
      </svg>
      {sparks.map((spark) => (
        <span
          key={spark.id}
          className="spark"
          style={{ ['--dx' as string]: `${spark.dx}px`, ['--dy' as string]: `${spark.dy}px` }}
        />
      ))}
    </button>
  )
}

export function VillagerCard({
  villager,
  state,
  shake,
  onServe,
}: {
  villager: Villager
  state: GameState
  shake: boolean
  onServe: () => void
}) {
  const commission = commissionById(villager.want)
  const ready = state.rack[villager.want] > 0
  return (
    <button
      type="button"
      className={`villager-card absolute bottom-3 left-3 z-10 flex min-h-12 max-w-[190px] items-center gap-2 rounded-2xl px-2.5 py-2 text-left shadow-lg ${shake ? 'shake' : ''}`}
      onClick={onServe}
    >
      <span className="villager-figure" aria-hidden="true">
        <svg viewBox="0 0 48 64" className="h-12 w-9">
          <path d="M24 8a7 7 0 1 1 0 14 7 7 0 0 1 0-14z" fill="#e6c2a2" />
          <path d="M10 62c2-18 8-24 14-24s12 6 14 24z" fill="var(--timber-dark)" />
          <path d="M16 40c6-8 12-8 18 0" fill="none" stroke="var(--brass)" strokeWidth="3" />
        </svg>
      </span>
      <span>
        <span className="block text-xs font-semibold tracking-wide">Wants a {commission.singular}</span>
        <span className="mt-0.5 block text-[11px] leading-snug opacity-75">
          {ready ? `Fill the order for ${formatCoin(tipFor(villager.want))} coin` : 'Nothing on the rack yet'}
        </span>
      </span>
    </button>
  )
}

function RackGoods({ rack }: { rack: GameState['rack'] }) {
  const shown: { id: CommissionId; key: string }[] = []
  for (const id of ['horseshoe', 'kettle', 'lantern', 'longsword'] as const) {
    const count = Math.min(rack[id], 2)
    for (let index = 0; index < count; index++) {
      shown.push({ id, key: `${id}-${index}` })
    }
  }
  return shown.slice(0, 5).map((item, index) => (
    <g key={item.key} transform={`translate(${148 + index * 24} 286) scale(0.38)`} className="rack-piece">
      <PieceShape id={item.id} />
    </g>
  ))
}
