const DAY = 24 * 60

// R20: the local minute of the day, 0..1439; the offset is minutes east of UTC.
export const minuteOfDay = (ms: number, offsetMinutes: number) =>
  (((Math.floor(ms / 60_000) + offsetMinutes) % DAY) + DAY) % DAY
