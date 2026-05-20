import { describe, expect, it } from 'vitest'
import { formatMonthRange } from './utils'

describe('formatMonthRange', () => {
  it('returns may-to-june range when both months are mentioned', () => {
    expect(formatMonthRange('展示 5 月到 6 月的 bug 列表')).toEqual({
      start: '2026-05-01',
      end: '2026-06-30',
    })
  })

  it('returns may range when only may is mentioned', () => {
    expect(formatMonthRange('看一下 5 月的 bug')).toEqual({
      start: '2026-05-01',
      end: '2026-05-31',
    })
  })
})
