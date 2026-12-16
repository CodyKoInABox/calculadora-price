import { lazy, Suspense, useEffect, useState } from 'react'
import App from './App'
import HelpDialog, { HelpTrigger } from './components/HelpDialog'
import ThemeToggle from './components/ThemeToggle'
import { FeedbackLink, GitHubLink } from './components/SiteMeta'
import { loadChart } from './useChartLib'
import { loadExportPdf } from './exportPdfLoader'
import { BRAND_NAME } from './brand'
import { HOME_VIEW, VIEWS, mainViews, moreViews, routeFromLocation, viewPath } from './navigation'

// As telas de Antecipação e Cobrança só são baixadas quando abertas.
const loadPrepaymentPage = () => import('./components/PrepaymentPage')
const loadCollectionPage = () => import('./components/CollectionPage')
const loadRateFinderPage = () => import('./components/RateFinderPage')
const loadRefinancePage = () => import('./components/RefinancePage')
const loadRentBuyPage = () => import('./components/RentBuyPage')
const PrepaymentPage = lazy(loadPrepaymentPage)
const CollectionPage = lazy(loadCollectionPage)
const RateFinderPage = lazy(loadRateFinderPage)
const RefinancePage = lazy(loadRefinancePage)
const RentBuyPage = lazy(loadRentBuyPage)

// Página → componente (as que não são o simulador). Páginas novas entram aqui e em navigation.js.
const PAGES = {
  antecipacao: PrepaymentPage,
  cobranca: CollectionPage,
  taxa: RateFinderPage,
  portabilidade: RefinancePage,
  alugar: RentBuyPage
}
const PAGE_LOADERS = [loadPrepaymentPage, loadCollectionPage, loadRateFinderPage, loadRefinancePage, loadRentBuyPage]


function MoreMenu({ items, view }) {
  if (!items.length) return null
  const active = items.some(item => item.id === view)
  return (
    <details className="more-menu">
      <summary className={active ? 'active' : undefined}>Mais ferramentas</summary>
      <div className="more-menu-list">
        {items.map(item => (
          <a key={item.id} href={viewPath(item.id)} aria-current={view === item.id ? 'page' : undefined}>
            <strong>{item.label}</strong>
            <span>{item.description}</span>
          </a>
        ))}
      </div>
    </details>
  )
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="M8 15l4-4 3 3 5-6" />
      </svg>
    </span>
  )
}

export default function Shell() {
  // Cada tela tem endereço próprio (seo/pages.js); trocar de tela é navegar para ele.
  const [view] = useState(() => routeFromLocation(window.location).view)
  const [helpOpen, setHelpOpen] = useState(false)
  const Page = PAGES[view]

  // Depois que a página terminou de carregar, busca as outras telas em segundo
  // plano para que fiquem no cache offline (sw.js) mesmo sem serem abertas.
  useEffect(() => {
    const prefetch = () => {
      for (const load of PAGE_LOADERS) load().catch(() => {})
      loadChart().catch(() => {})
      loadExportPdf().catch(() => {})
    }
    if (document.readyState === 'complete') {
      const id = setTimeout(prefetch, 0)
      return () => clearTimeout(id)
    }
    window.addEventListener('load', prefetch, { once: true })
    return () => window.removeEventListener('load', prefetch)
  }, [])

  return (
    <>
      <header className="appbar">
        <div className="appbar-inner">
          <a
            className="brand"
            aria-label={`${BRAND_NAME}, início`}
            href={viewPath(HOME_VIEW)}
          >
            <BrandMark />
            <span className="brand-name"><span className="brand-word">Calculadora </span><strong>Price</strong> <span className="brand-tag">Avançada</span></span>
          </a>
          <nav className="view-nav" aria-label="Ferramentas">
            <div className="view-tabs">
              {mainViews(VIEWS).map(item => (
                <a
                  key={item.id}
                  href={viewPath(item.id)}
                  aria-current={view === item.id ? 'page' : undefined}
                  title={item.description}
                  aria-label={item.label}
                >
                  <span className="label-full">{item.label}</span>
                  <span className="label-short">{item.short ?? item.label}</span>
                </a>
              ))}
            </div>
            <MoreMenu items={moreViews(VIEWS)} view={view} />
          </nav>
          <div className="appbar-actions">
            <HelpTrigger onClick={() => setHelpOpen(true)} />
            <ThemeToggle />
            <FeedbackLink variant="icon" />
            <GitHubLink />
          </div>
        </div>
      </header>
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      <Suspense fallback={<p className="view-loading" role="status">Carregando…</p>}>
        {Page && <Page />}
      </Suspense>
      {view === HOME_VIEW && <App />}
    </>
  )
}
