
/** A plain tick (the shared 'check' icon is a ticked circle, which doubles up inside a round dot). */
export const Tick = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
)

const STEPS = ['Claim type', 'Details', 'Submitted']

/** The claim's progress bar: 1 Claim type, 2 Details and documents, 3 Submitted. `at` is the step the member is on (3 = all done). */
export function ClaimSteps({ at }: { at: 1 | 2 | 3 }) {
  return (
    <ol className="cs" aria-label="Claim progress" style={{ '--cs-at': at - 1 } as React.CSSProperties}>
      {STEPS.map((label, i) => {
        const n = i + 1
        const state = at === 3 || n < at ? 'done' : n === at ? 'now' : 'next'
        return (
          <li key={label} className={`cs-step is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
            <span className="cs-dot">{state === 'done' ? <Tick /> : n}</span>
            <span className="cs-label">
              {label}
              <span className="sr-only">{state === 'done' ? ', done' : state === 'now' ? ', current step' : ''}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
