/**
 * A tick that draws itself in (the circle, then the check): claim sent, appointment booked, a file added, a form field
 * put right, and every success toast. `filled` sits it on a soft green disc. Reduced motion: drawn already.
 */
export function SuccessTick({ size = 20, filled = false, className = '' }: { size?: number; filled?: boolean; className?: string }) {
  return (
    <svg className={`ok-tick${filled ? ' is-filled' : ''} ${className}`} viewBox="0 0 52 52" width={size} height={size} aria-hidden="true">
      <circle className="ok-tick-c" cx="26" cy="26" r="23" />
      <path className="ok-tick-p" d="M15.5 27.5l7 7 14.5-15" />
    </svg>
  )
}
