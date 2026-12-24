import { useEffect } from 'react'

export function subscribeFullscreen(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange)
  return () => document.removeEventListener('fullscreenchange', onChange)
}

export function isFullscreen(): boolean {
  return document.fullscreenElement !== null
}

// Fills the whole screen, so the projector shows no browser bars. Esc leaves it too.
export function toggleFullscreen() {
  if (!document.fullscreenEnabled) return
  const request = isFullscreen()
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  // Rejected when the browser refuses, e.g. without a user gesture; nothing to recover.
  request.catch(() => {})
}

// F toggles full screen on any page, unless someone is typing.
export function useFullscreenShortcut() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (event.key.toLowerCase() !== 'f' || event.repeat) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (target.closest('input, select, textarea, [contenteditable]')) return
      event.preventDefault()
      toggleFullscreen()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
