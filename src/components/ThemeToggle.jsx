import { useEffect, useState } from 'react'
import { THEME_LABELS, applyTheme, nextTheme, readThemePref, saveThemePref, watchSystemTheme } from '../theme'

const storage = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function ThemeIcon({ pref }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (pref === 'light') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    )
  }
  if (pref === 'dark') {
    return (
      <svg {...common}>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
    </svg>
  )
}

/** Botão do topo: alterna o tema entre automático, claro e escuro e lembra a escolha. */
export default function ThemeToggle() {
  const [pref, setPref] = useState(() => readThemePref(storage()))

  useEffect(() => {
    applyTheme(pref)
    if (pref !== 'auto') return undefined
    return watchSystemTheme(() => applyTheme('auto'))
  }, [pref])

  const next = nextTheme(pref)
  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      aria-label={`Tema: ${THEME_LABELS[pref]}. Mudar para ${THEME_LABELS[next]}`}
      title={`Tema ${THEME_LABELS[pref]}`}
      onClick={() => {
        saveThemePref(storage(), next)
        setPref(next)
      }}
    >
      <ThemeIcon pref={pref} />
    </button>
  )
}
