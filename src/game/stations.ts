import type { StageId, UpgradeId } from '@/game/data'

/** SVG viewBox anchors for the workpiece at each forge station. */
export const STATION_POS: Record<StageId, { x: number; y: number; scale: number }> = {
  heat: { x: 90, y: 278, scale: 1.15 },
  hammer: { x: 176, y: 372, scale: 1.45 },
  quench: { x: 300, y: 368, scale: 1.2 },
  hone: { x: 237, y: 430, scale: 1.25 },
}

export type CrewSpot = {
  left: string
  bottom: string
  /** Face left when true; otherwise face right (CSS scaleX). */
  faceLeft: boolean
  z: number
}

/** Player blacksmith stands beside the active station. */
export const PLAYER_SPOT: Record<StageId, CrewSpot> = {
  heat: { left: '18%', bottom: '28%', faceLeft: false, z: 5 },
  hammer: { left: '24%', bottom: '22%', faceLeft: false, z: 5 },
  quench: { left: '56%', bottom: '24%', faceLeft: false, z: 5 },
  hone: { left: '46%', bottom: '12%', faceLeft: false, z: 5 },
}

/** Hired hands stay at their station. */
export const WORKER_SPOT: Record<UpgradeId, CrewSpot> = {
  bellows: { left: '3%', bottom: '28%', faceLeft: false, z: 4 },
  striker: { left: '50%', bottom: '22%', faceLeft: true, z: 4 },
  quench: { left: '80%', bottom: '24%', faceLeft: true, z: 4 },
  finisher: { left: '64%', bottom: '12%', faceLeft: true, z: 4 },
  apprentice: { left: '14%', bottom: '4%', faceLeft: false, z: 7 },
}

export const STAGE_UPGRADE: Record<StageId, UpgradeId> = {
  heat: 'bellows',
  hammer: 'striker',
  quench: 'quench',
  hone: 'finisher',
}
