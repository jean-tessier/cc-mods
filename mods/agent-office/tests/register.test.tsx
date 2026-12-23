import type { AgentInfo, PluginOptions } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { drawOffice } from '../hooks/domain/office'
import { drawScene } from '../hooks/domain/scene'
import { svgSource } from '../hooks/domain/svg'
import { minuteOfDay } from '../hooks/domain/clock'
import { CUBICLE, DESKS_PER_ROW, MIN_DESKS, officeHeight } from '../hooks/domain/seating'
import { EARN_MS } from '../hooks/domain/tenure'
import { drawWindow, WINDOW_H } from '../hooks/domain/window'
import { COLOURS } from '../hooks/domain/sprites'
import { decodePng } from './decodePng'
import { register } from '../hooks/register'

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

// The pixels of the pane's Image, decoded from the PNG it was handed (R30).
const pixels = (image: { props: { source?: unknown } } | undefined) => {
  const { png } = image?.props.source as { png: string }
  const { rgba, width, height } = decodePng((Uint8Array as unknown as { fromBase64(s: string): Uint8Array }).fromBase64(png))
  return { rgba: (rgba as Uint8Array & { toBase64(): string }).toBase64(), width, height }
}

const localMinute = (ms: number) => minuteOfDay(ms, new Date(ms).getTimezoneOffset())

// Only the fields the adapter reads; the engine fills the rest.
const agent = (status: string) =>
  ({ id: 'a1', type: 'Explore', description: 'find files', status, name: 'Ada' }) as AgentInfo

const SPAWN = {
  tool_use_id: 't1', prompt: 'y', description: 'x', subagentType: 'Explore',
  provider: { plugin: 'other', tier: 'user' }, parentModel: 'm', background: true, fork: false,
} as const

test('/office opens the pane', async ($, on) => {
  mock.clock(on)
  const opened: unknown[] = []
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', (_, e) => { opened.push({ id: e.id, title: e.title }); return { value: { isPlaced: true } } })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'office', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })

  expect(opened).toEqual([{ id: 'agent-office', title: 'Agent office' }])
})

test('the pane draws a picture and a legend line for a running agent, on terminal and desktop', async ($, on) => {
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
    const line = await ui.find({ type: 'Text', text: /1 Ada · working · find files/ })
    expect(line?.text).toContain('Ada')
    expect(line?.props.color).toBe('#e53935')
    expect(await ui.find({ type: 'Text', text: /Agents appear here/ })).toBeUndefined()
    await ui.unmount()
  }
})

test('R31 where Image draws only its alt, the pane draws the scene as an Svg', async ($, on) => {
  const clock = mock.clock(on)
  on('agent.list', () => ({ value: [] }))

  for (const surface of ['vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    const svg = await ui.find({ type: 'Svg' })
    expect(await ui.find({ type: 'Image' })).toBeUndefined()
    expect(svg?.props.source).toBe(svgSource(drawScene(EMPTY, 0, [], localMinute(clock.now())), 4))
    expect(await ui.find({ type: 'Text', text: /Agents appear here/ })).toBeDefined()
    await ui.unmount()
  }
})

test('R32 Image and Svg carry the summary as alt', async ($, on) => {
  const clock = mock.clock(on)
  let agents: AgentInfo[] = []
  on('command.register', () => ({ value: { command: 'office' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: agents }))
  const alts = async () => {
    const found: unknown[] = []
    for (const [surface, type] of [['terminal', 'Image'], ['vscode', 'Svg']] as const) {
      const ui = await $.ui.mount({ ...PANE, surface })
      found.push((await ui.find({ type }))?.props.alt)
      await ui.unmount()
    }
    return found
  }

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(await alts()).toEqual(['Office: no agents at work', 'Office: no agents at work'])
  agents = [agent('running'), { ...agent('idle'), id: 'a2' }]
  await clock.advance(500)
  expect(await alts()).toEqual(['Office: 2 agents, 1 working, 1 idle', 'Office: 2 agents, 1 working, 1 idle'])
})

test('R31 an office too big for an Svg falls back to the Image on vscode', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'office' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: Array.from({ length: 32 }, (_, i) => ({ ...agent('running'), id: `a${i}` })) }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(500)
  const ui = await $.ui.mount({ ...PANE, surface: 'vscode' })

  expect(await ui.find({ type: 'Text', text: /32 Ada/ })).toBeDefined() // the 32 are seated
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  expect(await ui.find({ type: 'Image' })).toBeDefined()
  await ui.unmount()
})

test('R30 the pane hands its Image a PNG of the scene', async ($, on) => {
  const clock = mock.clock(on)
  on('agent.list', () => ({ value: [] }))

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const image = await ui.find({ type: 'Image' })
  await ui.unmount()

  expect(Object.keys(image?.props.source as object)).toEqual(['png'])
  const scene = drawScene(EMPTY, 0, [], localMinute(clock.now()))
  expect(pixels(image)).toEqual({ rgba: (scene.rgba as Uint8Array & { toBase64(): string }).toBase64(), width: scene.width, height: scene.height })
})

test('with no agents the pane says they will appear here, under the empty office', async ($, on) => {
  mock.clock(on) // the pane reads the time for the window (R20)
  on('agent.list', () => ({ value: [] }))

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  expect(await ui.find({ type: 'Image' })).toBeDefined()
  const line = await ui.find({ type: 'Text', text: /Agents appear here/ })
  expect(line?.text).toBe('Agents appear here when they start.')
  expect(line?.props.dimColor).toBe(true)
  await ui.unmount()
})

// The pane above the terminal's prompt, `bodyRows` tall at most, with `count` agents at work: its elements, top to bottom.
async function abovePrompt($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], bodyRows: number, count: number) {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'office' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: Array.from({ length: count }, (_, i) => ({ ...agent('running'), id: `a${i}` })) }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.advance(500)
  const props = { ...PANE.props, placement: 'inline', bodyColumns: 216, scroll: { offset: 0, bodyRows } } as const
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal', props })
  const image = await ui.find({ type: 'Image' })
  const lines = await ui.findAll({ type: 'Text' })
  const order = (await ui.find({ type: 'Box' }))?.children.map(child => (child as { type: string }).type)
  await ui.unmount()
  return { image: image?.props, text: lines.map(line => line.text), wraps: lines.map(line => line.props.wrap), order }
}

test('R13 above the prompt with 13 rows the pane shows the summary and legend, and no picture', async ($, on) => {
  const { image, text } = await abovePrompt($, on, 13, 1)
  expect(image).toBeUndefined()
  expect(text).toEqual(['Office: 1 agent, 1 working', '1 Ada · working · find files'])
})

test('R13 above the prompt with 11 rows an empty office shows its summary and no picture', async ($, on) => {
  const { image, text } = await abovePrompt($, on, 11, 0)
  expect(image).toBeUndefined()
  expect(text).toEqual(['Office: no agents at work', 'Agents appear here when they start.'])
})

test('R13 above the prompt with 21 rows the legend comes before a picture that fits with it', async ($, on) => {
  const { image, text, wraps, order } = await abovePrompt($, on, 21, 1)
  expect([image?.columns, image?.rows, image?.alt]).toEqual([42, 20, 'Office: 1 agent, 1 working'])
  expect(text).toEqual(['1 Ada · working · find files'])
  expect(wraps).toEqual(['truncate-end']) // a wrapped line would push the picture's foot out
  expect(order).toEqual(['Text', 'Image'])
})

test('R13 above the prompt with 21 rows an empty office keeps its picture, under the empty-office line', async ($, on) => {
  const { image, text } = await abovePrompt($, on, 21, 0)
  expect(image?.rows).toBe(20)
  expect(text).toEqual(['Agents appear here when they start.'])
})

test('R13 above the prompt with 21 rows a fifth agent still leaves room for the picture', async ($, on) => {
  const { image } = await abovePrompt($, on, 21, 5)
  expect(image?.rows).toBe(16)
})

test('R13 above the prompt with 21 rows a sixth agent pushes the picture out', async ($, on) => {
  const { image, text } = await abovePrompt($, on, 21, 6)
  expect(image).toBeUndefined()
  expect(text.length).toBe(7) // the summary and six legend lines
})

test('R13 docked, the picture stays above the legend', async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'office' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [agent('running')] }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.advance(500)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  expect(await ui.find({ type: 'Image' })).toBeDefined()
  expect((await ui.findAll({ type: 'Text' })).map(line => line.text)).toEqual(['1 Ada · working · find files'])
  expect((await ui.find({ type: 'Box' }))?.children.map(child => (child as { type: string }).type)).toEqual(['Image', 'Text'])
  await ui.unmount()
})

test('R13 outside the terminal an inline pane keeps the picture', async ($, on) => {
  mock.clock(on)
  on('agent.list', () => ({ value: [] }))

  for (const [surface, type] of [['desktop', 'Image'], ['vscode', 'Svg'], ['mobile', 'Svg']] as const) {
    const ui = await $.ui.mount({ ...PANE, surface, props: { ...PANE.props, placement: 'inline', scroll: { offset: 0, bodyRows: 11 } } })
    expect(await ui.find({ type })).toBeDefined()
    await ui.unmount()
  }
})

test('R12, R26 an idle office advances the frame every tick, for the snoring cat, and earns no tenure', async ($, on) => {
  const clock = mock.clock(on)
  const writes: { frame: number; tenure: readonly number[] }[] = []
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [agent('idle')] }))
  on('state.set', (_, e, next) => { writes.push((e.value as { value: (typeof writes)[number] }).value); return next(e) })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(60_000)

  expect(writes.map(w => w.frame)).toEqual(Array.from({ length: 120 }, (_, i) => i + 1))
  expect(writes.every(w => w.tenure.length === 0)).toBe(true)
})

for (const options of [{}, { autoOpen: true }] as PluginOptions[]) {
  test(`opening follows an agent spawn: ${JSON.stringify(options)}`, { options }, async ($, on) => {
    const opened: string[] = []
    on('ui.open', (_, e) => { opened.push(e.id); return { value: { isPlaced: true } } })
    on('agent.spawn', () => ({ model: 'm', agentId: 'a1' }))

    await $.agent.spawn(SPAWN)

    expect(opened).toEqual(['agent-office'])
  })
}

test('R34 with autoOpen false a spawn does not open the pane, and /office does', { options: { autoOpen: false } }, async ($, on) => {
  const clock = mock.clock(on)
  const opened: string[] = []
  let listed = 0
  on('ui.open', (_, e) => { opened.push(e.id); return { value: { isPlaced: true } } })
  on('agent.spawn', () => ({ model: 'm', agentId: 'a1' }))
  on('agent.list', () => { listed++; return { value: [] } })

  expect((await $.agent.spawn(SPAWN)).agentId).toBe('a1')
  expect(opened).toEqual([])
  await clock.advance(500)
  expect(listed).toBe(1) // the office runs on, unseen

  await $.command.run({ command: 'office', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })
  expect(opened).toEqual(['agent-office'])
  await $.agent.spawn(SPAWN)
  expect(opened).toEqual(['agent-office']) // /office did not turn automatic opening back on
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

  // 40 columns over a 128x120 picture (the window and three rows), cells ~1:2: round(40 * 120 / 128 / 2) = 19 rows
  expect([first?.columns, first?.rows]).toEqual([40, 19])
  expect(JSON.stringify(second?.source) === JSON.stringify(first?.source)).toBe(false)
})

test('R20 the pane draws the window band above the office', async ($, on) => {
  const utcNoon = 20 * 86_400_000 + 12 * 3_600_000
  mock.clock(on, { now: utcNoon + new Date(utcNoon).getTimezoneOffset() * 60_000 }) // local noon
  on('agent.list', () => ({ value: [] }))

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const source = pixels(await ui.find({ type: 'Image' }))
  await ui.unmount()

  expect(source.height).toBe(WINDOW_H + officeHeight(MIN_DESKS))
  expect(source.height).toBe(120) // WINDOW_H + 3 * CUBICLE
  const rgba = (Uint8Array as unknown as { fromBase64(s: string): Uint8Array }).fromBase64(source.rgba)
  const at = (x: number, y: number) => { const i = (y * source.width + x) * 4; return (rgba[i]! << 16) | (rgba[i + 1]! << 8) | rgba[i + 2]! }
  expect(at(64, WINDOW_H / 2)).toBe(COLOURS.daySky)
  expect(rgba.subarray(source.width * WINDOW_H * 4)).toEqual(drawOffice(EMPTY, 0).rgba)
})

// The window band the pane drew at local `hh:mm` on Dec 21 2026, under the test's options.
async function bandAt($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], hh: number, mm = 0) {
  const utc = Date.UTC(2026, 11, 21, hh, mm)
  mock.clock(on, { now: utc + new Date(utc).getTimezoneOffset() * 60_000 })
  on('agent.list', () => ({ value: [] }))
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const source = pixels(await ui.find({ type: 'Image' }))
  await ui.unmount()
  return (Uint8Array as unknown as { fromBase64(s: string): Uint8Array }).fromBase64(source.rgba).subarray(0, source.width * WINDOW_H * 4)
}

const hasSun = (band: Uint8Array) => {
  for (let i = 0; i < band.length; i += 4) if (((band[i]! << 16) | (band[i + 1]! << 8) | band[i + 2]!) === COLOURS.sun) return true
  return false
}

test('R25 with latitude 51.5 on Dec 21 at 08:00 local the window shows night/dawn (no sun), and at the default it shows the day sun', { options: { latitude: 51.5 } }, async ($, on) => {
  expect(hasSun(await bandAt($, on, 8))).toBe(false) // London rises about 08:12 at midwinter
  expect(hasSun(drawWindow(8 * 60).rgba)).toBe(true)
})

for (const [hh, mm] of [[8, 0], [16, 30]] as const) {
  test(`R25 without latitude the window is unchanged: ${hh}:${String(mm).padStart(2, '0')}`, async ($, on) => {
    expect(await bandAt($, on, hh, mm)).toEqual(drawScene(EMPTY, 0, [], hh * 60 + mm).rgba.subarray(0, 128 * WINDOW_H * 4)) // the band carries the napping cat (R18)
  })
}

test('a mod loaded mid-session keeps the office refreshing: no session.start, the pane starts the timer', async ($, on) => {
  const clock = mock.clock(on)
  on('agent.list', () => ({ value: [agent('running')] }))

  await (await $.ui.mount({ ...PANE, surface: 'terminal' })).unmount()
  await clock.advance(500)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /1 Ada · working · find files/ }))?.text).toContain('Ada')
  await ui.unmount()
})

test('a denied spawn started nothing, so the pane stays closed', async ($, on) => {
  const opened: string[] = []
  on('ui.open', (_, e) => { opened.push(e.id); return { value: { isPlaced: true } } })
  on('agent.spawn', () => ({ deny: 'no' }))

  const result = await $.agent.spawn(SPAWN)

  expect(result.deny).toBe('no')
  expect(opened).toEqual([])
})

// R11: the kit's `$` cannot raise a person's `ui.close`, so these run the mod's own hooks over a small engine.
function session() {
  const seen = { up: false, opens: 0, id: 's1', isRefusing: false, tick: undefined as (() => Promise<void>) | undefined, listed: 0 }
  const kept = new Map<string, { value: unknown; version: number }>()
  const $ = {
    state: {
      get: async (ref: { key: string }) => kept.get(ref.key) ?? { value: undefined, version: 0 },
      set: async (ref: { key: string }, value: unknown) => {
        const version = (kept.get(ref.key)?.version ?? 0) + 1
        kept.set(ref.key, { value, version })
        return { isSet: true, version }
      },
    },
    ui: { open: async () => { seen.up = true; seen.opens++; return { isPlaced: true } }, panes: async () => (seen.up ? [{ id: 'agent-office' }] : []) },
    session: { id: async () => seen.id },
    clock: { every: (ms: number, tick: () => Promise<void>) => { if (ms === 500) seen.tick = tick } },
    agent: { list: async () => { seen.listed++; return [] } },
  }
  type Hook = (...args: unknown[]) => Promise<unknown>
  const hooks = new Map<string, { id?: string; hook: Hook }>()
  register(((event: string, ...rest: unknown[]) => { hooks.set(event, { ...(rest.length > 1 ? rest[0] as object : {}), hook: rest.at(-1) as Hook }) }) as never, {} as never)
  const fire = async (event: string, e: { id?: string }, next: () => unknown) => {
    const on = hooks.get(event)
    return on && (on.id ?? e.id) === e.id ? on.hook($, e, next) : next()
  }

  return {
    seen,
    spawn: () => fire('agent.spawn', {}, async () => ({ model: 'm', agentId: 'a1' })),
    office: () => fire('command.run', {}, () => undefined),
    close: (kind: 'person' | 'unload', id = 'agent-office') =>
      fire('ui.close', { id, origin: { kind } } as { id: string }, async () => { seen.up = seen.isRefusing }),
  }
}

test('R11 after the person closes the pane a spawn does not open it', async () => {
  const { seen, spawn, close } = session()
  await close('person')

  expect(await spawn()).toEqual({ model: 'm', agentId: 'a1' })
  expect(seen.opens).toBe(0)
  await seen.tick?.()
  expect(seen.listed).toBe(1) // the office runs on, unseen
})

test('R11 /office reopens it, and later spawns open it again', async () => {
  const { seen, spawn, office, close } = session()
  await close('person')
  await spawn()
  expect(seen.opens).toBe(0)

  await office()
  expect(seen.opens).toBe(1)
  await spawn()
  expect(seen.opens).toBe(2)
})

test('R11 a close by unload does not hold it', async () => {
  const { seen, spawn, close } = session()
  await close('unload')
  await spawn()
  expect(seen.opens).toBe(1)
})

test('R11 closing another mod\'s pane does not hold it', async () => {
  const { seen, spawn, close } = session()
  await close('person', 'other')
  await spawn()
  expect(seen.opens).toBe(1)
})

test('R11 a close another mod refused does not hold it', async () => {
  const { seen, spawn, close } = session()
  await spawn()
  seen.isRefusing = true
  await close('person')
  await spawn()
  expect(seen.opens).toBe(2)
})

test('R11 the hold ends with its session', async () => {
  const { seen, spawn, close } = session()
  await close('person')
  await spawn()
  expect(seen.opens).toBe(0)
  seen.id = 's2' // as after /clear: the same process, a new session
  await spawn()
  expect(seen.opens).toBe(1)
})

test('working at a desk for 2 minutes earns it a desk item', { options: { redecorateEvery: 0 } }, async ($, on) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [agent('running')] }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(120_000)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const source = pixels(await ui.find({ type: 'Image' }))
  await ui.unmount()

  const desks = [{ id: 'a1', label: 'Ada', task: 'find files', activity: 'working' as const }, ...Array(MIN_DESKS - 1).fill(null)]
  const frame = 120_000 / 500 // ticks in 2 min at TICK_MS; the exact frame matters, as the cat walks
  const picture = (tenure: number[]) => (drawScene(desks, frame, tenure, localMinute(clock.now())).rgba as Uint8Array & { toBase64(): string }).toBase64()
  expect(source.rgba).toBe(picture([120_000, 0, 0, 0]))
  expect(source.rgba === picture([])).toBe(false)
})

const ROOT = '/projects/a'
const EMPTY = Array(MIN_DESKS).fill(null)
// the mocked clock stands at 0
const picture = (tenure: number[]) => (drawScene(EMPTY, 0, tenure, localMinute(0)).rgba as Uint8Array & { toBase64(): string }).toBase64()
const startIn = async (root: string, ...[$, on]: Parameters<TestBody>) => {
  on('command.register', () => ({ value: { command: 'office' } }))
  on('session.root', () => ({ value: root }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: root, surface: 'desktop', isInteractive: true })
}
const drawn = async ($: Parameters<TestBody>[0]) => {
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const source = pixels(await ui.find({ type: 'Image' }))
  await ui.unmount()
  return source.rgba
}

test('a stored tenure decorates the office after a restart', async ($, on) => {
  mock.clock(on)
  mock.store(on, { [`tenure-1:${ROOT}`]: [1_800_000] })
  on('agent.list', () => ({ value: [] }))

  await startIn(ROOT, $, on)

  expect(await drawn($)).toBe(picture([1_800_000]))
  expect(picture([1_800_000]) === picture([])).toBe(false)
})

test('tenure is stored per project', async ($, on) => {
  mock.clock(on)
  mock.store(on, { 'tenure-1:/projects/a': [120_000], 'tenure-1:/projects/b': [1_800_000] })
  on('agent.list', () => ({ value: [] }))

  await startIn('/projects/b', $, on)

  expect(await drawn($)).toBe(picture([1_800_000]))
})

for (const [who, agents, expected] of [['a working agent', [agent('running')], 2], ['no agent', [], 0], ['an idle agent', [agent('idle')], 0]] as const) {
  test(`tenure is flushed to the store once a minute, and not when unchanged: ${who}`, async ($, on) => {
    const clock = mock.clock(on)
    const writes: unknown[] = []
    on('store.set', { key: `tenure-1:${ROOT}` }, (_, e, next) => { writes.push(e.value); return next(e) })
    mock.store(on)
    on('agent.list', () => ({ value: [...agents] }))

    await startIn(ROOT, $, on)
    await clock.advance(120_000)

    expect(writes.length).toBe(expected)
    // the tick and the flush both fire on the minute: either order is fine
    if (expected) {
      const [[first], [second]] = writes as [[number], [number]]
      expect(second).toBeGreaterThan(first)
    }
  })
}

test('a rejected store write leaves the office drawing', async ($, on) => {
  const clock = mock.clock(on)
  let denied = 0
  on('store.set', { key: `tenure-1:${ROOT}` }, () => { denied++; return { deny: 'store locked' } })
  mock.store(on)
  on('agent.list', () => ({ value: [agent('running')] }))

  await startIn(ROOT, $, on)
  await clock.advance(60_000)
  const before = await drawn($)
  await clock.advance(500)

  expect(denied).toBe(1)
  expect(before === (await drawn($))).toBe(false)
})

test('a flush keeps a higher total another session stored', async ($, on) => {
  const clock = mock.clock(on)
  const writes: unknown[] = []
  on('store.set', { key: `tenure-1:${ROOT}` }, (_, e, next) => { writes.push(e.value); return next(e) })
  on('store.get', { key: `tenure-1:${ROOT}` }, async (_, e, next) => {
    const read = await next(e)
    return e.isVersioned && !read.deny ? { value: [9_000_000], version: read.version } : read
  })
  mock.store(on)
  on('agent.list', () => ({ value: [agent('running')] }))

  await startIn(ROOT, $, on)
  await clock.advance(60_000)

  expect((writes[0] as [number])[0]).toBe(9_000_000)
})

test('a flush that misses its version is retried, conditioned, at the next one', async ($, on) => {
  const clock = mock.clock(on)
  const conditions: unknown[] = []
  on('store.set', { key: `tenure-1:${ROOT}` }, (_, e, next) => {
    conditions.push(e.ifVersion)
    return conditions.length === 1 ? { value: { isSet: false, version: 99 } } : next(e)
  })
  mock.store(on, { [`tenure-1:${ROOT}`]: [1_800_000] })
  on('agent.list', () => ({ value: [] }))

  await startIn(ROOT, $, on)
  await clock.advance(120_000)

  expect(conditions.length).toBe(2)
  expect(conditions.map(c => typeof c)).toEqual(['number', 'number'])
})

const FULL = Array(MIN_DESKS).fill(EARN_MS[2]) // every slot earned: every change shows
const cubicle = (px: Uint8Array, i: number) => {
  const x = (i % DESKS_PER_ROW) * CUBICLE, y = WINDOW_H + Math.floor(i / DESKS_PER_ROW) * CUBICLE
  return Array.from({ length: CUBICLE }, (_, r) => px.subarray(((y + r) * 128 + x) * 4, ((y + r) * 128 + x + CUBICLE) * 4).join()).join()
}

test('R27 with redecorateEvery 1 every cubicle\'s decor changes on the next frame', { options: { redecorateEvery: 1 } }, async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on, { [`tenure-1:${ROOT}`]: FULL })
  on('agent.list', () => ({ value: [] }))

  await startIn(ROOT, $, on)
  await clock.advance(500)
  const rgba = (Uint8Array as unknown as { fromBase64(s: string): Uint8Array }).fromBase64((await drawn($))!)
  const hashed = drawScene(EMPTY, 1, FULL, localMinute(clock.now())).rgba

  for (let i = 0; i < MIN_DESKS; i++) expect(cubicle(rgba, i) === cubicle(hashed, i)).toBe(false)
})

test('R28 with redecorateEvery 0 the office after many frames is the hashed decor', { options: { redecorateEvery: 0 } }, async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on, { [`tenure-1:${ROOT}`]: FULL })
  on('agent.list', () => ({ value: [] }))

  await startIn(ROOT, $, on)
  await clock.advance(30_000)

  expect(await drawn($)).toBe((drawScene(EMPTY, 60, FULL, localMinute(clock.now())).rgba as Uint8Array & { toBase64(): string }).toBase64())
})

const REPO_FILE = `${ROOT}/.claude/agent-office.json`
const repoFile = (on: Parameters<TestBody>[1], text: string | undefined) =>
  on('fs.read', { path: REPO_FILE }, () => text === undefined ? { deny: 'ENOENT' } : { value: text })
const startWith = async ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], text: string | undefined) => {
  const clock = mock.clock(on)
  mock.store(on, { [`tenure-1:${ROOT}`]: FULL })
  on('agent.list', () => ({ value: [] }))
  repoFile(on, text)
  await startIn(ROOT, $, on)
  return clock
}
// after 60 frames, the office still shows the hashed decor: nothing redecorated
const stillHashed = async ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], text: string | undefined) => {
  const clock = await startWith($, on, text)
  await clock.advance(30_000)
  return (await drawn($)) === (drawScene(EMPTY, 60, FULL, localMinute(clock.now())).rgba as Uint8Array & { toBase64(): string }).toBase64()
}

test('R29 a repo file with redecorateEvery 1 overrides the user\'s 0: every cubicle changes on the next frame', { options: { redecorateEvery: 0 } }, async ($, on) => {
  const clock = await startWith($, on, '{"redecorateEvery": 1}')
  await clock.advance(500)
  const rgba = (Uint8Array as unknown as { fromBase64(s: string): Uint8Array }).fromBase64((await drawn($))!)
  const hashed = drawScene(EMPTY, 1, FULL, localMinute(clock.now())).rgba
  for (let i = 0; i < MIN_DESKS; i++) expect(cubicle(rgba, i) === cubicle(hashed, i)).toBe(false)
})

test('R29 a repo file with redecorateEvery 0 overrides the user\'s 1: the office after many frames is the hashed decor', { options: { redecorateEvery: 1 } }, async ($, on) => {
  expect(await stillHashed($, on, '{"redecorateEvery": 0}')).toBe(true)
})

test('R29 with no repo file the user\'s redecorateEvery stands', { options: { redecorateEvery: 0 } }, async ($, on) => {
  expect(await stillHashed($, on, undefined)).toBe(true)
})

for (const text of ['{"redecorateEvery": -3}', '{redecorateEvery: 1', '"just a string"'])
  test(`R29 an invalid repo value or malformed JSON falls back to the user's value: ${text}`, { options: { redecorateEvery: 0 } }, async ($, on) => {
    expect(await stillHashed($, on, text)).toBe(true)
  })

// R33: Ada at work, the pane's first legend line read a tick after each step.
const asking = async ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], decision?: { behavior: 'allow' }) => {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'office' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [agent('running')] }))
  on('session.state', (_, e) => ({ status: e.status }))
  on('turn.complete', () => ({ text: '' }))
  on('classic.PermissionRequest', () => decision ? { decision } : {})
  on('classic.PostToolUse', () => ({}))
  on('classic.PostToolUseFailure', () => ({}))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return {
    ask: (agent_id?: string) => $.classic.PermissionRequest({ tool_name: 'Write', tool_input: { file_path: '/x' }, ...(agent_id && { agent_id }) }),
    prompt: (isUp: boolean) => $.session.state(isUp ? { status: 'waiting', waitingFor: 'permission prompt' } : { status: 'busy' }),
    line: async () => {
      await clock.advance(500)
      const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
      const text = (await ui.find({ type: 'Text', text: /^1 / }))?.text
      await ui.unmount()
      return text
    },
  }
}
const WORKING = '1 Ada · working · find files', BLOCKED = '1 ! Ada · needs you: Write · find files'
const done = { tool_name: 'Write', tool_input: { file_path: '/x' }, tool_use_id: 't1', agent_id: 'a1' }

test('R33 a permission request marks its agent within a tick, and the mark clears when the session stops waiting', async ($, on) => {
  const { ask, prompt, line } = await asking($, on)
  await ask('a1')
  await prompt(true)
  expect(await line()).toBe(BLOCKED)
  await prompt(false)
  expect(await line()).toBe(WORKING)
})

test('R33 waiting on the person for something else marks nobody', async ($, on) => {
  const { ask, line } = await asking($, on)
  await ask('a1')
  await $.session.state({ status: 'waiting', waitingFor: 'input needed' })
  expect(await line()).toBe(WORKING)
})

test('R33 the asked call finishing clears the mark; another call, another tool or another agent does not', async ($, on) => {
  const { ask, prompt, line } = await asking($, on)
  await ask('a1')
  await prompt(true)
  await $.classic.PostToolUse({ ...done, tool_name: 'Read', tool_response: '' })
  await $.classic.PostToolUse({ ...done, tool_input: { file_path: '/y' }, tool_response: '' })
  await $.classic.PostToolUse({ ...done, agent_id: 'a2', tool_response: '' })
  expect(await line()).toBe(BLOCKED)
  await $.classic.PostToolUse({ ...done, tool_response: '' })
  expect(await line()).toBe(WORKING)
})

test('R33 the asked call failing clears the mark', async ($, on) => {
  const { ask, prompt, line } = await asking($, on)
  await ask('a1')
  await prompt(true)
  await $.classic.PostToolUseFailure({ ...done, error: 'no' })
  expect(await line()).toBe(WORKING)
})

test('R33 the agent\'s turn ending clears the mark; the main turn or another agent\'s ending does not', async ($, on) => {
  const { ask, prompt, line } = await asking($, on)
  const end = { answer: '', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as const
  await ask('a1')
  await prompt(true)
  await $.turn.complete(end)
  await $.turn.complete({ ...end, agentId: 'a2' })
  expect(await line()).toBe(BLOCKED)
  await $.turn.complete({ ...end, agentId: 'a1' })
  expect(await line()).toBe(WORKING)
})

test('R33 an ask answered by a hook marks nobody, and its answer passes through', async ($, on) => {
  const { ask, prompt, line } = await asking($, on, { behavior: 'allow' })
  expect(await ask('a1')).toEqual({ decision: { behavior: 'allow' } })
  await prompt(true)
  expect(await line()).toBe(WORKING)
})

test('R33 a main-thread request marks nobody', async ($, on) => {
  const { ask, prompt, line } = await asking($, on)
  await ask()
  await prompt(true)
  expect(await line()).toBe(WORKING)
})

test('R33 an allowed agent is not marked again at the next prompt', async ($, on) => {
  const { ask, prompt, line } = await asking($, on)
  await ask('a1')
  await prompt(true)
  await prompt(false)
  await ask('a2')
  await prompt(true)
  expect(await line()).toBe(WORKING)
})
