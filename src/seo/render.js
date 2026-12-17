/**
 * HTML estático de cada página (head e conteúdo inicial do #root), gerado no build
 * por scripts/seoPages.mjs. Assim buscadores e quem está sem JavaScript recebem
 * título, descrição, canonical, cabeçalho e links de navegação já no HTML; o React
 * substitui o conteúdo do #root quando carrega.
 */
import { HOME_VIEW, VIEWS, mainViews, moreViews, viewPath } from '../navigation.js'
import { HOME_PAGE, SEO_PAGES, SITE_NAME, SITE_URL, pagePath, pageUrl } from './pages.js'
import { pageContent } from './content.js'
import { OG_HEIGHT, OG_WIDTH, ogImageUrl } from './og.js'
import { jsonLdScript, structuredData } from './structuredData.js'

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ESCAPES[ch])

/** Tags do <head> próprias da página. */
export function renderHead(page) {
  const lines = [
    '<title>' + escapeHtml(page.title) + '</title>',
    '<meta name="description" content="' + escapeHtml(page.description) + '" />'
  ]
  if (page.noindex) {
    lines.push('<meta name="robots" content="noindex" />')
  } else {
    const url = escapeHtml(pageUrl(page))
    lines.push(
      '<link rel="canonical" href="' + url + '" />',
      '<link rel="alternate" hreflang="pt-BR" href="' + url + '" />',
      '<link rel="alternate" hreflang="x-default" href="' + url + '" />',
      '<meta property="og:url" content="' + url + '" />'
    )
  }
  lines.push(
    '<meta property="og:site_name" content="' + escapeHtml(SITE_NAME) + '" />',
    '<meta property="og:locale" content="pt_BR" />',
    '<meta property="og:type" content="website" />',
    '<meta property="og:title" content="' + escapeHtml(page.title) + '" />',
    '<meta property="og:description" content="' + escapeHtml(page.description) + '" />',
    '<meta property="og:image" content="' + escapeHtml(ogImageUrl(page)) + '" />',
    '<meta property="og:image:width" content="' + OG_WIDTH + '" />',
    '<meta property="og:image:height" content="' + OG_HEIGHT + '" />',
    '<meta property="og:image:alt" content="' + escapeHtml(page.h1 + ' — ' + SITE_NAME) + '" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    '<meta name="twitter:title" content="' + escapeHtml(page.title) + '" />',
    '<meta name="twitter:description" content="' + escapeHtml(page.description) + '" />',
    '<meta name="twitter:image" content="' + escapeHtml(ogImageUrl(page)) + '" />'
  )
  if (!page.noindex) lines.push(jsonLdScript(structuredData(page, pageContent(page.slug))))
  return lines.join('\n    ')
}

const BRAND_MARK = '<span class="brand-mark" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5" /><path d="M4 19h16" /><path d="M8 15l4-4 3 3 5-6" /></svg></span>'

const current = (view, id) => (view === id ? ' aria-current="page"' : '')

/** Barra do topo igual à do Shell.jsx (mesmas classes), com links reais para as telas. */
function renderAppbar(view) {
  const tabs = mainViews(VIEWS).map(item =>
    '<a href="' + viewPath(item.id) + '"' + current(view, item.id) + ' title="' + escapeHtml(item.description) + '" aria-label="' + escapeHtml(item.label) + '">' +
    '<span class="label-full">' + escapeHtml(item.label) + '</span><span class="label-short">' + escapeHtml(item.short ?? item.label) + '</span></a>'
  ).join('')
  const more = moreViews(VIEWS)
  const active = more.some(item => item.id === view)
  const menu = more.length
    ? '<details class="more-menu"><summary' + (active ? ' class="active"' : '') + '>Mais ferramentas</summary><div class="more-menu-list">' +
      more.map(item => '<a href="' + viewPath(item.id) + '"' + current(view, item.id) + '><strong>' + escapeHtml(item.label) + '</strong><span>' + escapeHtml(item.description) + '</span></a>').join('') +
      '</div></details>'
    : ''
  return '<header class="appbar"><div class="appbar-inner">' +
    '<a class="brand" aria-label="' + escapeHtml(SITE_NAME) + ', início" href="' + viewPath(HOME_VIEW) + '">' + BRAND_MARK +
    '<span class="brand-name"><span class="brand-word">Calculadora </span><strong>Price</strong> <span class="brand-tag">Avançada</span></span></a>' +
    '<nav class="view-nav" aria-label="Ferramentas"><div class="view-tabs">' + tabs + '</div>' + menu + '</nav>' +
    '<div class="appbar-actions"></div></div></header>'
}

/**
 * Topo, h1 e chamada da página, logo depois do #root (fora dele, para o React não
 * apagar). Aparece antes de o app carregar e é escondido pelo CSS quando o #root
 * ganha conteúdo; sem JavaScript continua visível. Ficar fora do #root também
 * deixa essa primeira pintura valer como LCP.
 */
export function renderRoot(page) {
  return '<div class="seo-static">' + renderAppbar(page.view) +
    '<main class="page"><header class="page-head"><h1>' + escapeHtml(page.h1) + '</h1><p class="page-lead">' + escapeHtml(page.lead) + '</p></header>' +
    '<noscript><p class="page-lead">A calculadora precisa de JavaScript. Ative-o no navegador para simular.</p></noscript></main></div>'
}

const pageBySlug = slug => SEO_PAGES.find(page => page.slug === slug)
const link = (page, inner) => '<a href="' + pagePath(page) + '">' + inner + '</a>'

/**
 * Texto da página (fica fora do #root no HTML). Sem JavaScript aparece logo abaixo
 * do cabeçalho; com o app carregado, SiteFooter o move para antes do rodapé.
 */
export function renderArticle(page, content = page.slug == null ? null : pageContent(page.slug)) {
  const parts = ['<article id="seo-article" class="seo-article" aria-label="Como funciona">']
  if (page.slug) {
    parts.push('<nav class="seo-breadcrumb" aria-label="Trilha de navegação"><ol><li>' + link(HOME_PAGE, escapeHtml(HOME_PAGE.crumb)) +
      '</li><li aria-current="page">' + escapeHtml(page.crumb) + '</li></ol></nav>')
  }
  if (content) {
    for (const section of content.sections) parts.push('<section><h2>' + escapeHtml(section.h2) + '</h2>' + section.html + '</section>')
    if (content.faq.length) {
      parts.push('<section class="seo-faq"><h2>Perguntas frequentes</h2>' +
        content.faq.map(item => '<h3>' + escapeHtml(item.q) + '</h3><p>' + escapeHtml(item.a) + '</p>').join('') + '</section>')
    }
    const related = content.related.map(pageBySlug).filter(Boolean)
    if (related.length) {
      parts.push('<section><h2>Veja também</h2><ul class="seo-related">' +
        related.map(item => '<li>' + link(item, '<strong>' + escapeHtml(item.h1) + '</strong><span>' + escapeHtml(item.description) + '</span>') + '</li>').join('') + '</ul></section>')
    }
  }
  parts.push('<nav class="seo-all" aria-label="Todas as calculadoras"><h2>Todas as calculadoras</h2><ul>' +
    SEO_PAGES.map(item => '<li>' + (item === page ? '<span aria-current="page">' + escapeHtml(item.crumb) + '</span>' : link(item, escapeHtml(item.slug ? item.crumb : 'Simulador de financiamento'))) + '</li>').join('') +
    '</ul></nav></article>')
  return parts.join('')
}

/** sitemap.xml com todas as páginas indexáveis; lastmod = data do build (AAAA-MM-DD). */
export function renderSitemap(lastmod) {
  const urls = SEO_PAGES.map(page =>
    '  <url>\n    <loc>' + escapeHtml(pageUrl(page)) + '</loc>\n    <lastmod>' + lastmod + '</lastmod>\n' +
    '    <xhtml:link rel="alternate" hreflang="pt-BR" href="' + escapeHtml(pageUrl(page)) + '" />\n  </url>'
  )
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    urls.join('\n') + '\n</urlset>\n'
}

/**
 * robots.txt da pasta do site. Buscadores só leem o robots.txt da raiz do domínio
 * (codykoinabox.github.io/robots.txt, fora deste repositório); este arquivo serve de
 * referência e passa a valer se o site ganhar domínio próprio.
 */
export function renderRobots() {
  return 'User-agent: *\nAllow: /\n\nSitemap: ' + SITE_URL + 'sitemap.xml\n'
}

/** Caminho do arquivo da página dentro da pasta do build ('' para o início). */
export const pageFile = page => (page.slug ? page.slug + '/index.html' : 'index.html')

const HEAD_BLOCK = /<!--seo:head-->|<!--seo:head:start-->[\s\S]*?<!--seo:head:end-->/
const ROOT_BLOCK = /<!--seo:root-->|<!--seo:root:start-->[\s\S]*?<!--seo:root:end-->/
const ARTICLE_BLOCK = /<!--seo:article-->|<!--seo:article:start-->[\s\S]*?<!--seo:article:end-->/

/** Preenche (ou troca) os blocos da página no index.html. */
export function fillTemplate(html, page) {
  if (![HEAD_BLOCK, ROOT_BLOCK, ARTICLE_BLOCK].every(block => block.test(html))) {
    throw new Error('index.html sem os marcadores <!--seo:head-->, <!--seo:root--> e <!--seo:article-->')
  }
  return html
    .replace(HEAD_BLOCK, () => '<!--seo:head:start-->\n    ' + renderHead(page) + '\n    <!--seo:head:end-->')
    .replace(ROOT_BLOCK, () => '<!--seo:root:start-->' + renderRoot(page) + '<!--seo:root:end-->')
    .replace(ARTICLE_BLOCK, () => '<!--seo:article:start-->' + renderArticle(page) + '<!--seo:article:end-->')
}

export { pagePath }
