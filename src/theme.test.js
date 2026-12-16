import { describe, expect, it } from 'vitest'
import { THEME_KEY, nextTheme, readThemePref, resolveTheme, saveThemePref } from './theme'

function memoryStorage() {
  const data = new Map()
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k), data }
}

describe('theme preference', () => {
  it('cycles automático → claro → escuro → automático', () => {
    expect(nextTheme('auto')).toBe('light')
    expect(nextTheme('light')).toBe('dark')
    expect(nextTheme('dark')).toBe('auto')
  })

  it('resolves auto from the system and keeps manual choices', () => {
    expect(resolveTheme('auto', true)).toBe('dark')
    expect(resolveTheme('auto', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('persists manual choices and forgets auto', () => {
    const storage = memoryStorage()
    expect(readThemePref(storage)).toBe('auto')
    saveThemePref(storage, 'dark')
    expect(storage.data.get(THEME_KEY)).toBe('dark')
    expect(readThemePref(storage)).toBe('dark')
    saveThemePref(storage, 'auto')
    expect(storage.data.has(THEME_KEY)).toBe(false)
  })

  it('ignores invalid or unreadable storage', () => {
    expect(readThemePref({ getItem: () => 'roxo' })).toBe('auto')
    expect(readThemePref({ getItem: () => { throw new Error('blocked') } })).toBe('auto')
    expect(() => saveThemePref({ setItem: () => { throw new Error('quota') } }, 'dark')).not.toThrow()
  })
})
