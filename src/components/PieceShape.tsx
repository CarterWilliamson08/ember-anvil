import type { CommissionId } from '@/game/data'

export function PieceShape({ id }: { id: CommissionId }) {
  if (id === 'horseshoe') {
    return (
      <path
        fill="currentColor"
        d="M-18 12c0-24 36-24 36 0v8h-8v-8c0-12-20-12-20 0v8h-8v-8z"
      />
    )
  }
  if (id === 'kettle') {
    return (
      <g>
        <ellipse cx="0" cy="4" rx="16" ry="12" fill="currentColor" />
        <path
          d="M-16 2c-8 0-10 10-6 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="-9" y="-12" width="18" height="5" rx="1.5" fill="currentColor" />
        <path d="M-4 -12c0-5 8-5 8 0" fill="none" stroke="currentColor" strokeWidth="2" />
      </g>
    )
  }
  if (id === 'lantern') {
    return (
      <g>
        <path d="M-9 16  -12 -2h24L9 16z" fill="currentColor" />
        <rect x="-5" y="-10" width="10" height="8" rx="1" fill="currentColor" />
        <path d="M-3 -10c0-6 6-6 6 0" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect className="lantern-pane" x="-5" y="2" width="10" height="9" rx="1" />
      </g>
    )
  }
  return (
    <g>
      <path d="M-1.6 18  -1.6 -16 0 -24 1.6 -16 1.6 18z" fill="currentColor" />
      <rect className="brass-fill" x="-12" y="14" width="24" height="3.5" rx="1" />
      <rect className="grip-fill" x="-2.4" y="17.5" width="4.8" height="8" rx="1.2" />
    </g>
  )
}

export function PieceIcon({
  id,
  className,
}: {
  id: CommissionId
  className?: string
}) {
  return (
    <svg viewBox="-24 -28 48 56" className={className} aria-hidden="true">
      <PieceShape id={id} />
    </svg>
  )
}
