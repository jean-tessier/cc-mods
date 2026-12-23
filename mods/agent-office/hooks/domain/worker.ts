export const ACTIVITIES = ['working', 'waiting', 'idle'] as const
export type Activity = (typeof ACTIVITIES)[number]
export type AgentSnapshot = { id: string; type: string; description: string; status: string; name?: string }
export type Worker = { id: string; label: string; task: string; activity: Activity }

// R1, R2
const ACTIVITY: Record<string, Activity> = { running: 'working', waiting: 'waiting', idle: 'idle', pending: 'idle' }

export function toWorker(s: AgentSnapshot): Worker | undefined {
  const activity = Object.hasOwn(ACTIVITY, s.status) ? ACTIVITY[s.status] : undefined
  return activity && { id: s.id, label: s.name ?? s.type, task: s.description, activity }
}
