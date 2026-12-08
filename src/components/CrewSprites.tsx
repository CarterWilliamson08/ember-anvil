import { useEffect, useRef, useState } from 'react'
import {
  STAGES,
  type GameState,
  type StageId,
  type UpgradeId,
} from '@/game/data'
import { PLAYER_SPOT, WORKER_SPOT } from '@/game/stations'

const SMITH = {
  idle: '/sprites/crew/smith-idle.png',
  walk: ['/sprites/crew/smith-walk-1.png', '/sprites/crew/smith-walk-2.png', '/sprites/crew/smith-idle.png'],
} as const

const WORKER = '/sprites/crew/worker-idle.png'
const APPRENTICE = '/sprites/crew/apprentice-idle.png'

const WALK_MS = 520
const FRAME_MS = 150

const WORKER_ORDER: UpgradeId[] = ['bellows', 'striker', 'quench', 'finisher', 'apprentice']

function spriteFor(id: UpgradeId): string {
  return id === 'apprentice' ? APPRENTICE : WORKER
}

export function CrewSprites({
  state,
  reduced,
  working,
}: {
  state: GameState
  reduced: boolean
  working: boolean
}) {
  const stage = (STAGES[state.stageIndex] ?? 'heat') as StageId
  const spot = PLAYER_SPOT[stage]
  const [walking, setWalking] = useState(false)
  const [faceLeft, setFaceLeft] = useState(spot.faceLeft)
  const [frame, setFrame] = useState(0)
  const prevStage = useRef(stage)
  const prevIndex = useRef(state.stageIndex)

  useEffect(() => {
    if (prevStage.current === stage) return
    const movingLeft = state.stageIndex < prevIndex.current && !(prevIndex.current === 3 && state.stageIndex === 0)
    const wrappingForward = prevIndex.current === 3 && state.stageIndex === 0
    setFaceLeft(wrappingForward ? true : movingLeft ? true : spot.faceLeft)
    prevStage.current = stage
    prevIndex.current = state.stageIndex
    if (reduced) {
      setWalking(false)
      setFaceLeft(spot.faceLeft)
      return
    }
    setWalking(true)
    const timer = window.setTimeout(() => {
      setWalking(false)
      setFaceLeft(spot.faceLeft)
    }, WALK_MS)
    return () => window.clearTimeout(timer)
  }, [stage, reduced, spot.faceLeft, state.stageIndex])

  useEffect(() => {
    if (!walking || reduced) {
      setFrame(0)
      return
    }
    const timer = window.setInterval(() => {
      setFrame((current) => (current + 1) % SMITH.walk.length)
    }, FRAME_MS)
    return () => window.clearInterval(timer)
  }, [walking, reduced])

  const playerSrc = walking && !reduced ? (SMITH.walk[frame] ?? SMITH.idle) : SMITH.idle
  const playerClass = [
    'crew-sprite',
    'crew-player',
    walking ? 'crew-walking' : '',
    working && !walking ? 'crew-working' : '',
    faceLeft ? 'crew-face-left' : 'crew-face-right',
    reduced ? 'crew-reduced' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="crew-layer" aria-hidden="true">
      {WORKER_ORDER.map((id) => {
        if (state.levels[id] <= 0) return null
        const place = WORKER_SPOT[id]
        return (
          <div
            key={id}
            className={[
              'crew-sprite',
              'crew-worker',
              `crew-${id}`,
              place.faceLeft ? 'crew-face-left' : 'crew-face-right',
              id !== 'apprentice' && stage === stageForUpgrade(id) ? 'crew-working' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{ left: place.left, bottom: place.bottom, zIndex: place.z }}
          >
            <img src={spriteFor(id)} alt="" draggable={false} className="crew-sprite-img" />
            {state.levels[id] > 1 && (
              <span className="crew-level">{state.levels[id]}</span>
            )}
          </div>
        )
      })}

      <div
        className={playerClass}
        style={{
          left: spot.left,
          bottom: spot.bottom,
          zIndex: spot.z,
          transition: reduced ? 'none' : 'left 520ms cubic-bezier(0.45, 0.05, 0.25, 1), bottom 520ms cubic-bezier(0.45, 0.05, 0.25, 1)',
        }}
      >
        <img src={playerSrc} alt="" draggable={false} className="crew-sprite-img" />
      </div>
    </div>
  )
}

function stageForUpgrade(id: UpgradeId): StageId | null {
  if (id === 'bellows') return 'heat'
  if (id === 'striker') return 'hammer'
  if (id === 'quench') return 'quench'
  if (id === 'finisher') return 'hone'
  return null
}
