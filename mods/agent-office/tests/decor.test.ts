import { expect, test } from 'claude-code/testing'
import { decorate, DESK_DECOR, FLOOR_DECOR, WALL_DECOR } from '../hooks/domain/decor'

const ids = Array.from({ length: 60 }, (_, i) => `agent-${i}`)

test('R14 the same agent always gets the same decor', () => {
  for (const id of ids) expect(decorate(id)).toEqual(decorate(id))
})

test('R14 decor is drawn from the catalog, and every slot varies across agents', () => {
  const all = ids.map(decorate)
  for (const [slot, catalog] of [['desk', DESK_DECOR], ['wall', WALL_DECOR], ['floor', FLOOR_DECOR]] as const) {
    const seen = new Set(all.map(d => d[slot]))
    for (const item of seen) expect((catalog as readonly string[]).includes(item)).toBe(true)
    expect(seen.size).toBe(catalog.length)
  }
})

test('R14 neighbouring desk keys do not repeat their decor every few desks', () => {
  const desks = Array.from({ length: 8 }, (_, i) => decorate(`desk-${i}`))
  expect(desks[0]).not.toEqual(desks[5])
  expect(new Set(desks.map(d => JSON.stringify(d))).size).toBeGreaterThanOrEqual(6)
})
