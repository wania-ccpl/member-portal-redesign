import type { ReactNode } from 'react'

interface PageHeroProps {
  /** small line above the title (prototype eyebrow with the green dot) */
  eyebrow?: ReactNode
  title: ReactNode
  /** buttons / policy picker on the right */
  actions?: ReactNode
  /** shared-element key (lib/view-transitions): the card that opened this page grows into this header */
  morph?: string
}

/** Prototype pageHero(): page title band with the leaf decoration. */
export function PageHero({ eyebrow, title, actions, morph }: PageHeroProps) {
  return (
    <section className="page-hero" data-morph={morph}>
      <div className="hero-content">
        <div className="hero-greeting">
          {eyebrow && (
            <div className="eyebrow">
              <span className="dot" />
              <span>{eyebrow}</span>
            </div>
          )}
          <h1 className="h1">{title}</h1>
        </div>
        {actions && (
          <div className="row wrap" style={{ gap: 8 }}>
            {actions}
          </div>
        )}
      </div>
      <div className="hero-decor" aria-hidden="true">
        <svg width="180" height="120" viewBox="0 0 180 120" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M10 100 C 60 70, 110 50, 170 20" />
          <path d="M50 80 C 70 60, 95 65, 80 90 C 70 85, 55 85, 50 80 Z" />
          <path d="M90 60 C 110 40, 135 45, 120 70 C 110 65, 95 65, 90 60 Z" />
          <path d="M130 40 C 150 20, 175 25, 160 50 C 150 45, 135 45, 130 40 Z" />
        </svg>
      </div>
    </section>
  )
}
