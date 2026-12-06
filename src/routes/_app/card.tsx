import { Link, createFileRoute } from '@tanstack/react-router'
import { useCurrentPolicy, useLogoSrc } from '@/api/queries'
import { downloadCard } from '@/components/app/card-download'
import { toast } from 'sonner'
import { CardFlip } from '@/components/app/card-flip'
import { Glyph, Tile } from '@/components/app/glyph'
import { SosButton } from '@/components/app/sheets'
import { FamilyAvatar } from '@/components/family-avatar'
import { ErrorState, LoadingCards } from '@/components/states'
import { RELATION_LABEL, age } from '@/lib/format'
import { openDrawer } from '@/components/home/navy-home'

export const Route = createFileRoute('/_app/card')({
  staticData: { title: 'My Health Card', back: false, tabbar: true, band: true },
  component: Screen,
})

/** The centre tab: the card for each policy (flips to the family), and who it covers. */
function Screen() {
  const { me, policy, policies, setPolicyId, error, refetch } = useCurrentPolicy()
  const logo = useLogoSrc(policy?.insurerLogoUrl)
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (!me || !policy) return <LoadingCards count={2} />
  const covered = me.people.filter((p) => p.cards.some((c) => c.policyId === policy.id))
  const share = async () => {
    const text = `Crescent Care health card: ${me.name}, ${policy.policyNo}`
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
          <button className="m-glass" onClick={openDrawer} aria-label="Open menu">
            <Glyph name="menu" />
          </button>
          <SosButton className="nv-sos m-bar-sos" />
        </div>
        <h1>My health card</h1>
        <p>Show it at the hospital desk for cashless care</p>
        {policies.length > 1 && (
          <div className="m-seg" role="group" aria-label="Policy">
            {policies.map((p) => (
              <button key={p.id} aria-pressed={p.id === policy.id} onClick={() => setPolicyId(p.id)}>
                {p.insurer}
              </button>
            ))}
          </div>
        )}
      </header>
      <div className="m-cardwrap is-tab">
        <CardFlip key={policy.id} me={me} policy={policy} />
        <div className="m-cardmeta">
          <span>Tap to flip</span>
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
          <div key={p.id} className="m-fam">
            <FamilyAvatar relation={p.relation} gender={p.gender} age={age(p.dob)} size={42} />
            <div>
              <b>{p.name}</b>
              <span>
                {RELATION_LABEL[p.relation]} · {age(p.dob)} {age(p.dob) === 1 ? 'year' : 'years'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
