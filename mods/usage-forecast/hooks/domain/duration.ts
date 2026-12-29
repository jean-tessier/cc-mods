// Compact, for one status line: 40m, 1h10m, 2d3h. Past a day the minutes go;
// anything under a minute reads 1m, since "out in ~0m" says nothing.
export const duration = (ms: number): string => {
  const minutes = Math.max(1, Math.round(ms / 60_000))
  if (minutes < 60) return `${minutes}m`
  if (minutes < 24 * 60) return pair(Math.floor(minutes / 60), 'h', minutes % 60, 'm')
  const hours = Math.round(minutes / 60)
  return pair(Math.floor(hours / 24), 'd', hours % 24, 'h')
}

const pair = (big: number, bigUnit: string, small: number, smallUnit: string) =>
  `${big}${bigUnit}${small ? `${small}${smallUnit}` : ''}`
