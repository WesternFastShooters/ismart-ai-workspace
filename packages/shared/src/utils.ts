import { nanoid } from 'nanoid'

export const nowIso = () => new Date().toISOString()

export const makeId = (prefix: string) => `${prefix}_${nanoid(8)}`

export const formatMonthRange = (input: string) => {
  const hasMay = /5\s*月/.test(input)
  const hasJune = /6\s*月/.test(input)

  if (hasMay && hasJune) {
    return { start: '2026-05-01', end: '2026-06-30' }
  }

  if (hasMay) {
    return { start: '2026-05-01', end: '2026-05-31' }
  }

  if (hasJune) {
    return { start: '2026-06-01', end: '2026-06-30' }
  }

  return { start: '2026-05-01', end: '2026-06-30' }
}
