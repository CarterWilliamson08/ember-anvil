import type { StageId } from '@/game/data'

/** SVG viewBox anchors for the workpiece at each forge station. */
export const STATION_POS: Record<StageId, { x: number; y: number; scale: number }> = {
  heat: { x: 90, y: 278, scale: 1.15 },
  hammer: { x: 176, y: 372, scale: 1.45 },
  quench: { x: 300, y: 368, scale: 1.2 },
  hone: { x: 237, y: 430, scale: 1.25 },
}
