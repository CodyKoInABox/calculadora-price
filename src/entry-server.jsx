import { prerender } from 'react-dom/static'
import Shell from './Shell.jsx'

/** HTML do app para uma página, gerado no build (scripts/seoPages.mjs). Só Node. */
export async function renderApp(url) {
  const location = new URL(url, 'https://codykoinabox.github.io')
  globalThis.window = { location, matchMedia: undefined }
  try {
    // prerender espera as telas lazy (React.lazy), ao contrário de renderToString.
    const { prelude } = await prerender(<Shell />)
    return await new Response(prelude).text()
  } finally {
    delete globalThis.window
  }
}
