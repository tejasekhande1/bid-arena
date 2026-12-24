import { useSyncExternalStore } from 'react'
import { isFullscreen, subscribeFullscreen, toggleFullscreen } from '../../utils/fullscreen.ts'

interface FullscreenButtonProps {
  className?: string
}

export function FullscreenButton({ className }: FullscreenButtonProps) {
  const fullscreen = useSyncExternalStore(subscribeFullscreen, isFullscreen)
  // Some browsers (iPhone Safari) cannot go full screen, so the button would do nothing.
  if (!document.fullscreenEnabled) return null

  return (
    <button
      type="button"
      onClick={toggleFullscreen}
      title={fullscreen ? 'Exit full screen (F or Esc)' : 'Full screen (F)'}
      className={className}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[1.2em] w-[1.2em]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {fullscreen ? (
          <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        ) : (
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        )}
      </svg>
      {fullscreen ? 'Exit full screen' : 'Full screen'}
    </button>
  )
}
