import type { ReactNode } from 'react'
import { messageOf } from '@/api/errors'
import { Icon, type IconName } from '@/components/icon'

/** Placeholder cards while data loads; reserves roughly the space the content will take. */
export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div className="stack" aria-busy="true">
      <span className="sr-only" role="status">
        Loading…
      </span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card" aria-hidden="true">
          <div className="skel" style={{ height: 18, width: '40%' }} />
          <div className="skel" style={{ height: 12, width: '75%', marginTop: 14 }} />
          <div className="skel" style={{ height: 12, width: '60%', marginTop: 8 }} />
        </div>
      ))}
    </div>
  )
}

/** A failed load: the safe message from the API and a Try again button. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="card empty-state" role="alert">
      <div className="empty-icon">
        <Icon name="alert" />
      </div>
      <h3 className="h3">{messageOf(error)}</h3>
      {onRetry && (
        <button className="btn btn-secondary" style={{ marginTop: 16 }} onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

interface EmptyStateProps {
  icon?: IconName
  title?: ReactNode
  /** anything under the title, as the prototype writes it (text, a .small.muted line, a button) */
  children?: ReactNode
  /** false when it already sits inside a card (prototype claims list) */
  card?: boolean
}

/** Prototype .empty-state. Pass the prototype's own words. */
export function EmptyState({ icon, title, children, card = true }: EmptyStateProps) {
  return (
    <div className={card ? 'card empty-state' : 'empty-state'}>
      {icon && (
        <div className="empty-icon">
          <Icon name={icon} />
        </div>
      )}
      {title && <h3 className="h3">{title}</h3>}
      {children}
    </div>
  )
}
