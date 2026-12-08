export type Shift = 'dawn' | 'midday' | 'dusk'

export function shiftForHour(hour: number): Shift {
  if (hour >= 5 && hour < 10) return 'dawn'
  if (hour >= 10 && hour < 17) return 'midday'
  return 'dusk'
}

export function shiftForDate(date: Date): Shift {
  return shiftForHour(date.getHours())
}

export const SHIFT_LABEL: Record<Shift, string> = {
  dawn: 'Dawn',
  midday: 'Midday',
  dusk: 'Dusk',
}

/** How often a neighbor walks in, while the smithy is open. */
export function villagerEveryMs(shift: Shift): number {
  if (shift === 'dawn') return 14_000
  if (shift === 'midday') return 8_000
  return 18_000
}
