import type { AgentInfo } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import { drawOffice } from '../hooks/domain/office'

const PANE = {
  plugin: 'agent-office',
  component: 'Pane',
  requestId: 'agent-office',
  props: {
    title: 'Agent office',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

// Only the fields the adapter reads; the engine fills the rest.
const agent = (status: string) =>
  ({ id: 'a1', type: 'Explore', description: 'find files', status, name: 'Ada' }) as AgentInfo

test('/office opens the pane', async ($, on) => {
  mock.clock(on)
  const opened: string[] = []
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', (_, e) => { opened.push(e.id); return { value: { isPlaced: true } } })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'office', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })

  expect(opened).toEqual(['agent-office'])
})

test('the pane draws a picture and a legend line for a running agent, on every surface', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [agent('running')] }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(500)

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })

    expect(await ui.find({ type: 'Image' })).toBeDefined()
    expect((await ui.find({ type: 'Text', text: /1 Ada · find files/ }))?.text).toContain('Ada')
    expect(await ui.find({ type: 'Text', text: /No agents at work/ })).toBeUndefined()
    await ui.unmount()
  }
})

test('with no agents the pane says so, under the empty office', async ($, on) => {
  on('agent.list', () => ({ value: [] }))

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  expect(await ui.find({ type: 'Image' })).toBeDefined()
  expect((await ui.find({ type: 'Text', text: /No agents at work/ }))?.text).toBe('No agents at work.')
  await ui.unmount()
})

test('an empty, unchanged office writes no state', async ($, on) => {
  const clock = mock.clock(on)
  let writes = 0
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [] }))
  on('state.set', (_, e, next) => { writes++; return next(e) })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(2000)

  expect(writes).toBe(0)
})

test('opening follows an agent spawn', async ($, on) => {
  const opened: string[] = []
  on('ui.open', (_, e) => { opened.push(e.id); return { value: { isPlaced: true } } })
  on('agent.spawn', () => ({ model: 'm', agentId: 'a1' }))

  await $.agent.spawn({
    tool_use_id: 't1', prompt: 'y', description: 'x', subagentType: 'Explore',
    provider: { plugin: 'other', tier: 'user' }, parentModel: 'm', background: true, fork: false,
  })

  expect(opened).toEqual(['agent-office'])
})

test('each tick advances the frame: a working agent is drawn anew, sized to the pane', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [agent('running')] }))
  const image = async () => {
    const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
    const props = (await ui.find({ type: 'Image' }))?.props
    await ui.unmount()
    return props
  }

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(500)
  const first = await image()
  await clock.advance(500)
  const second = await image()

  // 40 columns over a 128x32 office, cells ~1:2: round(40 * 32 / 128 / 2) = 5 rows
  expect([first?.columns, first?.rows]).toEqual([40, 5])
  expect(JSON.stringify(second?.source) === JSON.stringify(first?.source)).toBe(false)
})

test('a mod loaded mid-session keeps the office refreshing: no session.start, the pane starts the timer', async ($, on) => {
  const clock = mock.clock(on)
  on('agent.list', () => ({ value: [agent('running')] }))

  await (await $.ui.mount({ ...PANE, surface: 'terminal' })).unmount()
  await clock.advance(500)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /1 Ada · find files/ }))?.text).toContain('Ada')
  await ui.unmount()
})

test('a denied spawn started nothing, so the pane stays closed', async ($, on) => {
  const opened: string[] = []
  on('ui.open', (_, e) => { opened.push(e.id); return { value: { isPlaced: true } } })
  on('agent.spawn', () => ({ deny: 'no' }))

  const result = await $.agent.spawn({
    tool_use_id: 't1', prompt: 'y', description: 'x', subagentType: 'Explore',
    provider: { plugin: 'other', tier: 'user' }, parentModel: 'm', background: true, fork: false,
  })

  expect(result.deny).toBe('no')
  expect(opened).toEqual([])
})

test('working at a desk for 2 minutes earns it a desk item', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [agent('running')] }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(120_000)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const source = (await ui.find({ type: 'Image' }))?.props.source as { rgba: string } | undefined
  await ui.unmount()

  const desks = [{ id: 'a1', label: 'Ada', task: 'find files', activity: 'working' as const }, null, null, null]
  const frame = 120_000 / 500 // ticks in 2 min at TICK_MS; only frame % 2 matters
  const picture = (tenure: number[]) => (drawOffice(desks, frame, tenure).rgba as Uint8Array & { toBase64(): string }).toBase64()
  expect(source?.rgba).toBe(picture([120_000, 0, 0, 0]))
  expect(source?.rgba === picture([])).toBe(false)
})
