import { expect, test } from 'claude-code/testing'
import { Asks } from '../hooks/domain/asks'

test('R33 an ask blocks its agent only while the session waits on a permission prompt', () => {
  const asks = new Asks()
  asks.open('a1', 'Write')
  expect(asks.toolOf('a1')).toBeUndefined()
  asks.prompting(true)
  expect(asks.toolOf('a1')).toBe('Write')
  expect(asks.toolOf('a2')).toBeUndefined()
})

test('R33 while a prompt is up, an ask a hook is still deciding is not taken for it, unless it is the only one', () => {
  const asks = new Asks()
  asks.open('a1', 'Write')
  const settle = asks.open('a2', 'Bash')
  asks.prompting(true)
  expect([asks.toolOf('a1'), asks.toolOf('a2')]).toEqual(['Write', 'Bash'])
  settle(false)
  expect([asks.toolOf('a1'), asks.toolOf('a2')]).toEqual([undefined, 'Bash'])
})

test('R33 an ask a hook was deciding when another prompt closed still blocks once its own opens', () => {
  const asks = new Asks()
  const settle = asks.open('a1', 'Write')
  asks.open('a2', 'Bash')(false)
  asks.prompting(true)
  asks.prompting(false)
  settle(false)
  asks.prompting(true)
  expect([asks.toolOf('a1'), asks.toolOf('a2')]).toEqual(['Write', undefined])
})

test('R33 a late answer to an old ask leaves the agent\'s new one', () => {
  const asks = new Asks()
  const settle = asks.open('a1', 'Write')
  asks.open('a1', 'Bash')(false)
  settle(true)
  asks.prompting(true)
  expect(asks.toolOf('a1')).toBe('Bash')
})
