import { useEffect, useMemo, useState } from 'react'
import type { CommissionId } from '@/game/data'
import type { VillagerPhase } from '@/hooks/useForge'

const VARIANTS = {
  a: {
    idle: '/sprites/villagers/villager-a-idle.png',
    walk: [
      '/sprites/villagers/villager-a-walk-1.png',
      '/sprites/villagers/villager-a-walk-2.png',
      '/sprites/villagers/villager-a-walk-3.png',
      '/sprites/villagers/villager-a-walk-4.png',
    ],
  },
  b: {
    idle: '/sprites/villagers/villager-b-idle.png',
    walk: [
      '/sprites/villagers/villager-b-walk-1.png',
      '/sprites/villagers/villager-b-walk-2.png',
      '/sprites/villagers/villager-b-idle.png',
    ],
  },
} as const

export type VillagerVariant = keyof typeof VARIANTS

const WALK_FRAME_MS = 140

export function VillagerSprite({
  id,
  phase,
  reduced,
  carried,
}: {
  id: number
  phase: VillagerPhase
  reduced: boolean
  carried: CommissionId | null
}) {
  const variant: VillagerVariant = id % 2 === 0 ? 'b' : 'a'
  const frames = VARIANTS[variant]
  const walking = phase === 'walkIn' || phase === 'walkOut'
  const [frame, setFrame] = useState(0)

  useEffect(() => {
    if (!walking || reduced) {
      setFrame(0)
      return
    }
    const timer = window.setInterval(() => {
      setFrame((current) => (current + 1) % frames.walk.length)
    }, WALK_FRAME_MS)
    return () => window.clearInterval(timer)
  }, [walking, reduced, frames.walk.length])

  const src = useMemo(() => {
    if (!walking || reduced) return frames.idle
    return frames.walk[frame] ?? frames.idle
  }, [walking, reduced, frames, frame])

  const className = [
    'villager-sprite',
    `villager-${phase}`,
    reduced ? 'villager-reduced' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className} aria-hidden="true">
      <img src={src} alt="" draggable={false} className="villager-sprite-img" />
      {carried && phase === 'walkOut' && (
        <span className="villager-carry" data-piece={carried} />
      )}
    </div>
  )
}
