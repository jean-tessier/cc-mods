import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register } from 'claude-code'

import type { Office } from '../types'
import { toWorker } from './domain/worker'
import type { Worker } from './domain/worker'
import { Asks } from './domain/asks'
import { arrange, MIN_DESKS } from './domain/seating'
import { drawScene, sceneSize } from './domain/scene'
import { dayOfYear, minuteOfDay } from './domain/clock'
import { sunTimes } from './domain/season'
import { accrue, mergeTenure, parseTenure } from './domain/tenure'
import { legend, summary } from './domain/legend'
import { changeChance, tickDecor } from './domain/redecor'
import { fitAbovePrompt, fitPicture, pictureSource } from './domain/picture'
import { repoSettings } from './domain/settings'
import { svgSource } from './domain/svg'

const PANE = 'agent-office'
const TITLE = 'Agent office'
const TICK_MS = 500
const FLUSH_MS = 60_000
const SVG_SCALE = 4 // CSS px a pixel; the slot clamps the width, the height follows

// Change the tag when the office's fields change.
const office = atom(
  { plugin: 'agent-office', key: 'office' } as const,
  { desks: Array(MIN_DESKS).fill(null), frame: 0, tenure: [], decor: [] } as Office,
  { shape: 'office-6' },
)

// R11: the id of the session in which the person closed the pane. A new session has another id, so the hold never outlives its own.
const closedIn = atom({ plugin: 'agent-office', key: 'closedIn' } as const, '')

const hex = (rgb: number) => `#${rgb.toString(16).padStart(6, '0')}`

// One timer per environment: a reload runs `register` again in a fresh one.
let isTicking = false
let storeKey: string | undefined // read once per load: a /cd mid-session does not move this office's tenure until the mod reloads
let flushed = '[]'
let asks = new Asks() // R33
let chance = 0 // R28, R29: set at load from the options, then at session start from the repo file

const keyOf = async ($: EngineInterface) => (storeKey ??= `tenure-1:${await $.session.root()}`)

async function loadTenure($: EngineInterface) {
  try {
    const stored = parseTenure(await $.store.get(await keyOf($)))
    await update($, office, o => ({ ...o, tenure: mergeTenure(o.tenure, stored) }))
  } catch {} // an unreadable store means no history; the office runs on
}

async function flushTenure($: EngineInterface) {
  try {
    const { tenure } = await read($, office)
    const json = JSON.stringify(tenure)
    if (json === flushed) return
    const key = await keyOf($)
    const held = await $.store.get(key, { isVersioned: true })
    const { isSet } = await $.store.set(key, mergeTenure(parseTenure(held.value), tenure), { ifVersion: held.version })
    if (isSet) flushed = json
  } catch {} // a missed version or a refused write retries at the next flush
}

function startTicking($: EngineInterface) {
  if (isTicking) return
  isTicking = true
  $.clock.every(TICK_MS, async () => {
    const workers = (await $.agent.list())
      .map((a: AgentInfo) => toWorker({ id: a.id, type: a.type, description: a.description, status: a.status, name: a.name }, asks.toolOf(a.id)))
      .filter((w: Worker | undefined): w is Worker => w !== undefined)
    const prev = await read($, office)
    const desks = arrange(prev.desks, workers)
    // R12: every tick advances the frame; the pane redraws and reads the clock for its sky (R20)
    await update($, office, () => ({
      desks, frame: prev.frame + 1, tenure: accrue(prev.tenure, desks, TICK_MS),
      decor: tickDecor(prev.decor, desks.length, chance, Math.random), // R27: session-only, never stored
    }))
  })
  $.clock.every(FLUSH_MS, () => flushTenure($))
}

export const register: Register = (on, { latitude, redecorateEvery, autoOpen }) => {
  chance = changeChance(redecorateEvery) // R28
  isTicking = false
  storeKey = undefined
  flushed = '[]'
  asks = new Asks()

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'office', description: 'Show the active agents in a pixel-art office' })

    await loadTenure($)
    let raw: unknown
    try {
      raw = JSON.parse(await $.fs.read(`${await $.session.root()}/.claude/agent-office.json`))
    } catch {} // R29: a missing, unreadable or malformed repo file is ignored
    chance = changeChance({ redecorateEvery, ...repoSettings(raw) }.redecorateEvery)
    startTicking($)

    return next(e)
  })

  on('command.run', { command: 'office' }, async $ => {
    await update($, closedIn, () => '')
    await $.ui.open({ id: PANE, title: TITLE })

    return { text: 'Agent office opened.' }
  })

  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)
    if (spawned.deny) return spawned
    startTicking($)
    if (autoOpen === false) return spawned // R34
    const held = await read($, closedIn)
    if (held === '' || held !== await $.session.id()) await $.ui.open({ id: PANE, title: TITLE })

    return spawned
  })

  on('ui.close', { id: PANE }, async ($, e, next) => {
    const closed = await next(e)
    // Another mod may have refused the close: only a pane that is gone was closed.
    if (e.origin.kind === 'person' && !(await $.ui.panes()).some(p => p.id === PANE)) {
      const id = await $.session.id()
      await update($, closedIn, () => id)
    }

    return closed
  })

  // R33: recorded before `next`, as the prompt can be up while a hook still decides
  on('classic.PermissionRequest', async (_, e, next) => {
    if (e.agent_id === undefined) return next(e)
    const settle = asks.open(e.agent_id, e.tool_name, e.tool_input)
    const result = await next(e)
    settle(result.decision !== undefined)

    return result
  })

  on('session.state', (_, e, next) => {
    asks.prompting(e.waitingFor === 'permission prompt')

    return next(e)
  })

  on('classic.PostToolUse', (_, e, next) => {
    if (e.agent_id !== undefined) asks.finish(e.agent_id, e.tool_name, e.tool_input)

    return next(e)
  })

  on('classic.PostToolUseFailure', (_, e, next) => {
    if (e.agent_id !== undefined) asks.finish(e.agent_id, e.tool_name, e.tool_input)

    return next(e)
  })

  on('turn.complete', (_, e, next) => {
    if (e.agentId !== undefined) asks.leave(e.agentId)

    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    startTicking($)
    const elements = $.ui.resolve(e)
    const { Box, Text, Image } = elements
    const { desks, frame, tenure, decor } = await read($, office)
    const alt = summary(desks) // R32
    const named = legend(desks)
    const { width, height } = sceneSize(desks.length)
    const isAbovePrompt = e.surface === 'terminal' && e.props.placement === 'inline'
    const fit = isAbovePrompt
      ? fitAbovePrompt(e.props.bodyColumns, e.props.scroll.bodyRows - (named.length || 1), width, height)
      : fitPicture(e.props.bodyColumns, width, height)
    const wrap = isAbovePrompt && fit ? 'truncate-end' : 'wrap' // R13: one row a line, as counted
    const lines = named.length
      ? named.map(line => <Text color={hex(line.color)} wrap={wrap}>{line.text}</Text>)
      : <Text dimColor wrap={wrap}>Agents appear here when they start.</Text>
    if (!fit) return <Box flexDirection="column"><Text>{alt}</Text>{lines}</Box>

    const now = await $.clock.now()
    const offset = new Date(now).getTimezoneOffset() // read per draw, so DST is followed
    const sun = typeof latitude === 'number' ? sunTimes(latitude, dayOfYear(now, offset)) : undefined // R25: unset keeps 06:00 to 18:00
    const canvas = drawScene(desks, frame, tenure, minuteOfDay(now, offset), sun, decor)
    // R31: VS Code and mobile draw an Image's alt only; they take an Svg
    const svg = (e.surface === 'vscode' || e.surface === 'mobile') ? svgSource(canvas, SVG_SCALE) : undefined

    return (
      <Box flexDirection="column">
        {isAbovePrompt && lines}
        {svg && 'Svg' in elements ? (
          <elements.Svg source={svg} alt={alt} />
        ) : (
          <Image
            source={pictureSource(canvas)}
            columns={fit.columns}
            rows={fit.rows}
            alt={alt}
          />
        )}
        {!isAbovePrompt && lines}
      </Box>
    )
  })
}
