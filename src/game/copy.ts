import { COMMISSIONS, type CommissionId } from './data'
import type { AwayReport } from './economy'

export function formatCoin(value: number): string {
  const n = Math.floor(value)
  if (n < 1000) return String(n)
  if (n < 10_000) return `${(n / 1000).toFixed(1)}k`
  if (n < 1_000_000) return `${Math.floor(n / 1000)}k`
  if (n < 10_000_000) return `${(n / 1_000_000).toFixed(1)}m`
  return `${Math.floor(n / 1_000_000)}m`
}

export function formatRate(value: number): string {
  if (value >= 10) return String(Math.round(value))
  const fixed = value.toFixed(1)
  return fixed.endsWith('.0') ? fixed.slice(0, -2) : fixed
}

export function piecePhrase(pieces: Partial<Record<CommissionId, number>>): string {
  const parts = COMMISSIONS.flatMap((commission) => {
    const count = pieces[commission.id] ?? 0
    if (count <= 0) return []
    const noun = count === 1 ? commission.singular : commission.plural
    return [`${count} ${noun}`]
  })
  if (parts.length === 0) return ''
  if (parts.length === 1) return parts[0]
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

export function awayCopy(report: AwayReport): { title: string; body: string } {
  const pieces = piecePhrase(report.pieces)
  const hours = report.capped ? ' The ledger stops at eight hours away.' : ''
  if (pieces && report.tips > 0) {
    return {
      title: 'While the forge kept',
      body: `${sentence(pieces)} cooled on the rack. The work earned ${formatCoin(report.coin)} coin, and neighbors left ${formatCoin(report.tips)} more.${hours}`,
    }
  }
  if (pieces) {
    return {
      title: 'While the forge kept',
      body: `${sentence(pieces)} cooled on the rack and earned ${formatCoin(report.coin)} coin.${hours}`,
    }
  }
  return {
    title: 'While the forge kept',
    body: `Neighbors left ${formatCoin(report.tips)} coin for work that was waiting on the rack.${hours}`,
  }
}

function sentence(phrase: string): string {
  return phrase.charAt(0).toUpperCase() + phrase.slice(1)
}
