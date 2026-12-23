export const ACTIVITIES = ['blocked', 'working', 'waiting', 'idle'] as const
export type Activity = (typeof ACTIVITIES)[number]
export type AgentSnapshot = { id: string; type: string; description: string; status: string; name?: string }
export type Worker = { id: string; label: string; task: string; activity: Activity; tool?: string }

// R1, R2
const ACTIVITY: Record<string, Activity> = { running: 'working', waiting: 'waiting', idle: 'idle', pending: 'idle' }

// R33: `tool` is the one the agent asks permission for
export function toWorker(s: AgentSnapshot, tool?: string): Worker | undefined {
  const activity = Object.hasOwn(ACTIVITY, s.status) ? ACTIVITY[s.status] : undefined
  return activity && { id: s.id, label: s.name ?? s.type, task: s.description, ...(tool === undefined ? { activity } : { activity: 'blocked', tool }) }
}
