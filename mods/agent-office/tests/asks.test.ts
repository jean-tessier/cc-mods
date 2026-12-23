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

test('R33 a hook answering an agent\'s second ask leaves its first one open', () => {
  const asks = new Asks()
  asks.open('a1', 'Write')(false)
  asks.prompting(true)
  asks.open('a1', 'Bash')(true)
  expect(asks.toolOf('a1')).toBe('Write')
})

test('R33 an agent with two asks is named for the prompt on screen: the first its hooks let through', () => {
  const asks = new Asks()
  asks.open('a1', 'Write')(false)
  asks.prompting(true)
  asks.open('a1', 'Bash')(false)
  expect(asks.toolOf('a1')).toBe('Write')

  const late = new Asks()
  const settle = late.open('a1', 'Write')
  late.open('a1', 'Bash')(false)
  late.prompting(true)
  settle(false)
  expect(late.toolOf('a1')).toBe('Bash')
})

test('R33 a hook\'s late pass does not reopen an ask already forgotten', () => {
  const asks = new Asks()
  const settle = asks.open('a1', 'Write')
  asks.leave('a1')
  settle(false)
  asks.prompting(true)
  expect(asks.toolOf('a1')).toBeUndefined()
})

test('R33 of two identical calls, one finishing leaves the other\'s ask open', () => {
  const asks = new Asks()
  const input = { url: 'https://example.com/' }
  asks.open('a1', 'WebFetch', input)(false)
  asks.open('a1', 'WebFetch', input)(false)
  asks.prompting(true)
  asks.finish('a1', 'WebFetch', input)
  expect(asks.toolOf('a1')).toBe('WebFetch')
  asks.finish('a1', 'WebFetch', input)
  expect(asks.toolOf('a1')).toBeUndefined()
})
