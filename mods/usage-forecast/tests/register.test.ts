import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

const NOW = Date.UTC(2026, 0, 15, 12)
const LINE = '5h 75% · out in ~1h (resets in 2h)'
const used = (percentUsed: number) =>
  [{ kind: 'five_hour', percentUsed, resetsAt: new Date(NOW + 2 * 3_600_000).toISOString() }]
const statusLine = (text: string | null, maxRows = 5) => ({
  plugin: 'usage-forecast', surface: 'terminal', component: 'StatusLine',
  props: { text, isManaged: false, isWorking: false, maxRows, columns: 76 },
} as const)

// Stands in for the engine: answers the usage and records each text it is told to draw.
const engine = (on: On, rateLimits: ReturnType<typeof used>) => {
  const seen = { clock: mock.clock(on, { now: NOW }), rateLimits, drawn: [] as (string | null)[] }
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: seen.rateLimits } }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    seen.drawn.push(e.props.text)
    return $.ui.resolve(e).Text({ children: e.props.text ?? '' })
  })
  return seen
}

test('the usage line goes under the status line already there', async ($, on) => {
  const { drawn } = engine(on, used(75))
  await $.ui.mount(statusLine('mine\nalso mine'))
  expect(drawn).toEqual([`mine\nalso mine\n${LINE}`])
})

test('without a status line the usage line is drawn alone', async ($, on) => {
  const { drawn } = engine(on, used(75))
  await $.ui.mount(statusLine(null))
  expect(drawn).toEqual([LINE])
})

test('a new measurement redraws the line with the new reading, and passes on', async ($, on) => {
  const seen = engine(on, used(75))
  await $.ui.mount(statusLine('mine'))
  seen.rateLimits = used(80)
  const measured = await $.session.measure({ context: { window: 200_000 }, rateLimits: used(80), changed: ['rateLimits'] })
  await seen.clock.advance(100)
  expect(measured).toEqual({ changed: ['rateLimits'] })
  expect(seen.drawn).toEqual([`mine\n${LINE}`, 'mine\n5h 80% · out in ~45m (resets in 2h)'])
})

test('a minute passing with no new usage updates the line', async ($, on) => {
  const { clock, drawn } = engine(on, used(75))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.ui.mount(statusLine('mine'))
  await clock.advance(60_000)
  await clock.advance(60_000)
  expect(drawn).toEqual([
    `mine\n${LINE}`,
    'mine\n5h 75% · out in ~1h (resets in 1h59m)',
    'mine\n5h 75% · out in ~1h1m (resets in 1h58m)',
  ])
})

test('with nothing to show the status line is left as it was', async ($, on) => {
  const { drawn } = engine(on, [])
  await $.ui.mount(statusLine('mine'))
  expect(drawn).toEqual(['mine'])
})

test('with no row to spare the status line keeps all of its rows', async ($, on) => {
  const { drawn } = engine(on, used(75))
  await $.ui.mount(statusLine('mine\nalso mine', 2))
  expect(drawn).toEqual(['mine\nalso mine'])
})
