import { expect, test } from 'claude-code/testing'
import { repoSettings } from '../hooks/domain/settings'

test('repoSettings keeps a redecorateEvery of 0 or a finite number ≥ 1', () => {
  for (const n of [0, 1, 1.5, 1200]) expect(repoSettings({ redecorateEvery: n })).toEqual({ redecorateEvery: n })
})

test('repoSettings drops a negative, fractional-below-1, NaN or string redecorateEvery', () => {
  for (const n of [-1, 0.5, NaN, Infinity, '1200']) expect(repoSettings({ redecorateEvery: n })).toEqual({})
})

test('repoSettings ignores unknown keys and non-object input', () => {
  expect(repoSettings({ latitude: 10, redecorateEvery: 5 })).toEqual({ redecorateEvery: 5 })
  for (const raw of [undefined, null, 7, 'x', [1]]) expect(repoSettings(raw)).toEqual({})
})
