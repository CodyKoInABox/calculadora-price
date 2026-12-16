// Tema da interface: automático (segue o sistema), claro ou escuro, guardado no navegador.
// O index.html aplica o tema salvo antes da primeira pintura, com a mesma chave.
export const THEME_KEY = 'calculadora-price:theme'
export const THEMES = ['auto', 'light', 'dark']
export const THEME_LABELS = { auto: 'automático', light: 'claro', dark: 'escuro' }
export const THEME_EVENT = 'themechange'
const DARK_QUERY = '(prefers-color-scheme: dark)'

export function readThemePref(storage) {
  try {
    const value = storage?.getItem(THEME_KEY)
    return THEMES.includes(value) ? value : 'auto'
  } catch {
    return 'auto'
  }
}

export function saveThemePref(storage, pref) {
  try {
    if (pref === 'auto') storage?.removeItem(THEME_KEY)
    else storage?.setItem(THEME_KEY, pref)
  } catch {
    // armazenamento bloqueado: o tema vale só nesta visita
  }
}

export const nextTheme = pref => THEMES[(THEMES.indexOf(pref) + 1) % THEMES.length]

export const resolveTheme = (pref, systemDark) => (pref === 'auto' ? (systemDark ? 'dark' : 'light') : pref)

export function systemPrefersDark() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.(DARK_QUERY).matches)
}

/** Aplica o tema em <html data-theme> e avisa quem desenha com as cores (gráficos). */
export function applyTheme(pref) {
  if (typeof document === 'undefined') return
  const resolved = resolveTheme(pref, systemPrefersDark())
  if (document.documentElement.dataset.theme !== resolved) {
    document.documentElement.dataset.theme = resolved
    window.dispatchEvent(new Event(THEME_EVENT))
  }
}

/** Chama onChange quando o sistema troca de tema (só importa no modo automático). */
export function watchSystemTheme(onChange) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const media = window.matchMedia(DARK_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

/** 'light' ou 'dark' efetivo na página agora. */
export function currentScheme() {
  if (typeof document === 'undefined') return 'light'
  const value = document.documentElement.dataset.theme
  if (value === 'dark' || value === 'light') return value
  return systemPrefersDark() ? 'dark' : 'light'
}
