import { describe, expect, it } from 'vitest'
import { HOME_VIEW, VIEWS, mainViews, moreViews, viewFromHash } from './navigation'

describe('navigation', () => {
  it('keeps the public hashes of existing pages', () => {
    expect(viewFromHash('')).toBe('calculadora')
    expect(viewFromHash('#antecipacao')).toBe('antecipacao')
    expect(viewFromHash('#cobranca')).toBe('cobranca')
    expect(viewFromHash('#taxa')).toBe('taxa')
    expect(viewFromHash('#portabilidade')).toBe('portabilidade')
    expect(viewFromHash('#alugar-ou-comprar')).toBe('alugar')
  })

  it('falls back to the simulator for unknown hashes', () => {
    expect(viewFromHash('#nada')).toBe(HOME_VIEW)
    expect(viewFromHash(undefined)).toBe(HOME_VIEW)
  })

  it('has unique ids and hashes, and every page has a label and description', () => {
    const ids = VIEWS.map(view => view.id)
    const hashes = VIEWS.map(view => view.hash)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(hashes).size).toBe(hashes.length)
    for (const view of VIEWS) {
      expect(view.label.trim()).not.toBe('')
      expect(view.description.trim()).not.toBe('')
      expect(['main', 'more']).toContain(view.group)
      if (view.id !== HOME_VIEW) expect(view.hash).toMatch(/^#[a-z-]+$/)
    }
  })

  it('splits pages into the top tabs and the "Mais ferramentas" menu', () => {
    const views = [...VIEWS, { id: 'x', hash: '#x', label: 'X', description: 'x', group: 'more' }]
    expect(mainViews(views).map(v => v.id)).toEqual(['calculadora', 'taxa', 'antecipacao', 'cobranca'])
    expect(moreViews(views).map(v => v.id)).toEqual(['portabilidade', 'alugar', 'x'])
    expect(viewFromHash('#x', views)).toBe('x')
  })
})
