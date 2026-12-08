export const STAGES = ['heat', 'hammer', 'quench', 'hone'] as const
export type StageId = (typeof STAGES)[number]

export const STAGE_LABEL: Record<StageId, string> = {
  heat: 'Heat',
  hammer: 'Hammer',
  quench: 'Quench',
  hone: 'Hone',
}

export type CommissionId = 'horseshoe' | 'kettle' | 'lantern' | 'longsword'

export type Commission = {
  id: CommissionId
  name: string
  singular: string
  plural: string
  /** Work required in every stage. */
  work: number
  value: number
  /** Lifetime coin earned before the village asks for this piece. */
  unlock: number
  /** Semitone offset for this piece's strike. */
  pitch: number
}

export const COMMISSIONS: readonly Commission[] = [
  {
    id: 'horseshoe',
    name: 'Horseshoe',
    singular: 'horseshoe',
    plural: 'horseshoes',
    work: 2,
    value: 5,
    unlock: 0,
    pitch: 0,
  },
  {
    id: 'kettle',
    name: 'Hearth kettle',
    singular: 'hearth kettle',
    plural: 'hearth kettles',
    work: 4,
    value: 18,
    unlock: 40,
    pitch: 2,
  },
  {
    id: 'lantern',
    name: 'Lantern',
    singular: 'lantern',
    plural: 'lanterns',
    work: 7,
    value: 55,
    unlock: 180,
    pitch: 4,
  },
  {
    id: 'longsword',
    name: 'Ceremonial longsword',
    singular: 'ceremonial longsword',
    plural: 'ceremonial longswords',
    work: 12,
    value: 160,
    unlock: 800,
    pitch: 7,
  },
]

export type UpgradeId = 'bellows' | 'striker' | 'quench' | 'finisher' | 'apprentice'

export type Upgrade = {
  id: UpgradeId
  name: string
  blurb: string
  stage: StageId | null
  base: number
  mult: number
  /** Work per second added to the stage, per level. */
  perLevel: number
}

export const UPGRADES: readonly Upgrade[] = [
  {
    id: 'bellows',
    name: 'Bellows hand',
    blurb: 'Keeps the coals hot. Automates Heat.',
    stage: 'heat',
    base: 5,
    mult: 1.55,
    perLevel: 0.85,
  },
  {
    id: 'striker',
    name: 'Striker',
    blurb: 'A second hammer on the anvil. Automates Hammer.',
    stage: 'hammer',
    base: 28,
    mult: 1.55,
    perLevel: 0.8,
  },
  {
    id: 'quench',
    name: 'Quench tender',
    blurb: 'Minds the barrel. Automates Quench.',
    stage: 'quench',
    base: 110,
    mult: 1.55,
    perLevel: 0.75,
  },
  {
    id: 'finisher',
    name: 'Finisher',
    blurb: 'Works the stone. Automates Hone.',
    stage: 'hone',
    base: 420,
    mult: 1.55,
    perLevel: 0.75,
  },
  {
    id: 'apprentice',
    name: 'Shop apprentice',
    blurb: 'Greets villagers and fills orders from the rack.',
    stage: null,
    base: 75,
    mult: 1.6,
    perLevel: 0,
  },
]

export const TAP_POWER = 1
export const OFFLINE_CAP_MS = 8 * 60 * 60 * 1000
export const OFFLINE_VILLAGER_SEC = 12
export const VILLAGER_WAIT_MS = 12_000

export type Rack = Record<CommissionId, number>
export type Levels = Record<UpgradeId, number>
export type MotionSetting = 'system' | 'full' | 'reduced'

export type GameState = {
  coin: number
  lifetime: number
  commissionId: CommissionId
  stageIndex: number
  progress: number
  rack: Rack
  levels: Levels
  lastTick: number
  seenIntro: boolean
  muted: boolean
  volume: number
  motion: MotionSetting
}

export function commissionById(id: CommissionId): Commission {
  const found = COMMISSIONS.find((commission) => commission.id === id)
  if (!found) throw new Error(`Unknown commission ${id}`)
  return found
}

export function upgradeById(id: UpgradeId): Upgrade {
  const found = UPGRADES.find((upgrade) => upgrade.id === id)
  if (!found) throw new Error(`Unknown upgrade ${id}`)
  return found
}

export function emptyRack(): Rack {
  return { horseshoe: 0, kettle: 0, lantern: 0, longsword: 0 }
}

export function emptyLevels(): Levels {
  return { bellows: 0, striker: 0, quench: 0, finisher: 0, apprentice: 0 }
}
