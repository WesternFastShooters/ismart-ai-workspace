import { describe, expect, it } from 'vitest'
import { normalizeClientEnvValue } from './llmRuntime'

describe('normalizeClientEnvValue', () => {
  it('returns plain values as-is', () => {
    expect(normalizeClientEnvValue('hybrid')).toBe('hybrid')
    expect(normalizeClientEnvValue('https://api.deepseek.com')).toBe('https://api.deepseek.com')
  })

  it('unwraps double-encoded quoted strings from client define injection', () => {
    expect(normalizeClientEnvValue('"mock"')).toBe('mock')
    expect(normalizeClientEnvValue('""')).toBe('')
    expect(normalizeClientEnvValue('"https://api.deepseek.com"')).toBe('https://api.deepseek.com')
  })

  it('trims whitespace and handles single-quoted fallbacks', () => {
    expect(normalizeClientEnvValue('  "deepseek-v4-flash"  ')).toBe('deepseek-v4-flash')
    expect(normalizeClientEnvValue("'hybrid'")).toBe('hybrid')
  })
})
