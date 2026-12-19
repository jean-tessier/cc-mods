const DAY = 24 * 60

// R20: the local minute of the day, 0..1439. The offset is minutes west of
// UTC, as the host reports it (Date's getTimezoneOffset()): UTC-5 is 300.
export const minuteOfDay = (ms: number, minutesWest: number) =>
  (((Math.floor(ms / 60_000) - minutesWest) % DAY) + DAY) % DAY

const isLeap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)

// R24: the local day of the year, 1..366, from days since the epoch
// (civil-from-days, years counted from 1 March so Feb 29 falls last).
export function dayOfYear(ms: number, minutesWest: number): number {
  const z = Math.floor((Math.floor(ms / 60_000) - minutesWest) / DAY) + 719_468
  const era = Math.floor(z / 146_097)
  const doe = z - era * 146_097
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36_524) - Math.floor(doe / 146_096)) / 365)
  const fromMarch = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100))
  return fromMarch >= 306 ? fromMarch - 305 : fromMarch + 60 + (isLeap(era * 400 + yoe) ? 1 : 0)
}
