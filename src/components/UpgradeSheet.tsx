import { PieceIcon } from '@/components/PieceShape'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  COMMISSIONS,
  STAGE_LABEL,
  UPGRADES,
  commissionById,
  type CommissionId,
  type GameState,
  type UpgradeId,
} from '@/game/data'
import { formatCoin, formatRate } from '@/game/copy'
import { autoRate, isUnlocked, serveEverySeconds, upgradeCost } from '@/game/economy'

export function UpgradeSheet({
  open,
  state,
  onOpenChange,
  onHire,
  onChoose,
}: {
  open: boolean
  state: GameState
  onOpenChange: (open: boolean) => void
  onHire: (id: UpgradeId) => void
  onChoose: (id: CommissionId) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[min(78dvh,680px)] w-full max-w-[430px] overflow-y-auto rounded-t-3xl pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="pr-10 text-left">
          <SheetTitle className="font-display text-xl">Forge sheet</SheetTitle>
          <SheetDescription>
            Hire a hand for each stage. The first bellows hand costs one horseshoe.
          </SheetDescription>
        </SheetHeader>
        <div className="grid grid-cols-4 gap-2 px-4">
          {COMMISSIONS.map((commission) => {
            const unlocked = isUnlocked(state.lifetime, commission.id)
            const active = state.commissionId === commission.id
            return (
              <Button
                key={commission.id}
                type="button"
                variant={active ? 'default' : 'outline'}
                disabled={!unlocked}
                className="h-auto min-h-16 flex-col gap-1 px-1 py-2 disabled:bg-secondary! disabled:text-card-foreground! disabled:opacity-100"
                onClick={() => onChoose(commission.id)}
                aria-pressed={active}
              >
                <PieceIcon id={commission.id} className="h-7 w-7" />
                <span className="text-[10px] leading-tight">
                  {unlocked ? commission.name : `${formatCoin(commission.unlock)} earned`}
                </span>
              </Button>
            )
          })}
        </div>
        <p className="px-4 text-sm text-muted-foreground">
          On the anvil: {commissionById(state.commissionId).name},{' '}
          {formatCoin(commissionById(state.commissionId).value)} coin when it is finished.
        </p>
        <ul className="flex flex-col gap-2 px-4 pb-4">
          {UPGRADES.map((upgrade) => {
            const level = state.levels[upgrade.id]
            const cost = upgradeCost(upgrade.id, level)
            const affordable = state.coin >= cost
            const detail =
              upgrade.id === 'apprentice'
                ? level === 0
                  ? 'Stands ready by the door.'
                  : `Fills an order every ${formatRate(serveEverySeconds(level))}s.`
                : level === 0
                  ? upgrade.blurb
                  : `${STAGE_LABEL[upgrade.stage ?? 'heat']} +${formatRate(autoRate({ ...state, levels: { ...state.levels, [upgrade.id]: level } }, upgrade.stage ?? 'heat'))}/s.`
            return (
              <li
                key={upgrade.id}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base text-card-foreground">
                    {upgrade.name}
                    <span className="ml-2 text-xs tracking-wide text-muted-foreground">
                      Lv {level}
                    </span>
                  </p>
                  <p className="text-xs leading-snug text-muted-foreground">
                    {level === 0 ? upgrade.blurb : detail}
                  </p>
                </div>
                <Button
                  type="button"
                  className="min-h-11 shrink-0 disabled:bg-[#e7d7c4]! disabled:text-[#5c4636]! disabled:opacity-100"
                  disabled={!affordable}
                  onClick={() => onHire(upgrade.id)}
                >
                  {level === 0 ? 'Hire' : 'Raise'} · {formatCoin(cost)}
                </Button>
              </li>
            )
          })}
        </ul>
      </SheetContent>
    </Sheet>
  )
}
