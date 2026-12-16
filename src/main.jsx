import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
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
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Shell />
    </StrictMode>
  )
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}
