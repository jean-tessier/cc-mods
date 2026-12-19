// Self-contained: mirrors Worker/Desks from hooks/domain (the validator forbids imports here).
export type OfficeWorker = { id: string; label: string; task: string; activity: 'working' | 'waiting' | 'idle' }
export type Office = { desks: readonly (OfficeWorker | null)[]; frame: number; tenure: readonly number[]; minute: number | null }

declare module 'claude-code' {
  interface PluginState {
    'agent-office': { office: Shaped<Office> }
  }
}
