import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import Shell from './Shell'
import { routeFromLocation } from './navigation'
import './index.css'

const route = routeFromLocation(window.location)
if (route.redirect) {
  // Endereço antigo com hash (#taxa…): vai para o caminho novo, mantendo a query.
  window.location.replace(route.redirect)
} else {
  // Páginas como /calculadora-curva-de-parcelas/ abrem o simulador já configurado.
  if (route.page.preset && !window.location.search) {
    window.history.replaceState(null, '', `${window.location.pathname}?${route.page.preset}`)
  }
  const root = document.getElementById('root')
  const app = (
    <StrictMode>
      <Shell />
    </StrictMode>
  )
  // O build deixa o app já renderizado no #root (scripts/seoPages.mjs): hidrata.
  // Sem isso (dev), monta do zero.
  if (root.firstElementChild) {
    hydrateRoot(root, app, {
      // Se o HTML do build não bater com o app (ex.: mês da data inicial virou entre o
      // deploy e a visita), o React refaz a tela; registra o motivo para depuração.
      onRecoverableError(error) {
        console.warn('Hidratação refeita pelo React:', error)
      }
    })
  }
  else createRoot(root).render(app)
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}
