import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register } from 'claude-code'

import type { Office } from '../types'
import { toWorker } from './domain/worker'
import type { Worker } from './domain/worker'
import { arrange, MIN_DESKS } from './domain/seating'
import { drawOffice } from './domain/office'
import { accrue } from './domain/tenure'
import { legend } from './domain/legend'

const PANE = 'agent-office'
const TITLE = 'Agent office'
const TICK_MS = 500

// Change the tag when the office's fields change.
const office = atom(
  { plugin: 'agent-office', key: 'office' } as const,
  { desks: Array(MIN_DESKS).fill(null), frame: 0, tenure: [] } as Office,
  { shape: 'office-2' },
)

const hex = (rgb: number) => `#${rgb.toString(16).padStart(6, '0')}`

// One timer per environment: a reload runs `register` again in a fresh one.
let isTicking = false

function startTicking($: EngineInterface) {
  if (isTicking) return
  isTicking = true
  $.clock.every(TICK_MS, async () => {
    const workers = (await $.agent.list())
      .map((a: AgentInfo) => toWorker({ id: a.id, type: a.type, description: a.description, status: a.status, name: a.name }))
      .filter((w: Worker | undefined): w is Worker => w !== undefined)
    const prev = await read($, office)
    const desks = arrange(prev.desks, workers)
    const isChanged = desks.length !== prev.desks.length || desks.some((d, i) => d !== prev.desks[i])
    if (workers.length > 0 || isChanged) await update($, office, () => ({ desks, frame: prev.frame + 1, tenure: accrue(prev.tenure, desks, TICK_MS) }))
  })
}

export const register: Register = on => {
  isTicking = false

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'office', description: 'Show the active agents in a pixel-art office' })

    startTicking($)

    return next(e)
  })

  on('command.run', { command: 'office' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })

    return { text: 'Agent office opened.' }
  })

  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)
    if (spawned.deny) return spawned
    startTicking($)
    await $.ui.open({ id: PANE, title: TITLE })

    return spawned
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    startTicking($)
    const { Box, Text, Image } = $.ui.resolve(e)
    const { desks, frame, tenure } = await read($, office)
    const canvas = drawOffice(desks, frame, tenure)
    const columns = Math.min(255, Math.max(1, e.props.bodyColumns))
    const rows = Math.min(255, Math.max(1, Math.round((columns * canvas.height) / canvas.width / 2)))

    return (
      <Box flexDirection="column">
        <Image
          source={{ rgba: (canvas.rgba as Uint8Array & { toBase64(): string }).toBase64(), width: canvas.width, height: canvas.height }}
          columns={columns}
          rows={rows}
          alt="Office"
        />
        {legend(desks).map(line => (
          <Text color={hex(line.color)}>{line.text}</Text>
        ))}
        {desks.every(d => d === null) && <Text dimColor>No agents at work.</Text>}
      </Box>
    )
  })
}
