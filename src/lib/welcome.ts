/*
  "Welcome" the first time a member opens the portal on this device, "Welcome back" after that. The answer is
  fixed for the whole visit (sessionStorage), so it does not flip to "Welcome back" while they move around.
  Only a per-member flag is stored (an opaque id), no personal data.
*/
const SEEN = (id: string) => `mp-seen-${id}`
const VISIT = 'mp-welcome'

export type Welcome = 'first' | 'back'

export function welcomeFor(memberId: string | undefined): Welcome {
  if (!memberId) return 'back'
  try {
    const cached = sessionStorage.getItem(VISIT)
    if (cached === 'first' || cached === 'back') return cached
    const kind: Welcome = localStorage.getItem(SEEN(memberId)) ? 'back' : 'first'
    localStorage.setItem(SEEN(memberId), '1')
    sessionStorage.setItem(VISIT, kind)
    return kind
  } catch {
    return 'back'
  }
}

/** Morning / afternoon / evening line under the welcome, e.g. "Saturday, 5 December". */
export function todayLine(now = new Date()): string {
  return now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}
