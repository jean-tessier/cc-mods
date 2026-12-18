import type { Register } from 'claude-code'

// Adapter only: translate engine events into domain calls and back.
// Business rules live in ./domain, which never touches `$`.
export const register: Register = on => {}
