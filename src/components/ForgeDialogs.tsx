import { useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Slider } from '@/components/ui/slider'
import type { GameState, MotionSetting } from '@/game/data'
import { awayCopy } from '@/game/copy'
import type { AwayReport } from '@/game/economy'

export function IntroDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">The coals are lit</DialogTitle>
          <DialogDescription>
            Strike the anvil to shape a horseshoe. When the coin is in the box, open the forge
            sheet and hire a bellows hand. The shop will keep working while you are away.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" className="min-h-11" onClick={onClose}>
            Strike the anvil
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function AwayDialog({
  report,
  onClose,
}: {
  report: AwayReport | null
  onClose: () => void
}) {
  const copy = report ? awayCopy(report) : null
  return (
    <Dialog open={report !== null} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{copy?.title}</DialogTitle>
          <DialogDescription>{copy?.body}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" className="min-h-11" onClick={onClose}>
            Back to the anvil
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function SettingsDialog({
  open,
  state,
  onOpenChange,
  onMuted,
  onVolume,
  onMotion,
  onReset,
}: {
  open: boolean
  state: GameState
  onOpenChange: (open: boolean) => void
  onMuted: (muted: boolean) => void
  onVolume: (volume: number) => void
  onMotion: (motion: MotionSetting) => void
  onReset: () => void
}) {
  const [armed, setArmed] = useState(false)
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setArmed(false)
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Settings</DialogTitle>
          <DialogDescription>Sound, motion, and the ledger on this device.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 bg-card! text-card-foreground! hover:bg-secondary!"
              aria-pressed={state.muted}
              aria-label={state.muted ? 'Unmute' : 'Mute'}
              onClick={() => onMuted(!state.muted)}
            >
              {state.muted ? <VolumeX /> : <Volume2 />}
            </Button>
            <Slider
              aria-label="Volume"
              min={0}
              max={100}
              step={1}
              value={[Math.round(state.volume * 100)]}
              onValueChange={(value) => {
                const next = Array.isArray(value) ? value[0] : value
                onVolume(next / 100)
              }}
            />
          </div>
          <div>
            <p className="mb-2 text-sm text-muted-foreground">Motion</p>
            <div className="grid grid-cols-3 gap-2">
              {(['system', 'full', 'reduced'] as const).map((option) => (
                <Button
                  key={option}
                  type="button"
                  variant={state.motion === option ? 'default' : 'outline'}
                  className={
                    state.motion === option
                      ? 'min-h-11 capitalize'
                      : 'min-h-11 bg-card! text-card-foreground! capitalize hover:bg-secondary!'
                  }
                  aria-pressed={state.motion === option}
                  onClick={() => onMotion(option)}
                >
                  {option}
                </Button>
              ))}
            </div>
          </div>
          <Button
            type="button"
            variant="destructive"
            className="min-h-11"
            onClick={() => {
              if (!armed) {
                setArmed(true)
                return
              }
              onReset()
              setArmed(false)
              onOpenChange(false)
            }}
          >
            {armed ? 'Erase the ledger' : 'Reset progress'}
          </Button>
          {armed && (
            <p className="text-xs text-muted-foreground">
              This clears coin, hired hands, and commissions on this device.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
