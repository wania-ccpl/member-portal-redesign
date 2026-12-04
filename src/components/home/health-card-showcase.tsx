import { Link } from '@tanstack/react-router'
import { type PointerEvent, useRef, useState } from 'react'
import type { Me, Policy } from '@/api/types'
import { useLogoSrc } from '@/api/queries'
import { downloadCard } from '@/components/app/card-download'
import { HealthCard, HealthCardMini, HealthCardModal } from '@/components/health-card'
import { toast } from 'sonner'
import { Icon } from '@/components/icon'
import '@/styles/home.css'

interface Props {
  me: Me
  policies: Policy[]
  policy: Policy
  setPolicyId: (id: string) => void
}

/** Past this many pixels a drag snaps to the next / previous card (prototype swipeEnd). */
const SNAP_PX = 50
/** Below this it is a tap, not a drag. */
const TAP_PX = 6

const offset = (i: number, dx = 0) => (dx ? `translateX(calc(-${i * 100}% + ${dx}px))` : `translateX(-${i * 100}%)`)

/**
 * Prototype home "Health Card" section: one slide per policy, arrows (laptop), dots and swipe (finger or mouse).
 * The shown slide is the current policy. Never moves on its own.
 */
export function HealthCardShowcase({ me, policies, policy, setPolicyId }: Props) {
  const n = policies.length
  const logo = useLogoSrc(policy.insurerLogoUrl)
  const i = Math.max(0, policies.findIndex((p) => p.id === policy.id))
  const goSlide = (k: number) => setPolicyId(policies[(k + n) % n]!.id)

  const [cardOpen, setCardOpen] = useState(false)
  const showcaseRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  // Swipe: the track follows the pointer straight in the DOM (no re-render per move), then snaps.
  const swipe = useRef<{ x: number; dx: number; id: number } | null>(null)
  const dragged = useRef(false)

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    swipe.current = { x: e.clientX, dx: 0, id: e.pointerId }
    dragged.current = false
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = swipe.current
    const track = trackRef.current
    if (!s || !track || s.id !== e.pointerId) return
    s.dx = e.clientX - s.x
    if (!dragged.current && Math.abs(s.dx) > TAP_PX) {
      // capture only once it is a drag, so a plain tap still clicks the card under it
      dragged.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
      track.style.transition = 'none'
    }
    if (dragged.current) track.style.transform = offset(i, s.dx)
  }
  const onPointerEnd = () => {
    const s = swipe.current
    const track = trackRef.current
    swipe.current = null
    if (!s || !track || !dragged.current) return
    // the click that follows this pointerup must not open the card; Enter on the card later still does
    setTimeout(() => (dragged.current = false))
    const next = Math.abs(s.dx) > SNAP_PX && n > 1 ? (i + (s.dx < 0 ? 1 : -1) + n) % n : i
    track.style.transition = ''
    track.style.transform = offset(next)
    if (next !== i) goSlide(next)
  }

  return (
    <section ref={showcaseRef} className="card card-showcase">
      <div className="card-header-bar">
        <div>
          <h2 className="h2">Health Card</h2>
          <p className="small muted" aria-live="polite">
            {policy.name} · {i + 1} of {n}
          </p>
        </div>
        <div className="row hc-arrows" style={{ gap: 6 }}>
          <button className="btn btn-icon" style={{ width: 38, height: 38 }} aria-label="Previous card" onClick={() => goSlide(i - 1)}>
            <Icon name="back" />
          </button>
          <button className="btn btn-icon" style={{ width: 38, height: 38 }} aria-label="Next card" onClick={() => goSlide(i + 1)}>
            <Icon name="chev" />
          </button>
        </div>
      </div>

      <div
        className="carousel-track-wrapper"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <div ref={trackRef} className="carousel-track" style={{ transform: offset(i) }}>
          {policies.map((p, k) => (
            <div key={p.id} className={k === i ? 'carousel-slide on' : 'carousel-slide'} aria-hidden={k !== i} inert={k !== i}>
              <HealthCard me={me} policy={p} />
              <HealthCardMini me={me} policy={p} onOpen={() => !dragged.current && setCardOpen(true)} />
            </div>
          ))}
        </div>
      </div>

      <div className="carousel-dots">
        {policies.map((p, k) => (
          <button key={p.id} aria-label={p.name} aria-pressed={k === i} onClick={() => goSlide(k)} />
        ))}
      </div>

      <div className="ccard-actions-row">
        <button className="btn btn-primary" onClick={() => downloadCard(me, policy, logo).then(() => toast.success('Card saved to your downloads'), () => toast.error('Could not save the card. Please try again.'))}>
          <Icon name="down" /> Download Card
        </button>
        <Link className="btn btn-secondary" to="/utilization">
          <Icon name="wallet" /> Utilization
        </Link>
      </div>
      <Link className="salient-link" to="/salient">
        <Icon name="scroll" size={16} style={{ marginRight: 6 }} /> View Salient Features &amp; Cover Details
      </Link>

      <HealthCardModal me={me} policy={policy} open={cardOpen} onClose={() => setCardOpen(false)} />
    </section>
  )
}
