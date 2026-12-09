import { Link, createFileRoute } from '@tanstack/react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useRef, useState } from 'react'
import { useCurrentPolicy, useLogoSrc } from '@/api/queries'
import { downloadCard } from '@/components/app/card-download'
import { toast } from 'sonner'
import { CardFlip } from '@/components/app/card-flip'
import { Glyph, Tile } from '@/components/app/glyph'
import { SosButton } from '@/components/app/sheets'
import { FamilyAvatar } from '@/components/family-avatar'
import { EASE } from '@/components/motion'
import { ErrorState, LoadingCards } from '@/components/states'
import { RELATION_LABEL, age } from '@/lib/format'
import { BrandMarks } from '@/components/app/brand-marks'
import { BRAND } from '@/lib/whitelabel'
import { PolicyPicker } from '@/components/policy-picker'

export const Route = createFileRoute('/_app/card')({
  staticData: { title: 'My Health Card', tabbar: true, band: true },
  component: Screen,
})

/**
 * The centre tab: the card for each policy (flips to the back), and who it covers. With a family on the policy, swipe
 * the card (or tap a name, or a dot) to show the next person's own card.
 */
function Screen() {
  const { me, policy, error, refetch } = useCurrentPolicy()
  const logo = useLogoSrc(policy?.insurerLogoUrl)
  const reduce = useReducedMotion()
  const [who, setWho] = useState(0)
  // which way the cards move (1: the next person comes in from the right), and whether a swipe just ended
  const dir = useRef(1)
  const dragged = useRef(false)
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (!me || !policy) return <LoadingCards count={2} />
  const covered = me.people.filter((p) => p.cards.some((c) => c.policyId === policy.id))
  const n = covered.length
  const at = n ? who % n : 0
  const person = covered[at]
  const pick = (k: number, d: 1 | -1) => {
    if (n < 2) return
    dir.current = d
    setWho(((k % n) + n) % n)
  }
  const share = async () => {
    const text = `${BRAND.name} health card: ${me.name}, ${policy.policyNo}`
    try {
      if (navigator.share) await navigator.share({ title: 'Health card', text })
      else await navigator.clipboard.writeText(text)
    } catch {
      // the member closed the share sheet
    }
  }
  return (
    <div className="m-page">
      <header className="m-ph m-ph-card">
        <div className="m-bar">
          <BrandMarks />
          <SosButton className="nv-sos m-bar-sos" />
        </div>
        <h1>My health card</h1>
        <p>Show it at the hospital desk for cashless care</p>
      </header>
      <div className="m-ph-pol">
        <PolicyPicker menu />
      </div>
      <div className="m-cardwrap is-tab">
        <motion.div
          className={n > 1 ? 'm-card-swipe' : undefined}
          drag={n > 1 ? 'x' : false}
          dragDirectionLock
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.35}
          dragSnapToOrigin
          onDragStart={() => {
            dragged.current = true
          }}
          onDragEnd={(_, info) => {
            if (info.offset.x < -60 || info.velocity.x < -400) pick(at + 1, 1)
            else if (info.offset.x > 60 || info.velocity.x > 400) pick(at - 1, -1)
            setTimeout(() => {
              dragged.current = false
            }, 0)
          }}
          onClickCapture={(e) => {
            // the tap that ends a swipe must not flip the card
            if (dragged.current) e.stopPropagation()
          }}
        >
          <AnimatePresence mode="wait" initial={false} custom={dir.current}>
            <motion.div
              key={`${policy.id}-${person?.id ?? 'me'}`}
              custom={dir.current}
              variants={{
                enter: (d: number) => ({ x: reduce ? 0 : d * 48, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: reduce ? 0 : d * -48, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduce ? 0 : 0.16, ease: EASE }}
            >
              <CardFlip me={me} policy={policy} person={person} />
            </motion.div>
          </AnimatePresence>
        </motion.div>
        {n > 1 && (
          <div className="m-card-dots" role="group" aria-label="Whose card">
            {covered.map((p, k) => (
              <button key={p.id} type="button" aria-label={`${p.name}'s card`} aria-current={k === at} onClick={() => pick(k, k > at ? 1 : -1)} />
            ))}
          </div>
        )}
        <div className="m-cardmeta">
          <span>{n > 1 ? 'Tap to flip · swipe for your family' : 'Tap to flip'}</span>
        </div>
      </div>
      <div className="m-actions">
        <button onClick={() => downloadCard(me, policy, logo).then(() => toast.success('Card saved to your downloads'), () => toast.error('Could not save the card. Please try again.'))}>
          <Tile name="download" tone="blue" size={40} />
          Download
        </button>
        <button onClick={() => void share()}>
          <Tile name="share" tone="blue" size={40} />
          Share
        </button>
      </div>
      <div className="m-h2 sec-head">
        <h2>Covered on this card</h2>
        <Link className="sec-link" to="/profile">
          View all <Glyph name="chev" size={14} />
        </Link>
      </div>
      <div className="m-list">
        {covered.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`m-fam is-pick${p.id === person?.id ? ' is-on' : ''}`}
            aria-pressed={p.id === person?.id}
            onClick={() => {
              const k = covered.indexOf(p)
              pick(k, k > at ? 1 : -1)
              document.querySelector('.m-cardwrap')?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
            }}
          >
            <FamilyAvatar relation={p.relation} gender={p.gender} age={age(p.dob)} size={42} />
            <div>
              <b>{p.name}</b>
              <span>
                {RELATION_LABEL[p.relation]} · {age(p.dob)} {age(p.dob) === 1 ? 'year' : 'years'}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
