import { useEffect, useRef, useState } from 'react'
import { forgeAudio } from '@/audio/synth'
import {
  COMMISSIONS,
  STAGES,
  VILLAGER_WAIT_MS,
  commissionById,
  type CommissionId,
  type GameState,
  type MotionSetting,
  type UpgradeId,
} from '@/game/data'
import {
  buyUpgrade,
  earnedAnything,
  freshState,
  offlineGrant,
  pickWant,
  selectCommission,
  serveEverySeconds,
  tap,
  tick,
  tryServe,
  type AwayReport,
} from '@/game/economy'
import { loadGame, saveGame } from '@/game/storage'
import { villagerEveryMs, type Shift } from '@/game/time'

export type VillagerPhase = 'walkIn' | 'waiting' | 'walkOut'

export type Villager = {
  id: number
  want: CommissionId
  phase: VillagerPhase
  /** Set when they leave with a filled order. */
  carried: CommissionId | null
}

const FIRST_VISITOR_MS = 3500
const WALK_IN_MS = 1200
const WALK_OUT_MS = 900
let corruptLatch = false

function bootGame(): { state: GameState; away: AwayReport | null; corrupt: boolean } {
  const loaded = loadGame()
  const elapsed = Date.now() - loaded.state.lastTick
  let next = { ...loaded.state, lastTick: Date.now() }
  let away: AwayReport | null = null
  if (!loaded.corrupt && loaded.state.seenIntro && elapsed > 15_000) {
    const grant = offlineGrant(loaded.state, elapsed, Date.now())
    next = grant.state
    if (earnedAnything(grant.report)) away = grant.report
  }
  if (loaded.corrupt) corruptLatch = true
  saveGame(next)
  forgeAudio.setVolume(next.volume)
  forgeAudio.setMuted(next.muted)
  return { state: next, away, corrupt: corruptLatch }
}

function unlockNotice(previous: number, lifetime: number): string | null {
  if (lifetime <= previous) return null
  const crossed = [...COMMISSIONS].reverse().find(
    (commission) =>
      commission.unlock > 0 && commission.unlock > previous && commission.unlock <= lifetime,
  )
  return crossed ? `The village is asking for ${crossed.plural}.` : null
}

export function useForge(shift: Shift) {
  const [boot] = useState(bootGame)
  const [state, setState] = useState(boot.state)
  const [corrupt, setCorrupt] = useState(boot.corrupt)
  const [away, setAway] = useState<AwayReport | null>(boot.away)
  const [notice, setNotice] = useState<string | null>(null)
  const [villager, setVillager] = useState<Villager | null>(null)

  const stateRef = useRef(boot.state)
  const shiftRef = useRef(shift)
  const villagerRef = useRef<Villager | null>(null)
  const lastServe = useRef(0)
  const lastAutoSound = useRef(0)
  const spawnTimer = useRef(0)
  const leaveTimer = useRef(0)
  const walkTimer = useRef(0)
  const visitorSeq = useRef(0)
  const motionSnap = useRef(false)
  const dismissRef = useRef<(carried?: CommissionId | null) => void>(() => {})
  const armSpawnRef = useRef<(delay: number) => void>(() => {})

  useEffect(() => {
    shiftRef.current = shift
  }, [shift])

  useEffect(() => {
    const system =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    motionSnap.current = state.motion === 'reduced' || (state.motion === 'system' && system)
  }, [state.motion])

  const commit = (next: GameState) => {
    const note = unlockNotice(stateRef.current.lifetime, next.lifetime)
    stateRef.current = next
    setState(next)
    if (note) setNotice(note)
  }

  useEffect(() => {
    const clearGuest = () => {
      villagerRef.current = null
      setVillager(null)
      window.clearTimeout(leaveTimer.current)
      window.clearTimeout(walkTimer.current)
    }

    const beginWait = (guest: Villager) => {
      const waiting = { ...guest, phase: 'waiting' as const }
      villagerRef.current = waiting
      setVillager(waiting)
      lastServe.current = Date.now()
      window.clearTimeout(leaveTimer.current)
      leaveTimer.current = window.setTimeout(() => {
        if (villagerRef.current?.id !== guest.id) return
        dismissRef.current(null)
      }, VILLAGER_WAIT_MS)
    }

    const dismissVillager = (carried: CommissionId | null = null) => {
      const guest = villagerRef.current
      if (!guest) {
        clearGuest()
        return
      }
      window.clearTimeout(leaveTimer.current)
      const leaving: Villager = {
        ...guest,
        phase: 'walkOut',
        carried,
      }
      villagerRef.current = leaving
      setVillager(leaving)
      const outMs = motionSnap.current ? 0 : WALK_OUT_MS
      window.clearTimeout(walkTimer.current)
      walkTimer.current = window.setTimeout(() => {
        if (villagerRef.current?.id !== guest.id) return
        clearGuest()
        armSpawnRef.current(villagerEveryMs(shiftRef.current))
      }, outMs)
    }
    dismissRef.current = dismissVillager

    const armSpawn = (delay: number) => {
      window.clearTimeout(spawnTimer.current)
      spawnTimer.current = window.setTimeout(() => {
        if (villagerRef.current) return
        const next: Villager = {
          id: visitorSeq.current + 1,
          want: pickWant(stateRef.current),
          phase: motionSnap.current ? 'waiting' : 'walkIn',
          carried: null,
        }
        visitorSeq.current = next.id
        villagerRef.current = next
        setVillager(next)
        forgeAudio.bell()
        if (next.phase === 'waiting') {
          beginWait(next)
          return
        }
        window.clearTimeout(walkTimer.current)
        walkTimer.current = window.setTimeout(() => {
          if (villagerRef.current?.id !== next.id) return
          beginWait(next)
        }, WALK_IN_MS)
      }, delay)
    }
    armSpawnRef.current = armSpawn

    const tickTimer = window.setInterval(() => {
      const current = stateRef.current
      const now = Date.now()
      const result = tick(current, 0.1, now)
      const note = unlockNotice(current.lifetime, result.state.lifetime)
      stateRef.current = result.state
      const changed =
        result.completedStages.length > 0 ||
        result.state.progress !== current.progress ||
        result.state.stageIndex !== current.stageIndex ||
        result.state.coin !== current.coin
      if (changed) setState(result.state)
      if (note) setNotice(note)
      if (result.completedStages.length > 0 && now - lastAutoSound.current > 380) {
        lastAutoSound.current = now
        const stage = result.completedStages[result.completedStages.length - 1]
        forgeAudio.playStage(stage, commissionById(current.commissionId).pitch)
      }
      if (result.finished.length > 0) forgeAudio.coin()
    }, 100)

    const serveTimer = window.setInterval(() => {
      const guest = villagerRef.current
      const current = stateRef.current
      if (!guest || guest.phase !== 'waiting' || current.levels.apprentice <= 0) return
      const every = serveEverySeconds(current.levels.apprentice) * 1000
      const now = Date.now()
      if (now - lastServe.current < every) return
      const served = tryServe(current, guest.want)
      if (served.tip <= 0) return
      lastServe.current = now
      const note = unlockNotice(current.lifetime, served.state.lifetime)
      stateRef.current = served.state
      setState(served.state)
      if (note) setNotice(note)
      dismissVillager(guest.want)
      forgeAudio.villager()
      forgeAudio.coin()
    }, 300)

    armSpawn(FIRST_VISITOR_MS)

    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        saveGame(stateRef.current)
        return
      }
      const elapsed = Date.now() - stateRef.current.lastTick
      if (elapsed > 3000) {
        const grant = offlineGrant(stateRef.current, elapsed, Date.now())
        const note = unlockNotice(stateRef.current.lifetime, grant.state.lifetime)
        stateRef.current = grant.state
        setState(grant.state)
        if (note) setNotice(note)
        if (earnedAnything(grant.report)) setAway(grant.report)
      } else {
        const next = { ...stateRef.current, lastTick: Date.now() }
        stateRef.current = next
        setState(next)
      }
    }
    document.addEventListener('visibilitychange', onHide)

    return () => {
      dismissRef.current = () => {}
      armSpawnRef.current = () => {}
      window.clearInterval(tickTimer)
      window.clearInterval(serveTimer)
      window.clearTimeout(spawnTimer.current)
      window.clearTimeout(leaveTimer.current)
      window.clearTimeout(walkTimer.current)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => saveGame(state), 400)
    return () => window.clearTimeout(timer)
  }, [state])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const strike = () => {
    forgeAudio.unlock()
    const current = stateRef.current
    const stage = STAGES[current.stageIndex] ?? 'heat'
    const result = tap(current, Date.now())
    commit(result.state)
    forgeAudio.playStage(stage, commissionById(current.commissionId).pitch)
    if (result.finished.length > 0) forgeAudio.coin()
  }

  const serve = (): boolean => {
    forgeAudio.unlock()
    const guest = villagerRef.current
    if (!guest || guest.phase !== 'waiting') return false
    const served = tryServe(stateRef.current, guest.want)
    if (served.tip <= 0) {
      forgeAudio.deny()
      return false
    }
    commit(served.state)
    dismissRef.current(guest.want)
    forgeAudio.villager()
    forgeAudio.coin()
    return true
  }

  const hire = (id: UpgradeId) => {
    const next = buyUpgrade(stateRef.current, id)
    if (!next) {
      forgeAudio.deny()
      return
    }
    forgeAudio.unlock()
    commit(next)
    forgeAudio.bell()
  }

  const choose = (id: CommissionId) => {
    const next = selectCommission(stateRef.current, id)
    if (next === stateRef.current) return
    commit(next)
  }

  const dismissIntro = () => {
    commit({ ...stateRef.current, seenIntro: true })
  }

  const reset = () => {
    const current = stateRef.current
    const blank: GameState = {
      ...freshState(Date.now()),
      muted: current.muted,
      volume: current.volume,
      motion: current.motion,
      seenIntro: true,
    }
    commit(blank)
    dismissRef.current()
    setAway(null)
    setNotice(null)
    saveGame(blank)
  }

  const setMuted = (muted: boolean) => {
    forgeAudio.setMuted(muted)
    commit({ ...stateRef.current, muted })
  }

  const setVolume = (volume: number) => {
    forgeAudio.unlock()
    forgeAudio.setVolume(volume)
    forgeAudio.setMuted(false)
    commit({ ...stateRef.current, volume, muted: false })
  }

  const setMotion = (motion: MotionSetting) => {
    commit({ ...stateRef.current, motion })
  }

  return {
    state,
    hydrated: true,
    corrupt,
    clearCorrupt: () => {
      corruptLatch = false
      setCorrupt(false)
    },
    away,
    clearAway: () => setAway(null),
    notice,
    villager,
    strike,
    serve,
    hire,
    choose,
    dismissIntro,
    reset,
    setMuted,
    setVolume,
    setMotion,
  }
}
