import {
  COMMISSIONS,
  UPGRADES,
  emptyLevels,
  emptyRack,
  type CommissionId,
  type GameState,
  type MotionSetting,
} from './data'
import { freshState } from './economy'

const KEY = 'ember-anvil-v1'

export function loadGame(now = Date.now()): { state: GameState; corrupt: boolean } {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { state: freshState(now), corrupt: false }
    const parsed = parseSave(JSON.parse(raw))
    if (!parsed) return { state: freshState(now), corrupt: true }
    return { state: { ...parsed, lastTick: parsed.lastTick || now }, corrupt: false }
  } catch {
    return { state: freshState(now), corrupt: true }
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, state }))
  } catch {
    // Private mode and full disks should not stop the forge.
  }
}

export function parseSave(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as { v?: unknown; state?: unknown }
  if (record.v !== 1 || !record.state || typeof record.state !== 'object') return null
  const state = record.state as Partial<GameState>
  if (!isFiniteNumber(state.coin) || state.coin < 0) return null
  if (!isFiniteNumber(state.lifetime) || state.lifetime < 0) return null
  if (!isCommission(state.commissionId)) return null
  if (!isFiniteNumber(state.stageIndex)) return null
  if (!isFiniteNumber(state.progress) || state.progress < 0) return null
  if (!isFiniteNumber(state.lastTick)) return null
  if (typeof state.seenIntro !== 'boolean') return null
  if (typeof state.muted !== 'boolean') return null
  if (!isFiniteNumber(state.volume)) return null
  if (!isMotion(state.motion)) return null
  const rack = emptyRack()
  if (!state.rack || typeof state.rack !== 'object') return null
  for (const commission of COMMISSIONS) {
    const count = state.rack[commission.id]
    if (!isFiniteNumber(count) || count < 0) return null
    rack[commission.id] = Math.floor(count)
  }
  const levels = emptyLevels()
  if (!state.levels || typeof state.levels !== 'object') return null
  for (const upgrade of UPGRADES) {
    const level = state.levels[upgrade.id]
    if (!isFiniteNumber(level) || level < 0) return null
    levels[upgrade.id] = Math.floor(level)
  }
  return {
    coin: state.coin,
    lifetime: state.lifetime,
    commissionId: state.commissionId,
    stageIndex: state.stageIndex,
    progress: state.progress,
    rack,
    levels,
    lastTick: state.lastTick,
    seenIntro: state.seenIntro,
    muted: state.muted,
    volume: Math.min(1, Math.max(0, state.volume)),
    motion: state.motion,
  }
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isCommission(value: unknown): value is CommissionId {
  return COMMISSIONS.some((commission) => commission.id === value)
}

function isMotion(value: unknown): value is MotionSetting {
  return value === 'system' || value === 'full' || value === 'reduced'
}
