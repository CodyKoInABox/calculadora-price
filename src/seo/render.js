/**
 * HTML estático de cada página (head e conteúdo inicial do #root), gerado no build
 * por scripts/seoPages.mjs. Assim buscadores e quem está sem JavaScript recebem
 * título, descrição, canonical, cabeçalho e links de navegação já no HTML; o React
 * substitui o conteúdo do #root quando carrega.
 */
import { HOME_VIEW, VIEWS, mainViews, moreViews, viewPath } from '../navigation.js'
import { SITE_NAME, pagePath, pageUrl } from './pages.js'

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
    '<meta property="og:description" content="' + escapeHtml(page.description) + '" />'
  )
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

/** Conteúdo inicial do #root: topo, h1 e chamada da página. */
export function renderRoot(page) {
  return renderAppbar(page.view) +
    '<main class="page"><header class="page-head"><h1>' + escapeHtml(page.h1) + '</h1><p class="page-lead">' + escapeHtml(page.lead) + '</p></header>' +
    '<noscript><p class="page-lead">A calculadora precisa de JavaScript. Ative-o no navegador para simular.</p></noscript></main>'
}

/** Caminho do arquivo da página dentro da pasta do build ('' para o início). */
export const pageFile = page => (page.slug ? page.slug + '/index.html' : 'index.html')

const HEAD_BLOCK = /<!--seo:head-->|<!--seo:head:start-->[\s\S]*?<!--seo:head:end-->/
const ROOT_BLOCK = /<!--seo:root-->|<!--seo:root:start-->[\s\S]*?<!--seo:root:end-->/

/** Preenche (ou troca) os blocos da página no index.html. */
export function fillTemplate(html, page) {
  if (!HEAD_BLOCK.test(html) || !ROOT_BLOCK.test(html)) throw new Error('index.html sem os marcadores <!--seo:head--> e <!--seo:root-->')
  return html
    .replace(HEAD_BLOCK, () => '<!--seo:head:start-->\n    ' + renderHead(page) + '\n    <!--seo:head:end-->')
    .replace(ROOT_BLOCK, () => '<!--seo:root:start-->' + renderRoot(page) + '<!--seo:root:end-->')
}

export { pagePath }
