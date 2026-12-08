import { useRef, useState } from 'react'
import { CrewSprites } from '@/components/CrewSprites'
import { PieceShape } from '@/components/PieceShape'
import {
  STAGE_LABEL,
  STAGES,
  commissionById,
  type CommissionId,
  type GameState,
} from '@/game/data'
import { STATION_POS } from '@/game/stations'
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
  const [recoil, setRecoil] = useState(false)
  const [sparks, setSparks] = useState<Spark[]>([])
  const generation = useRef(0)
  const autoHammer = state.levels.striker > 0 && stage === 'hammer'
  const bellowsLive = stage === 'heat' || state.levels.bellows > 0
  const station = STATION_POS[stage]
  const heavy = stage === 'hammer'

  const strike = () => {
    onStrike()
    const gen = generation.current + 1
    generation.current = gen
    setHitting(true)
    if (heavy && !reduced) {
      setRecoil(true)
      window.setTimeout(() => {
        if (generation.current !== gen) return
        setSparks(
          Array.from({ length: 14 }, (_, index) => ({
            id: gen * 20 + index,
            dx: (Math.random() - 0.42) * 110,
            dy: -18 - Math.random() * 78,
          })),
        )
      }, 240)
    } else if (!reduced) {
      setSparks(
        Array.from({ length: 5 }, (_, index) => ({
          id: gen * 20 + index,
          dx: (Math.random() - 0.45) * 56,
          dy: -12 - Math.random() * 40,
        })),
      )
    }
    const hold = heavy ? 560 : 280
    window.setTimeout(() => {
      if (generation.current !== gen) return
      setHitting(false)
      setRecoil(false)
    }, hold)
    window.setTimeout(() => {
      if (generation.current !== gen) return
      setSparks([])
    }, heavy ? 980 : 280)
  }

  const hammerClass = [
    'hammer',
    hitting && heavy ? 'hammer-hit' : '',
    hitting && !heavy ? 'hammer-tap' : '',
    autoHammer && !hitting ? 'hammer-auto' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const pieceStyle = {
    transform: `translate(${station.x}px, ${station.y}px) scale(${station.scale})`,
    transition: reduced ? 'none' : 'transform 420ms cubic-bezier(0.45, 0.05, 0.25, 1)',
  }

  return (
    <div className="relative h-full w-full">
    <button
      type="button"
      className={`anvil-hit relative block h-full w-full cursor-pointer border-0 bg-transparent p-0${hitting && heavy ? ' anvil-shake' : ''}`}
      onClick={strike}
      aria-label={`${STAGE_LABEL[stage]}. Work the piece.`}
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
          <linearGradient id="roofShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--timber-dark)" />
            <stop offset="1" stopColor="#2a1812" />
          </linearGradient>
          <linearGradient id="plasterShade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--plaster)" />
            <stop offset="1" stopColor="#e8d5bc" />
          </linearGradient>
          <linearGradient id="anvilMetal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--iron-light)" />
            <stop offset="0.35" stopColor="var(--iron)" />
            <stop offset="1" stopColor="#22262c" />
          </linearGradient>
          <linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c7e8ef" />
            <stop offset="0.45" stopColor="var(--water)" />
            <stop offset="1" stopColor="#3d6d78" />
          </linearGradient>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="var(--coal-core)" stopOpacity="0.95" />
            <stop offset="1" stopColor="var(--coal-edge)" stopOpacity="0" />
          </radialGradient>
          <pattern id="timberGrain" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 7h8" stroke="#000" strokeOpacity="0.08" strokeWidth="1" />
          </pattern>
          <pattern id="floorGrain" width="14" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 9h14" stroke="#000" strokeOpacity="0.1" strokeWidth="1.2" />
          </pattern>
        </defs>

        <rect width="360" height="560" fill="url(#sky)" />
        <circle className="day-orb" cx="286" cy="78" r="26" />
        <path
          d="M0 168c40-28 80-8 120-24 48-18 70 10 120-8 40-14 80 6 120-10v40H0z"
          fill="var(--hill)"
          opacity="0.85"
        />
        <path
          d="M0 200c60-36 110-10 170-28 50-14 90 8 190-6v30H0z"
          fill="var(--hill-far)"
        />

        {/* Yard path for villagers approaching the open front */}
        <path
          className="yard-path"
          d="M220 418c40 8 90 18 140 22v40c-50-4-100-14-140-28z"
          fill="#5a4636"
          opacity="0.55"
        />
        <ellipse cx="300" cy="455" rx="58" ry="10" fill="#3f3228" opacity="0.35" />

        <rect x="28" y="168" width="304" height="250" fill="url(#plasterShade)" />
        <rect x="28" y="168" width="304" height="250" fill="url(#timberGrain)" opacity="0.35" />
        <path d="M16 188 180 92l164 96v18L180 116 16 206z" fill="url(#roofShade)" />
        <path d="M40 176 180 108l140 68v10L180 122 40 186z" fill="var(--timber)" />
        <path d="M48 182 180 120l132 62" fill="none" stroke="#8a5a42" strokeWidth="2" opacity="0.45" />
        <rect x="28" y="168" width="14" height="250" fill="var(--timber)" />
        <rect x="318" y="168" width="14" height="250" fill="var(--timber)" />
        <rect x="28" y="168" width="304" height="16" fill="var(--timber-dark)" />
        <rect x="42" y="184" width="8" height="220" fill="#000" opacity="0.08" />
        <rect x="310" y="184" width="8" height="220" fill="#000" opacity="0.1" />

        <rect x="196" y="196" width="86" height="70" fill="var(--sky-0)" opacity="0.4" />
        <path d="M239 196v70M196 231h86" stroke="var(--timber)" strokeWidth="6" />
        <rect x="200" y="200" width="78" height="62" fill="#fff" opacity="0.06" />

        <g className="forge">
          <path d="M36 300h108v78H36z" fill="var(--timber-dark)" />
          <path d="M40 304h100v10H40z" fill="#000" opacity="0.2" />
          <path d="M46 250h88v58H46z" fill="#1f1814" />
          <path d="M50 254h80v50H50z" fill="#2c221c" />
          <ellipse cx="90" cy="292" rx="34" ry="22" fill="url(#glow)" opacity="0.85" />
          <path d="M46 250c0-28 88-28 88 0" fill="var(--iron)" />
          <path d="M52 252c4-18 76-18 80 0" fill="none" stroke="var(--iron-light)" strokeWidth="2" />
          <g className="coals">
            <circle cx="70" cy="298" r="8" fill="#7c2d12" />
            <circle cx="88" cy="302" r="10" fill="#9a3412" />
            <circle cx="106" cy="296" r="7" fill="#7c2d12" />
            <circle cx="78" cy="292" r="5" fill="#fb923c" />
            <circle cx="96" cy="294" r="4.5" fill="#fde68a" />
            <circle cx="86" cy="286" r="3" fill="#fff4c4" />
            <circle cx="100" cy="288" r="2.2" fill="#fff7d6" />
          </g>
          <g className={bellowsLive ? 'bellows bellows-live' : 'bellows bellows-idle'}>
            <path d="M118 286h46l-8 22H126z" fill="var(--timber)" />
            <path d="M120 286h40l-6 10H126z" fill="var(--brass)" />
            <rect x="160" y="292" width="22" height="6" rx="2" fill="var(--iron-light)" />
          </g>
        </g>

        <g className="shelf">
          <rect x="132" y="292" width="150" height="8" rx="2" fill="var(--timber)" />
          <rect x="136" y="288" width="142" height="4" rx="1" fill="#8a5a42" opacity="0.5" />
          <RackGoods rack={state.rack} />
        </g>

        <rect x="0" y="418" width="360" height="142" fill="var(--floor)" />
        <rect x="0" y="418" width="360" height="142" fill="url(#floorGrain)" />
        <path d="M0 418h360" stroke="var(--floor-dark)" strokeWidth="8" />
        <ellipse cx="70" cy="470" rx="26" ry="8" fill="var(--floor-dark)" opacity="0.45" />
        <ellipse cx="180" cy="492" rx="40" ry="10" fill="var(--floor-dark)" opacity="0.35" />
        <ellipse cx="290" cy="468" rx="28" ry="8" fill="var(--floor-dark)" opacity="0.4" />

        <g className="barrel">
          <ellipse cx="300" cy="428" rx="30" ry="9" fill="#000" opacity="0.18" />
          <path d="M268 392v36c0 10 64 10 64 0v-36" fill="var(--timber)" />
          <path d="M272 396v30c2 6 56 6 56 0v-30" fill="#000" opacity="0.12" />
          <ellipse cx="300" cy="392" rx="32" ry="12" fill="url(#waterFill)" />
          <ellipse cx="292" cy="388" rx="10" ry="3" fill="#fff" opacity="0.35" />
          <ellipse cx="300" cy="392" rx="32" ry="12" fill="none" stroke="var(--brass)" strokeWidth="3" />
          <path d="M268 410h64M268 424h64" stroke="var(--brass)" strokeWidth="3" />
          <g className="steam">
            <ellipse className="steam-puff puff-a" cx="286" cy="360" rx="7" ry="10" />
            <ellipse className="steam-puff puff-b" cx="306" cy="352" rx="9" ry="12" />
            <ellipse className="steam-puff puff-c" cx="322" cy="364" rx="6" ry="9" />
          </g>
        </g>

        <g className={`anvil${recoil ? ' recoil' : ''}`}>
          <ellipse cx="176" cy="448" rx="48" ry="8" fill="#000" opacity="0.2" />
          <path
            d="M118 404h124c8 0 14 6 14 12v8H150l-10 28h-28l-8-28H92v-8c0-6 8-12 14-12z"
            fill="url(#anvilMetal)"
          />
          <path d="M132 404h96v8H132z" fill="var(--iron-light)" />
          <path d="M136 406h88v3H136z" fill="#fff" opacity="0.18" />
          <path d="M104 416h18v8h-18z" fill="var(--iron-light)" />
          <rect x="154" y="424" width="36" height="28" fill="var(--timber-dark)" />
          <rect x="158" y="428" width="28" height="4" fill="#8a5a42" opacity="0.45" />
        </g>

        <g className={`piece piece-${stage}`} style={pieceStyle}>
          <g className={hitting && heavy ? 'piece-impact' : undefined}>
            <PieceShape id={state.commissionId} />
          </g>
        </g>

        <g className={hammerClass}>
          <rect x="196" y="248" width="10" height="88" rx="3" fill="var(--timber)" />
          <rect x="197" y="250" width="3" height="80" fill="#fff" opacity="0.12" />
          <rect x="174" y="324" width="54" height="20" rx="3" fill="url(#anvilMetal)" />
          <rect x="178" y="328" width="18" height="10" fill="var(--iron-light)" />
          <rect x="180" y="330" width="12" height="3" fill="#fff" opacity="0.2" />
        </g>

        <g className="hone-stone">
          <ellipse cx="237" cy="462" rx="28" ry="6" fill="#000" opacity="0.15" />
          <rect x="210" y="448" width="54" height="14" rx="3" fill="#6f6c66" />
          <rect x="214" y="450" width="46" height="6" rx="2" fill="#9a968e" />
          <path d="M218 452h38" stroke="#cfcac0" strokeWidth="1.5" opacity="0.5" />
          <rect x="228" y="460" width="18" height="8" fill="var(--timber-dark)" />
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
          className={`spark${heavy ? ' spark-heavy' : ''}`}
          style={{ ['--dx' as string]: `${spark.dx}px`, ['--dy' as string]: `${spark.dy}px` }}
        />
      ))}
    </button>
    <CrewSprites state={state} reduced={reduced} working={hitting} />
    </div>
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
  if (villager.phase !== 'waiting') return null
  const commission = commissionById(villager.want)
  const ready = state.rack[villager.want] > 0
  return (
    <button
      type="button"
      className={`villager-card absolute top-3 left-3 z-10 flex min-h-12 max-w-[200px] items-center gap-2 rounded-2xl px-2.5 py-2 text-left shadow-lg ${shake ? 'shake' : ''}`}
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
