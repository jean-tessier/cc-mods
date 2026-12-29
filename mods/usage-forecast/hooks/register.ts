import type { Register } from 'claude-code'
import { usageLine } from './domain/forecast'

export const register: Register = on => {
  on('session.measure', async ($, e, next) => {
    $.ui.status(usageLine(e.rateLimits, await $.clock.now()))
    return next(e)
  })
}
