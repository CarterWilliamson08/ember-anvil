import {
  COMMISSIONS,
  OFFLINE_CAP_MS,
  OFFLINE_VILLAGER_SEC,
  STAGES,
  TAP_POWER,
  commissionById,
  emptyLevels,
  emptyRack,
  upgradeById,
  type CommissionId,
  type GameState,
  type StageId,
  type UpgradeId,
} from './data'

export type WorkResult = {
  state: GameState
  completedStages: StageId[]
  finished: CommissionId[]
  coinGained: number
}

export type AwayReport = {
  ms: number
  pieces: Partial<Record<CommissionId, number>>
  coin: number
  tips: number
  capped: boolean
}

export function freshState(now = Date.now()): GameState {
  return {
    coin: 0,
    lifetime: 0,
    commissionId: 'horseshoe',
    stageIndex: 0,
    progress: 0,
    rack: emptyRack(),
    levels: emptyLevels(),
    lastTick: now,
    seenIntro: false,
    muted: false,
    volume: 0.7,
    motion: 'system',
  }
}

export function isUnlocked(lifetime: number, id: CommissionId): boolean {
  return lifetime >= commissionById(id).unlock
}

export function upgradeCost(id: UpgradeId, level: number): number {
  const upgrade = upgradeById(id)
  return Math.round(upgrade.base * upgrade.mult ** level)
}

export function autoRate(state: GameState, stage: StageId): number {
  const upgrade = upgradeById(stageUpgrade(stage))
  return state.levels[upgrade.id] * upgrade.perLevel
}

export function serveEverySeconds(level: number): number {
  if (level <= 0) return Number.POSITIVE_INFINITY
  return Math.max(2.4, 9 - (level - 1) * 1.15)
}

export function tipFor(id: CommissionId): number {
  return Math.ceil(commissionById(id).value * 0.5)
}

export function stageHint(state: GameState): string {
  const stage = STAGES[state.stageIndex] ?? 'heat'
  const automated = autoRate(state, stage) > 0
  if (stage === 'heat') {
    return automated
      ? 'The bellows keep the coals hot.'
      : 'Tap to draw the heat through the metal.'
  }
  if (stage === 'hammer') {
    return automated ? 'The striker works the anvil.' : 'Tap to strike the piece.'
  }
  if (stage === 'quench') {
    return automated
      ? 'The tender minds the barrel.'
      : 'Tap to plunge it into the barrel.'
  }
  return automated ? 'The finisher works the stone.' : 'Tap to hone the edge.'
}

export function applyWork(state: GameState, amount: number, now = state.lastTick): WorkResult {
  const commission = commissionById(state.commissionId)
  const work = commission.work
  let progress = clampProgress(state.progress, work)
  let stageIndex = clampStage(state.stageIndex)
  let coin = state.coin
  let lifetime = state.lifetime
  const rack = { ...state.rack }
  const completedStages: StageId[] = []
  const finished: CommissionId[] = []

  if (amount > 0) {
    progress += amount
    let guard = 0
    while (progress >= work && guard < 200) {
      progress -= work
      const stage = STAGES[stageIndex]
      completedStages.push(stage)
      if (stageIndex === STAGES.length - 1) {
        finished.push(state.commissionId)
        coin += commission.value
        lifetime += commission.value
        rack[state.commissionId] += 1
        stageIndex = 0
      } else {
        stageIndex += 1
      }
      guard += 1
    }
  }

  return {
    state: {
      ...state,
      progress,
      stageIndex,
      coin,
      lifetime,
      rack,
      lastTick: now,
    },
    completedStages,
    finished,
    coinGained: coin - state.coin,
  }
}

export function tap(state: GameState, now = state.lastTick): WorkResult {
  return applyWork(state, TAP_POWER, now)
}

export function tick(state: GameState, dtSeconds: number, now: number): WorkResult {
  const stage = STAGES[clampStage(state.stageIndex)]
  const rate = autoRate(state, stage)
  if (rate <= 0 || dtSeconds <= 0) {
    return {
      state: { ...state, lastTick: now },
      completedStages: [],
      finished: [],
      coinGained: 0,
    }
  }
  return applyWork(state, rate * Math.min(dtSeconds, 0.25), now)
}

export function buyUpgrade(state: GameState, id: UpgradeId): GameState | null {
  const level = state.levels[id]
  const cost = upgradeCost(id, level)
  if (state.coin < cost) return null
  return {
    ...state,
    coin: state.coin - cost,
    levels: { ...state.levels, [id]: level + 1 },
  }
}

export function selectCommission(state: GameState, id: CommissionId): GameState {
  if (id === state.commissionId || !isUnlocked(state.lifetime, id)) return state
  return { ...state, commissionId: id, stageIndex: 0, progress: 0 }
}

export function tryServe(
  state: GameState,
  want: CommissionId,
): { state: GameState; tip: number } {
  if (state.rack[want] <= 0) return { state, tip: 0 }
  const tip = tipFor(want)
  return {
    tip,
    state: {
      ...state,
      coin: state.coin + tip,
      lifetime: state.lifetime + tip,
      rack: { ...state.rack, [want]: state.rack[want] - 1 },
    },
  }
}

export function pickWant(state: GameState, rng: () => number = Math.random): CommissionId {
  const unlocked = COMMISSIONS.filter((commission) => isUnlocked(state.lifetime, commission.id))
  if (unlocked.length === 0) return state.commissionId
  if (rng() < 0.55) return state.commissionId
  const index = Math.min(unlocked.length - 1, Math.floor(rng() * unlocked.length))
  return unlocked[index].id
}

export function offlineGrant(
  state: GameState,
  elapsedMs: number,
  now: number,
): { state: GameState; report: AwayReport } {
  const capped = elapsedMs > OFFLINE_CAP_MS
  const seconds = Math.max(0, Math.min(elapsedMs, OFFLINE_CAP_MS)) / 1000
  const forged = simulateWork(state, seconds)
  const id = state.commissionId
  const sale = forged.produced * commissionById(id).value
  const tip = tipFor(id)
  const arrivals =
    state.levels.apprentice > 0 ? Math.floor(seconds / OFFLINE_VILLAGER_SEC) : 0
  const available = forged.produced + state.rack[id]
  const serves = Math.min(available, arrivals)
  const tipCoin = serves * tip

  const report: AwayReport = {
    ms: Math.min(Math.max(0, elapsedMs), OFFLINE_CAP_MS),
    pieces: forged.produced > 0 ? { [id]: forged.produced } : {},
    coin: sale,
    tips: tipCoin,
    capped,
  }

  return {
    report,
    state: {
      ...state,
      coin: state.coin + sale + tipCoin,
      lifetime: state.lifetime + sale + tipCoin,
      rack: { ...state.rack, [id]: available - serves },
      stageIndex: forged.stageIndex,
      progress: forged.progress,
      lastTick: now,
    },
  }
}

export function earnedAnything(report: AwayReport): boolean {
  return report.coin > 0 || report.tips > 0
}

function simulateWork(
  state: GameState,
  seconds: number,
): { stageIndex: number; progress: number; produced: number } {
  const work = commissionById(state.commissionId).work
  const rates = STAGES.map((stage) => autoRate(state, stage))
  let stageIndex = clampStage(state.stageIndex)
  let progress = clampProgress(state.progress, work)
  let produced = 0
  let remaining = Math.max(0, seconds)
  const allAutomated = rates.every((rate) => rate > 0)

  const advanceOneStage = (): boolean => {
    const rate = rates[stageIndex]
    if (rate <= 0 || remaining <= 0) return false
    const need = work - progress
    const time = need / rate
    if (remaining + 1e-9 < time) {
      progress += rate * remaining
      remaining = 0
      return false
    }
    remaining = Math.max(0, remaining - time)
    progress = 0
    if (stageIndex === STAGES.length - 1) {
      produced += 1
      stageIndex = 0
    } else {
      stageIndex += 1
    }
    return true
  }

  for (let i = 0; i < STAGES.length && remaining > 0; i++) {
    const before = produced
    if (!advanceOneStage()) break
    if (produced > before) break
  }

  if (allAutomated && remaining > 0 && stageIndex === 0 && progress === 0) {
    const cycle = rates.reduce((sum, rate) => sum + work / rate, 0)
    const whole = Math.floor((remaining + 1e-8) / cycle)
    if (whole > 0) {
      produced += whole
      remaining = Math.max(0, remaining - whole * cycle)
    }
    for (let i = 0; i < STAGES.length && remaining > 1e-8; i++) {
      if (!advanceOneStage()) break
    }
  }

  return { stageIndex, progress, produced }
}

function stageUpgrade(stage: StageId): UpgradeId {
  if (stage === 'heat') return 'bellows'
  if (stage === 'hammer') return 'striker'
  if (stage === 'quench') return 'quench'
  return 'finisher'
}

function clampStage(index: number): number {
  if (!Number.isFinite(index) || index < 0) return 0
  if (index >= STAGES.length) return 0
  return Math.floor(index)
}

function clampProgress(progress: number, work: number): number {
  if (!Number.isFinite(progress) || progress < 0) return 0
  return Math.min(progress, work)
}
