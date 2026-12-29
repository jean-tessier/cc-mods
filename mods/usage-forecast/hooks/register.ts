import type { Register } from 'claude-code'
import { usageLine } from './domain/forecast'

export const register: Register = on => {
  // Time passing moves the forecast too, so an idle session redraws each minute.
  on('session.start', ($, e, next) => {
    $.clock.every(60_000, () => $.ui.invalidate('ui.render'))
    return next(e)
  })

  on('session.measure', ($, e, next) => {
    $.ui.invalidate('ui.render')
    return next(e)
  })

  // A row under the person's own status line, only where one is to spare: past
  // maxRows the engine would cut it, or a row of theirs.
  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const { rateLimits } = await $.session.usage()
    const line = usageLine(rateLimits, await $.clock.now())
    const rows = e.props.text?.split('\n') ?? []
    if (!line || rows.length >= e.props.maxRows) return next(e)
    return next({ ...e, props: { ...e.props, text: [...rows, line].join('\n') } })
  })
}
