const DAY = 24 * 60

// R20: the local minute of the day, 0..1439. The offset is minutes west of
// UTC, as the host reports it (Date's getTimezoneOffset()): UTC-5 is 300.
export const minuteOfDay = (ms: number, minutesWest: number) =>
  (((Math.floor(ms / 60_000) - minutesWest) % DAY) + DAY) % DAY
