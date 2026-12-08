import { describe, expect, it } from 'vitest'
import { OFFLINE_CAP_MS, TAP_POWER } from './data'
import {
  applyWork,
  buyUpgrade,
  freshState,
  isUnlocked,
  offlineGrant,
  selectCommission,
  tap,
  tipFor,
  tryServe,
  upgradeCost,
} from './economy'
import { parseSave } from './storage'
import { shiftForHour, villagerEveryMs } from './time'

describe('forging', () => {
  it('finishes the first horseshoe in eight taps', () => {
    let state = freshState(0)
    expect(TAP_POWER).toBe(1)
    for (let i = 0; i < 7; i++) state = tap(state, 0).state
    expect(state.coin).toBe(0)
    expect(state.rack.horseshoe).toBe(0)
    const last = tap(state, 0)
    expect(last.finished).toEqual(['horseshoe'])
    expect(last.state.coin).toBe(5)
    expect(last.state.lifetime).toBe(5)
    expect(last.state.rack.horseshoe).toBe(1)
    expect(last.state.stageIndex).toBe(0)
    expect(last.state.progress).toBe(0)
  })

  it('moves heat into hammer after two taps', () => {
    const state = freshState(0)
    const once = tap(state, 0).state
    expect(once.stageIndex).toBe(0)
    expect(once.progress).toBe(1)
    const twice = tap(once, 0)
    expect(twice.completedStages).toEqual(['heat'])
    expect(twice.state.stageIndex).toBe(1)
    expect(twice.state.progress).toBe(0)
  })

  it('prices the bellows hand at one horseshoe and climbs from there', () => {
    expect(upgradeCost('bellows', 0)).toBe(5)
    expect(upgradeCost('bellows', 1)).toBe(8)
    expect(upgradeCost('bellows', 2)).toBe(12)
    expect(upgradeCost('striker', 0)).toBe(28)
  })

  it('hires only when the coin box can cover it', () => {
    const broke = { ...freshState(0), coin: 4 }
    expect(buyUpgrade(broke, 'bellows')).toBeNull()
    expect(broke.levels.bellows).toBe(0)
    const paid = { ...freshState(0), coin: 5 }
    const hired = buyUpgrade(paid, 'bellows')
    expect(hired?.coin).toBe(0)
    expect(hired?.levels.bellows).toBe(1)
    expect(paid.levels.bellows).toBe(0)
  })

  it('keeps a locked commission off the anvil', () => {
    const state = freshState(0)
    expect(isUnlocked(0, 'kettle')).toBe(false)
    expect(selectCommission(state, 'kettle')).toBe(state)
    const wealthy = { ...state, lifetime: 40 }
    const next = selectCommission(wealthy, 'kettle')
    expect(next.commissionId).toBe('kettle')
    expect(next.stageIndex).toBe(0)
    expect(isUnlocked(40, 'kettle')).toBe(true)
    expect(isUnlocked(179, 'lantern')).toBe(false)
    expect(isUnlocked(180, 'lantern')).toBe(true)
    expect(isUnlocked(800, 'longsword')).toBe(true)
  })

  it('pays a bonus purse only when the rack can fill the order', () => {
    const empty = freshState(0)
    expect(tryServe(empty, 'horseshoe').tip).toBe(0)
    expect(tryServe(empty, 'horseshoe').state).toBe(empty)
    const stocked = { ...empty, rack: { ...empty.rack, horseshoe: 2 } }
    const served = tryServe(stocked, 'horseshoe')
    expect(tipFor('horseshoe')).toBe(3)
    expect(served.tip).toBe(3)
    expect(served.state.coin).toBe(3)
    expect(served.state.lifetime).toBe(3)
    expect(served.state.rack.horseshoe).toBe(1)
  })
})

describe('time away', () => {
  it('holds still when nobody is hired', () => {
    const state = { ...freshState(0), progress: 1 }
    const grant = offlineGrant(state, 60 * 60 * 1000, 50)
    expect(grant.report.coin).toBe(0)
    expect(grant.report.tips).toBe(0)
    expect(grant.state.progress).toBe(1)
    expect(grant.state.stageIndex).toBe(0)
    expect(grant.state.coin).toBe(0)
    expect(grant.state.lastTick).toBe(50)
  })

  it('finishes heat and waits at the hammer when only the bellows are hired', () => {
    const state = {
      ...freshState(0),
      levels: { ...freshState(0).levels, bellows: 1 },
    }
    const grant = offlineGrant(state, 1000 * 1000, 10)
    expect(grant.report.coin).toBe(0)
    expect(grant.state.stageIndex).toBe(1)
    expect(grant.state.progress).toBe(0)
    expect(grant.state.rack.horseshoe).toBe(0)
  })

  it('forges whole horseshoes from a fully staffed shop', () => {
    const levels = {
      bellows: 1,
      striker: 1,
      quench: 1,
      finisher: 1,
      apprentice: 0,
    }
    const state = { ...freshState(0), levels }
    const grant = offlineGrant(state, 100_000, 1)
    expect(grant.state.rack.horseshoe).toBe(9)
    expect(grant.state.coin).toBe(45)
    expect(grant.state.lifetime).toBe(45)
    expect(grant.report.tips).toBe(0)
    expect(grant.state.stageIndex).toBe(3)
    expect(grant.state.progress).toBeCloseTo(0.6029, 2)
  })

  it('lets the apprentice hand finished work to neighbors', () => {
    const levels = {
      bellows: 1,
      striker: 1,
      quench: 1,
      finisher: 1,
      apprentice: 1,
    }
    const state = { ...freshState(0), levels }
    const grant = offlineGrant(state, 100_000, 1)
    expect(grant.report.coin).toBe(45)
    expect(grant.report.tips).toBe(24)
    expect(grant.state.coin).toBe(69)
    expect(grant.state.rack.horseshoe).toBe(1)
  })

  it('caps a long absence at eight hours', () => {
    const levels = {
      bellows: 1,
      striker: 1,
      quench: 1,
      finisher: 1,
      apprentice: 0,
    }
    const state = { ...freshState(0), levels }
    const eight = offlineGrant(state, OFFLINE_CAP_MS, 1)
    const ten = offlineGrant(state, OFFLINE_CAP_MS + 2 * 60 * 60 * 1000, 1)
    expect(eight.report.capped).toBe(false)
    expect(ten.report.capped).toBe(true)
    expect(ten.report.ms).toBe(OFFLINE_CAP_MS)
    expect(ten.state.coin).toBe(eight.state.coin)
    expect(ten.state.rack.horseshoe).toBe(eight.state.rack.horseshoe)
  })

  it('ignores a clock that jumps backward', () => {
    const state = { ...freshState(0), coin: 4 }
    const grant = offlineGrant(state, -5000, 10)
    expect(grant.state.coin).toBe(4)
    expect(grant.state.lastTick).toBe(10)
    expect(grant.report.ms).toBe(0)
  })
})

describe('the day and the ledger', () => {
  it('names the shift from the local hour', () => {
    expect(shiftForHour(5)).toBe('dawn')
    expect(shiftForHour(9)).toBe('dawn')
    expect(shiftForHour(10)).toBe('midday')
    expect(shiftForHour(16)).toBe('midday')
    expect(shiftForHour(17)).toBe('dusk')
    expect(shiftForHour(4)).toBe('dusk')
    expect(shiftForHour(0)).toBe('dusk')
    expect(villagerEveryMs('midday')).toBeLessThan(villagerEveryMs('dawn'))
    expect(villagerEveryMs('dawn')).toBeLessThan(villagerEveryMs('dusk'))
  })

  it('rejects a broken save and keeps a sound one', () => {
    expect(parseSave(null)).toBeNull()
    expect(parseSave({ v: 1, state: { coin: 1 } })).toBeNull()
    const state = freshState(20)
    const saved = parseSave({ v: 1, state: { ...state, volume: 4 } })
    expect(saved?.volume).toBe(1)
    expect(saved?.coin).toBe(0)
    expect(saved?.commissionId).toBe('horseshoe')
  })

  it('can finish a piece in one handful of work', () => {
    const result = applyWork(freshState(0), 8, 3)
    expect(result.finished).toEqual(['horseshoe'])
    expect(result.state.coin).toBe(5)
    expect(result.completedStages).toEqual(['heat', 'hammer', 'quench', 'hone'])
  })
})
