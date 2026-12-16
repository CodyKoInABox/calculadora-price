import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { HOME_PAGE, NOT_FOUND_PAGE, SEO_PAGES } from './pages'
import { pageContent } from './content'
import { jsonLdScript, structuredData } from './structuredData'
import { ogImageFile, ogImageUrl } from './og'
import { renderHead } from './render'

const byType = (data, type) => data['@graph'].filter(node => node['@type'] === type)

describe('structured data', () => {
  it('describes the free web app without ratings or reviews', () => {
    const data = structuredData(HOME_PAGE, pageContent(''))
    const [app] = byType(data, 'WebApplication')
    expect(app.offers).toEqual({ '@type': 'Offer', price: '0', priceCurrency: 'BRL' })
    expect(app.isAccessibleForFree).toBe(true)
    expect(JSON.stringify(data)).not.toMatch(/aggregateRating|review/i)
    expect(byType(data, 'BreadcrumbList')).toHaveLength(0)
  })

  it('adds breadcrumb and FAQ matching the visible text on inner pages', () => {
    const page = SEO_PAGES.find(item => item.slug === 'tabela-price')
    const content = pageContent(page.slug)
    const data = structuredData(page, content)
    const [crumbs] = byType(data, 'BreadcrumbList')
    expect(crumbs.itemListElement.map(item => item.item)).toEqual(['https://codykoinabox.github.io/calculadora-price/', 'https://codykoinabox.github.io/calculadora-price/tabela-price/'])
    const [faq] = byType(data, 'FAQPage')
    expect(faq.mainEntity.map(q => q.name)).toEqual(content.faq.map(item => item.q))
    expect(faq.mainEntity[0].acceptedAnswer.text).toBe(content.faq[0].a)
  })

  it('has a HowTo only on the installment curve page', () => {
    const withHowTo = SEO_PAGES.filter(page => byType(structuredData(page, pageContent(page.slug)), 'HowTo').length)
    expect(withHowTo.map(page => page.slug)).toEqual(['calculadora-curva-de-parcelas'])
  })

  it('escapes < inside the script tag', () => {
    expect(jsonLdScript({ a: '</script>' })).toBe('<script type="application/ld+json">{"a":"\\u003c/script>"}</script>')
  })

  it('points og:image and twitter:image to an existing 1200x630 image for every page', () => {
    for (const page of SEO_PAGES) {
      expect(existsSync('public/' + ogImageFile(page)), page.slug).toBe(true)
      const head = renderHead(page)
      expect(head).toContain('<meta property="og:image" content="' + ogImageUrl(page) + '" />')
      expect(head).toContain('<meta name="twitter:card" content="summary_large_image" />')
      expect(head).toContain('application/ld+json')
    }
    expect(renderHead(NOT_FOUND_PAGE)).not.toContain('application/ld+json')
  })
})
