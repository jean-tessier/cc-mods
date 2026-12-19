import type { SunTimes } from './sky'

const RAD = Math.PI / 180
const MAX_LATITUDE = 65 // 65° + 23.44° < 90°: never a polar day or night
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

// R24: the sunrise equation, solar noon at 12:00, no refraction, longitude or
// equation of time. A non-finite latitude is no latitude: the equator.
export function sunTimes(latitudeDeg: number, dayOfYear: number): SunTimes {
  const lat = clamp(Number.isFinite(latitudeDeg) ? latitudeDeg : 0, -MAX_LATITUDE, MAX_LATITUDE)
  const declination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10))
  const cosH = clamp(-Math.tan(lat * RAD) * Math.tan(declination * RAD), -1, 1)
  const half = Math.round((Math.acos(cosH) / RAD) * 4) // 4 minutes per degree
  return { rise: 720 - half, set: 720 + half }
}
