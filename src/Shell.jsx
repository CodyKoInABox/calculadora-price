import { useEffect, useState } from 'react'
import App from './App'
import PrepaymentPage from './components/PrepaymentPage'
import CollectionPage from './components/CollectionPage'
import HelpDialog, { HelpTrigger } from './components/HelpDialog'
import { FeedbackLink, GitHubLink } from './components/SiteMeta'

const VIEWS = [
  { id: 'calculadora', hash: '', label: 'Financiamento' },
  { id: 'antecipacao', hash: '#antecipacao', label: 'Antecipação' },
  { id: 'cobranca', hash: '#cobranca', label: 'Cobrança' }
]

function viewFromHash() {
  const match = VIEWS.find(view => view.hash && view.hash === window.location.hash)
  return match ? match.id : 'calculadora'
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
  const [view, setView] = useState(viewFromHash)
  const [helpOpen, setHelpOpen] = useState(false)

  useEffect(() => {
    const onPop = () => setView(viewFromHash())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const switchView = next => {
    const target = VIEWS.find(item => item.id === next)
    if (!target || target.id === view) return
    const url = `${window.location.pathname}${target.id === 'calculadora' ? window.location.search : ''}${target.hash}`
    window.history.pushState(null, '', url)
    setView(target.id)
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <header className="appbar">
        <div className="appbar-inner">
          <a
            className="brand"
            href={import.meta.env.BASE_URL}
            onClick={event => {
              event.preventDefault()
              switchView('calculadora')
            }}
          >
            <BrandMark />
            <span>Calculadora <strong>PRICE</strong></span>
          </a>
          <nav className="view-nav" aria-label="Ferramentas">
            <div className="view-tabs">
              {VIEWS.map(item => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={view === item.id ? 'page' : undefined}
                  onClick={() => switchView(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
          <div className="appbar-actions">
            <HelpTrigger onClick={() => setHelpOpen(true)} />
            <FeedbackLink variant="icon" />
            <GitHubLink />
          </div>
        </div>
      </header>
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      {view === 'antecipacao' && <PrepaymentPage />}
      {view === 'cobranca' && <CollectionPage />}
      {view === 'calculadora' && <App />}
    </>
  )
}
