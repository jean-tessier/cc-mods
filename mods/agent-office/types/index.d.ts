// Self-contained: mirrors Worker/Desks/Decor from hooks/domain (the validator forbids imports here).
export type OfficeWorker = { id: string; label: string; task: string; activity: 'blocked' | 'working' | 'waiting' | 'idle'; tool?: string }
export type OfficeDecor = {
  desk: 'plant' | 'cactus' | 'lamp' | 'books' | 'photo'
  wall: 'none' | 'note' | 'picture' | 'pennant'
  floor: 'none' | 'ficus' | 'bin' | 'cabinet' | 'beanbag'
}
export type Office = { desks: readonly (OfficeWorker | null)[]; frame: number; tenure: readonly number[]; decor: readonly OfficeDecor[] }

declare module 'claude-code' {
  interface PluginState {
    'agent-office': { office: Shaped<Office>; closedIn: string }
  }
}
