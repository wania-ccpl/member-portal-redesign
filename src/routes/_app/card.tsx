import { Link, createFileRoute } from '@tanstack/react-router'
import { useCurrentPolicy, useLogoSrc } from '@/api/queries'
import { downloadCard } from '@/components/app/card-download'
import { toast } from 'sonner'
import { CardFlip } from '@/components/app/card-flip'
import { Glyph } from '@/components/app/glyph'
import { HELPLINE, HELPLINE_TEL } from '@/components/app/sheets'
import { FamilyAvatar } from '@/components/family-avatar'
import { ErrorState, LoadingCards } from '@/components/states'
import { RELATION_LABEL, age } from '@/lib/format'
import { BRAND } from '@/lib/whitelabel'
import { BrandMarks } from '@/components/app/brand-marks'
import { PolicyPicker } from '@/components/policy-picker'
import '@/styles/card.css'

export const Route = createFileRoute('/_app/card')({
  staticData: { title: 'My Health Card', tabbar: true, band: true },
  component: Screen,
})

/** The centre tab: the card for each policy (flips to the family), and who it covers. */
function Screen() {
  const { me, policy, error, refetch } = useCurrentPolicy()
  const logo = useLogoSrc(policy?.insurerLogoUrl)
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (!me || !policy) return <LoadingCards count={2} />
  const covered = me.people.filter((p) => p.cards.some((c) => c.policyId === policy.id))
  const share = async () => {
    const text = `${BRAND.name} health card: ${me.name}, ${policy.policyNo}`
    try {
      if (navigator.share) await navigator.share({ title: 'Health card', text })
      else await navigator.clipboard.writeText(text)
    } catch {
      // the member closed the share sheet
    }
  }
  const n = covered.length
  return (
    <div className="hcp">
      <header className="hcp-head">
        <div>
          <BrandMarks />
          <span className="hcp-eyebrow">{policy.company ?? 'Personal plan'}</span>
          <h1>My health card</h1>
          <p>Show it at the hospital desk for cashless care</p>
        </div>
        <div className="hcp-pol">
          <PolicyPicker menu />
        </div>
      </header>

      <div className="hcp-grid">
        <section className="hcp-stage" aria-label="Your health card">
          <CardFlip key={policy.id} me={me} policy={policy} />
          <p className="hcp-flip">
            <Glyph name="share" size={14} /> Tap the card to flip it and see who is covered
          </p>
          <div className="hcp-actions">
            <button type="button" className="hcp-btn is-main" onClick={() => downloadCard(me, policy, logo).then(() => toast.success('Card saved to your downloads'), () => toast.error('Could not save the card. Please try again.'))}>
              <Glyph name="download" size={18} /> Download
            </button>
            <button type="button" className="hcp-btn" onClick={() => void share()}>
              <Glyph name="share" size={18} /> Share
            </button>
          </div>
        </section>

        <div className="hcp-side">
          <section className="hcp-box">
            <div className="hcp-boxhead">
              <h2>
                Covered on this card <span className="hcp-count">{n}</span>
              </h2>
              <Link className="sec-link" to="/profile">
                View all <Glyph name="chev" size={14} />
              </Link>
            </div>
            <ul className="hcp-people">
              {covered.map((p) => (
                <li key={p.id}>
                  <FamilyAvatar relation={p.relation} gender={p.gender} age={age(p.dob)} size={42} />
                  <span className="hcp-name">
                    <b>{p.name}</b>
                    <small>
                      {age(p.dob)} {age(p.dob) === 1 ? 'year' : 'years'}
                    </small>
                  </span>
                  <span className="hcp-rel">{RELATION_LABEL[p.relation]}</span>
                </li>
              ))}
            </ul>
          </section>

          <a className="hcp-help" href={`tel:${HELPLINE_TEL}`}>
            <span className="hcp-helpic">
              <Glyph name="phone" size={20} />
            </span>
            <span>
              <b>Need cashless admission?</b>
              <small>Call {HELPLINE} · 24/7</small>
            </span>
            <Glyph name="chev" size={18} />
          </a>
        </div>
      </div>
    </div>
  )
}
