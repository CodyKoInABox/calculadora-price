import { useEffect, useRef, useState } from 'react'
import { buildStateShareUrl } from './useUrlStateSync'
import { BRAND_NAME, SHARE_TEXT } from '../brand'

export const SHARE_COPIED_MS = 2000

/**
 * "Copiar link": copies the share URL to the clipboard, falling back to the
 * native share sheet and then to a prompt. Shows "Link copiado!" for 2 s.
 */
export function useShareLink(state) {
  const [shareCopied, setShareCopied] = useState(false)
  const shareCopiedTimer = useRef(null)
  const latestState = useRef(state)
  latestState.current = state

  useEffect(() => () => {
    if (shareCopiedTimer.current) clearTimeout(shareCopiedTimer.current)
  }, [])

  const onCopyLink = async () => {
    const url = buildStateShareUrl(latestState.current)
    try {
      await navigator.clipboard.writeText(url)
      setShareCopied(true)
      if (shareCopiedTimer.current) clearTimeout(shareCopiedTimer.current)
      shareCopiedTimer.current = setTimeout(() => setShareCopied(false), SHARE_COPIED_MS)
      return
    } catch {
      /* fall through */
    }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: BRAND_NAME, text: SHARE_TEXT, url })
        return
      } catch (err) {
        if (err?.name === 'AbortError') return
      }
    }
    window.prompt('Copie o link:', url)
  }

  return { shareCopied, onCopyLink }
}
