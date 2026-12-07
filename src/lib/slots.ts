export const MIN_SLOT_MINUTES = 30
export const MAX_SLOT_MINUTES = 120

export type SlotRange = {
  start: Date
  end: Date
}

export function formatSlotLength(durationMinutes: number): string {
  const hours = Math.round((durationMinutes / 60) * 10) / 10
  const label = Number.isInteger(hours) ? String(hours) : hours.toFixed(1)
  return `${label} ${hours === 1 || hours === 0.5 ? 'hour' : 'hours'}`
}

export function validateSlotRange(
  start: Date,
  end: Date,
  existingRanges: SlotRange[],
  now = Date.now(),
): string | null {
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Choose a valid date and time.'
  }
  if (start.getTime() <= now) {
    return 'Choose a future time for this viewing.'
  }
  if (end.getTime() <= start.getTime()) {
    return 'The end time must be after the start time.'
  }

  const durationMinutes = (end.getTime() - start.getTime()) / 60_000
  if (durationMinutes < MIN_SLOT_MINUTES) {
    return 'A viewing slot must be at least half an hour long.'
  }
  if (durationMinutes > MAX_SLOT_MINUTES) {
    return 'A single viewing slot can be at most 2 hours long. If someone needs more time, they can book the next slot as well.'
  }

  const overlaps = existingRanges.some((range) =>
    start.getTime() < range.end.getTime() && range.start.getTime() < end.getTime(),
  )
  return overlaps ? 'This viewing overlaps another slot. Choose a different time.' : null
}
