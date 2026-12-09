import { type MouseEvent, useState } from 'react'
import { useSaved } from '@/lib/saved'

/**
 * The heart that saves a hospital on this device. Saving makes it "pop" (a quick grow with a soft ring); taking it
 * off is quiet. It sits inside cards that are links, so its click stays its own.
 */
export function SaveHeart({ id, name, className = '' }: { id: string; name: string; className?: string }) {
  const { saved, toggle } = useSaved(id)
  const [pop, setPop] = useState(0)
  const onClick = (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (toggle()) setPop((n) => n + 1)
  }
  return (
    <button
      type="button"
      className={`save-heart${saved ? ' is-on' : ''} ${className}`}
      aria-pressed={saved}
      aria-label={saved ? `Saved: ${name}. Remove from saved` : `Save ${name}`}
      title={saved ? 'Saved' : 'Save'}
      onClick={onClick}
    >
      {/* a new key on each save replays the pop */}
      <svg key={pop} className={pop ? 'is-pop' : undefined} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
      </svg>
    </button>
  )
}
