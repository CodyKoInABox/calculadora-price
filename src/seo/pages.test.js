import { describe, expect, it } from 'vitest'
import { BASE_PATH, HOME_PAGE, NOT_FOUND_PAGE, SEO_PAGES, SITE_URL, pageForView, pageFromPath, pagePath, pageUrl } from './pages'
import { fillTemplate, pageFile, renderHead, renderRobots, renderRoot, renderSitemap } from './render'
import { VIEWS, routeFromLocation, viewPath } from '../navigation'
import { decodeState } from '../urlState'

describe('SEO pages', () => {
  it('has unique slugs, titles, descriptions and h1s', () => {
    for (const key of ['slug', 'title', 'description', 'h1']) {
      const values = SEO_PAGES.map(page => page[key])
      expect(new Set(values).size, key).toBe(values.length)
    }
  })

  it('keeps titles and descriptions within what Google shows', () => {
    for (const page of SEO_PAGES) {
      expect(page.title.length, page.title).toBeLessThanOrEqual(72)
      expect(page.description.length, page.slug).toBeGreaterThanOrEqual(110)
      expect(page.description.length, page.slug).toBeLessThanOrEqual(170)
      expect(page.slug).toMatch(/^[a-z0-9-]*$/)
    }
  })

  it('gives every screen of the app a canonical page', () => {
    for (const view of VIEWS) expect(pageForView(view.id).view).toBe(view.id)
    expect(pageForView('calculadora')).toBe(HOME_PAGE)
    expect(viewPath('taxa')).toBe('/calculadora-price/descobrir-taxa-de-juros/')
  })

  it('builds paths and absolute URLs under the GitHub Pages base', () => {
    expect(SITE_URL).toBe('https://codykoinabox.github.io/calculadora-price/')
    expect(pagePath(HOME_PAGE)).toBe(BASE_PATH)
    const curve = SEO_PAGES.find(page => page.slug === 'calculadora-curva-de-parcelas')
    expect(pageUrl(curve)).toBe('https://codykoinabox.github.io/calculadora-price/calculadora-curva-de-parcelas/')
    expect(pageFile(curve)).toBe('calculadora-curva-de-parcelas/index.html')
    expect(pageFile(HOME_PAGE)).toBe('index.html')
  })

  it('finds the page of a path with or without the trailing slash', () => {
    expect(pageFromPath('/calculadora-price/')).toBe(HOME_PAGE)
    expect(pageFromPath('/calculadora-price')).toBe(HOME_PAGE)
    expect(pageFromPath('/calculadora-price/index.html')).toBe(HOME_PAGE)
    expect(pageFromPath('/calculadora-price/tabela-sac/').slug).toBe('tabela-sac')
    expect(pageFromPath('/calculadora-price/tabela-sac').slug).toBe('tabela-sac')
    expect(pageFromPath('/calculadora-price/tabela-sac/index.html').slug).toBe('tabela-sac')
    expect(pageFromPath('/calculadora-price/nao-existe/')).toBeNull()
    expect(pageFromPath('/outro/')).toBeNull()
  })

  it('opens each simulator page with a preset the URL decoder accepts', () => {
    const expected = {
      'calculadora-curva-de-parcelas': { mode: 'growing' },
      'tabela-sac': { mode: 'sac' },
      'price-ou-sac': { mode: 'compare' },
      'comparar-financiamentos': { mode: 'ab' },
      'quanto-posso-financiar': { direction: 'inverse' },
      'parcelas-intermediarias': { balloonEnabled: true },
      'amortizar-ou-investir': { balloonEnabled: true, extraEffect: 'term' }
    }
    for (const [slug, fields] of Object.entries(expected)) {
      const page = SEO_PAGES.find(item => item.slug === slug)
      expect(decodeState(page.preset), slug).toMatchObject(fields)
    }
    const balloons = decodeState(SEO_PAGES.find(item => item.slug === 'parcelas-intermediarias').preset).balloons
    expect(balloons).toHaveLength(1)
    expect(balloons[0]).toMatchObject({ recurrence: 'every', month: 12, everyN: 12 })
    for (const page of SEO_PAGES.filter(item => item.view !== 'calculadora')) expect(page.preset).toBe('')
  })
})

describe('routeFromLocation', () => {
  it('maps paths to screens', () => {
    expect(routeFromLocation({ pathname: '/calculadora-price/' })).toMatchObject({ page: HOME_PAGE, view: 'calculadora', redirect: null })
    expect(routeFromLocation({ pathname: '/calculadora-price/parcelas-em-atraso/' }).view).toBe('cobranca')
    expect(routeFromLocation({ pathname: '/calculadora-price/price-ou-sac/' }).view).toBe('calculadora')
  })

  it('redirects the old hash addresses to the new paths, keeping the query', () => {
    expect(routeFromLocation({ pathname: '/calculadora-price/', search: '?cp=1000', hash: '#taxa' }).redirect)
      .toBe('/calculadora-price/descobrir-taxa-de-juros/?cp=1000')
    const legacy = { '#antecipacao': 'antecipacao-de-parcelas', '#cobranca': 'parcelas-em-atraso', '#portabilidade': 'portabilidade-de-financiamento', '#alugar-ou-comprar': 'alugar-ou-comprar' }
    for (const [hash, slug] of Object.entries(legacy)) {
      expect(routeFromLocation({ pathname: '/calculadora-price/', hash }).redirect).toBe('/calculadora-price/' + slug + '/')
    }
    expect(routeFromLocation({ pathname: '/calculadora-price/', hash: '#outra-coisa' }).redirect).toBeNull()
  })

  it('shows the simulator with a not-found heading for unknown paths', () => {
    const route = routeFromLocation({ pathname: '/calculadora-price/xyz/' })
    expect(route.page).toBe(NOT_FOUND_PAGE)
    expect(route.view).toBe('calculadora')
  })
})

describe('static HTML', () => {
  const template = '<head>\n<!--seo:head-->\n</head><body><div id="root"></div><!--seo:root--><!--seo:article--></body>'

  it('writes title, description, canonical and hreflang for each page', () => {
    const page = SEO_PAGES.find(item => item.slug === 'tabela-sac')
    const head = renderHead(page)
    expect(head).toContain('<title>' + page.title + '</title>')
    expect(head).toContain('<link rel="canonical" href="https://codykoinabox.github.io/calculadora-price/tabela-sac/" />')
    expect(head).toContain('hreflang="pt-BR"')
    expect(head).not.toContain('noindex')
    expect(renderHead(NOT_FOUND_PAGE)).toContain('<meta name="robots" content="noindex" />')
    expect(renderHead(NOT_FOUND_PAGE)).not.toContain('canonical')
  })

  it('escapes text and links every screen from the static top bar', () => {
    const page = { ...HOME_PAGE, h1: 'A <b> & "c"' }
    const root = renderRoot(page)
    expect(root).toContain('<h1>A &lt;b&gt; &amp; &quot;c&quot;</h1>')
    for (const view of VIEWS) expect(root).toContain('href="' + viewPath(view.id) + '"')
  })

  it('fills the markers and can refill an already filled template', () => {
    const home = fillTemplate(template, HOME_PAGE)
    const sac = fillTemplate(home, SEO_PAGES.find(item => item.slug === 'tabela-sac'))
    expect(sac.match(/<title>/g)).toHaveLength(1)
    expect(sac.match(/<h1>/g)).toHaveLength(1)
    expect(sac).toContain('Calculadora Tabela SAC')
    expect(sac).not.toContain(HOME_PAGE.title)
    expect(() => fillTemplate('<html></html>', HOME_PAGE)).toThrow()
  })
})

describe('sitemap and robots', () => {
  it('lists every indexable page once with lastmod', () => {
    const xml = renderSitemap('2026-12-16')
    expect(xml.match(/<url>/g)).toHaveLength(SEO_PAGES.length)
    for (const page of SEO_PAGES) expect(xml).toContain('<loc>' + pageUrl(page) + '</loc>')
    expect(xml).toContain('<lastmod>2026-12-16</lastmod>')
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true)
    expect(xml).not.toContain('null')
  })

  it('allows crawling and points to the sitemap', () => {
    expect(renderRobots()).toBe('User-agent: *\nAllow: /\n\nSitemap: https://codykoinabox.github.io/calculadora-price/sitemap.xml\n')
  })
})
