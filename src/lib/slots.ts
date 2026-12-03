export const MIN_SLOT_DURATION_MINUTES = 15
export const MAX_SLOT_DURATION_MINUTES = 240

export type SlotRange = {
  start: Date
  end: Date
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
    return 'Viewing slots must be in the future.'
  }
  if (end.getTime() <= start.getTime()) {
    return 'The end time must be after the start time.'
  }

  const durationMinutes = (end.getTime() - start.getTime()) / 60_000
  if (durationMinutes < MIN_SLOT_DURATION_MINUTES || durationMinutes > MAX_SLOT_DURATION_MINUTES) {
    return `Each slot must be between ${MIN_SLOT_DURATION_MINUTES} and ${MAX_SLOT_DURATION_MINUTES} minutes.`
  }

  const overlaps = existingRanges.some((range) =>
    start.getTime() < range.end.getTime() && range.start.getTime() < end.getTime(),
  )
  return overlaps ? 'This slot overlaps with an existing slot.' : null
}
