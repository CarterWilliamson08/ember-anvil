import { useEffect, useState } from 'react'
import { Settings } from 'lucide-react'
import { forgeAudio } from '@/audio/synth'
import { AwayDialog, IntroDialog, SettingsDialog } from '@/components/ForgeDialogs'
import { Smithy, VillagerCard } from '@/components/Smithy'
import { VillagerSprite } from '@/components/VillagerSprite'
import { UpgradeSheet } from '@/components/UpgradeSheet'
import { Button } from '@/components/ui/button'
import { STAGE_LABEL, STAGES, commissionById } from '@/game/data'
import { formatCoin } from '@/game/copy'
import { stageHint } from '@/game/economy'
import { useForge } from '@/hooks/useForge'
import { SHIFT_LABEL, shiftForDate, type Shift } from '@/game/time'

export default function App() {
  const shift = useShift()
  const systemReduced = useSystemReducedMotion()
  const forge = useForge(shift)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [shake, setShake] = useState(false)
  const { state } = forge
  const stage = STAGES[state.stageIndex] ?? 'heat'
  const work = commissionById(state.commissionId).work
  const reduced = state.motion === 'reduced' || (state.motion === 'system' && systemReduced)
  const rackCount = Object.values(state.rack).reduce((sum, count) => sum + count, 0)

  useEffect(() => {
    forgeAudio.setShift(shift)
    const color = shift === 'dawn' ? '#243044' : shift === 'midday' ? '#6ea8b8' : '#1b1428'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
  }, [shift])

  return (
    <div className="forge-root flex min-h-dvh justify-center md:items-center md:py-4">
      <div
        className="forge-phone relative flex h-dvh w-full max-w-[430px] flex-col md:h-[min(900px,calc(100dvh-2rem))] md:overflow-hidden md:rounded-[2rem] md:shadow-2xl"
        data-shift={shift}
        data-motion={reduced ? 'reduced' : 'full'}
        data-stage={stage}
      >
        <header className="forge-bar z-10 flex items-start justify-between gap-3 px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3">
          <div>
            <p className="font-display text-2xl leading-none">Ember & Anvil</p>
            <p className="mt-1 text-xs tracking-wide opacity-80">
              {SHIFT_LABEL[shift]} · {rackCount} on the rack
            </p>
          </div>
          <div className="flex items-center gap-2">
            <p className="font-display text-xl">{formatCoin(state.coin)} coin</p>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 border-[#e2b15a]/50 bg-[#3d2a22]! text-[#f6edd9]! hover:bg-[#4a3328]!"
              aria-label="Smithy settings"
              onClick={() => {
                setSheetOpen(false)
                setSettingsOpen(true)
              }}
            >
              <Settings />
            </Button>
          </div>
        </header>

        <div className="forge-bar px-4 pt-1 pb-3">
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Forging stages">
            {STAGES.map((id, index) => {
              const fill = index < state.stageIndex ? 1 : index === state.stageIndex ? state.progress / work : 0
              const value = index < state.stageIndex ? work : index === state.stageIndex ? state.progress : 0
              const current = index === state.stageIndex
              return (
                <div key={id}>
                  <p
                    className={`mb-1 text-[11px] font-semibold tracking-[0.14em] uppercase ${current ? 'text-[#e2b15a]' : 'text-[#f6edd9]/70'}`}
                  >
                    {STAGE_LABEL[id]}
                  </p>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-white/20"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={work}
                    aria-valuenow={Math.min(work, Math.round(value))}
                    aria-label={STAGE_LABEL[id]}
                  >
                    <div
                      className={`stage-fill h-full rounded-full ${current ? 'stage-fill-hot' : ''}`}
                      style={{ width: `${Math.min(100, fill * 100)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {forge.notice && (
          <p className="forge-notice mx-4 mt-3 rounded-full px-3 py-1.5 text-center text-sm">
            {forge.notice}
          </p>
        )}
        {forge.corrupt && (
          <p className="mx-4 mt-3 rounded-2xl bg-black/45 px-3 py-2 text-center text-sm text-[var(--cream)]">
            The old ledger could not be read, so the forge started fresh.{' '}
            <button type="button" className="underline" onClick={forge.clearCorrupt}>
              Dismiss
            </button>
          </p>
        )}

        <div className="relative min-h-0 flex-1">
          <Smithy state={state} reduced={reduced} onStrike={forge.strike} />
          {forge.villager && (
            <VillagerSprite
              id={forge.villager.id}
              phase={forge.villager.phase}
              reduced={reduced}
              carried={forge.villager.carried}
            />
          )}
          {forge.villager && (
            <VillagerCard
              villager={forge.villager}
              state={state}
              shake={shake}
              onServe={() => {
                const filled = forge.serve()
                if (filled) return
                setShake(true)
                window.setTimeout(() => setShake(false), 420)
              }}
            />
          )}
        </div>

        <footer className="forge-bar z-10 flex items-end justify-between gap-3 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))]">
          <div className="min-w-0">
            <p className="font-display text-lg leading-tight text-[#f6edd9]">{STAGE_LABEL[stage]}</p>
            <p className="text-xs leading-snug text-[#f6edd9]/80">{stageHint(state)}</p>
          </div>
          <Button
            type="button"
            className="min-h-12 shrink-0 px-4"
            onClick={() => {
              setSettingsOpen(false)
              setSheetOpen(true)
            }}
          >
            Forge sheet
          </Button>
        </footer>
      </div>

      <UpgradeSheet
        open={sheetOpen}
        state={state}
        onOpenChange={setSheetOpen}
        onHire={forge.hire}
        onChoose={forge.choose}
      />
      <IntroDialog open={!state.seenIntro} onClose={forge.dismissIntro} />
      <AwayDialog
        report={forge.hydrated && state.seenIntro ? forge.away : null}
        onClose={forge.clearAway}
      />
      <SettingsDialog
        open={settingsOpen}
        state={state}
        onOpenChange={setSettingsOpen}
        onMuted={forge.setMuted}
        onVolume={forge.setVolume}
        onMotion={forge.setMotion}
        onReset={forge.reset}
      />
    </div>
  )
}

function useShift(): Shift {
  const [shift, setShift] = useState<Shift>(() => shiftForDate(new Date()))
  useEffect(() => {
    const timer = window.setInterval(() => setShift(shiftForDate(new Date())), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  return shift
}

function useSystemReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return reduced
}
