export type Activity = 'working' | 'waiting' | 'idle'
export type AgentSnapshot = { id: string; type: string; description: string; status: string; name?: string }
export type Worker = { id: string; label: string; task: string; activity: Activity }

// R1, R2
export function toWorker(s: AgentSnapshot): Worker | undefined {
  throw new Error('todo')
}
