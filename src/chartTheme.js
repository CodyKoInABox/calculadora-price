import { useSyncExternalStore } from 'react'

// Cores dos gráficos lidas dos tokens CSS (src/styles/tokens.css), para seguir o tema claro/escuro.
const FALLBACK = {
  primary: '#4a45c2',
  extra: '#d98a00',
  total: '#0d8a64',
  balance: '#8a90a3',
  b: '#0b7a6c',
  bSoft: '#5fbfae',
  primarySoft: '#d6d4f7',
  grid: 'rgba(20, 24, 38, .07)',
  text: '#5f667a',
  strong: '#141826',
  surface: '#ffffff',
  series: ['#4a45c2', '#d9653b', '#0b7a6c', '#c48a00']
}

const VARS = {
  primary: '--chart-1',
  extra: '--chart-2',
  total: '--chart-3',
  balance: '--chart-4',
  b: '--color-b',
  primarySoft: '--color-primary-line',
  grid: '--chart-grid',
  text: '--chart-text',
  strong: '--color-text',
  surface: '--color-surface'
}

export const CHART_FONT = 'Inter, system-ui, sans-serif'

/** Converte #rrggbb em rgba com a opacidade pedida; outras cores voltam como vieram. */
export function withAlpha(color, alpha) {
  const hex = /^#([0-9a-f]{6})$/i.exec(String(color).trim())
  if (!hex) return color
  const n = parseInt(hex[1], 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

export function chartTheme() {
  if (typeof document === 'undefined') return FALLBACK
  const style = getComputedStyle(document.documentElement)
  const theme = { ...FALLBACK }
  for (const [key, name] of Object.entries(VARS)) {
    const value = style.getPropertyValue(name).trim()
    if (value) theme[key] = value
  }
  theme.bSoft = withAlpha(theme.b, 0.55)
  theme.series = [theme.primary, '#d9653b', theme.b, theme.extra]
  return theme
}

/** Ajusta os padrões do Chart.js (fonte e cores de texto/grade) para o tema atual. */
export function applyChartDefaults(Chart, theme = chartTheme()) {
  Chart.defaults.font.family = CHART_FONT
  Chart.defaults.color = theme.text
  Chart.defaults.borderColor = theme.grid
  return theme
}

const DARK_QUERY = '(prefers-color-scheme: dark)'

function subscribe(onChange) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const media = window.matchMedia(DARK_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getScheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

/** 'light' ou 'dark'; muda quando o sistema troca de tema, para os gráficos se redesenharem. */
export function useColorScheme() {
  return useSyncExternalStore(subscribe, getScheme, () => 'light')
}
