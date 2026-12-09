import { useState } from 'react'
import type { Me, Policy } from '@/api/types'
import { HealthCardModal } from '@/components/health-card'
import { Icon } from '@/components/icon'
import { BRAND } from '@/lib/whitelabel'
import { FamilyAvatar } from '@/components/family-avatar'
import { GENDER_LABEL, age, date } from '@/lib/format'

/** Prototype profile .pf-card: logo box, avatar, the member's details and Download Card (opens the card). */
export function ProfileCard({ me, policy }: { me: Me; policy: Policy }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="card pf-card">
      <div className="pf-logo">
        <img src={BRAND.logo} alt="" style={{ height: 40 }} />
        <span className="pf-av" aria-hidden="true">
          <FamilyAvatar relation="self" gender={me.gender} age={age(me.dob)} size={72} />
        </span>
      </div>
      <dl className="pf-info">
        <div className="pf-wide">
          <dt>Name</dt>
          <dd>{me.name}</dd>
        </div>
        <div className="pf-wide">
          <dt>CNIC</dt>
          <dd>{me.cnicMasked}</dd>
        </div>
        <div className="pf-wide">
          <dt>Email</dt>
          <dd>{me.email}</dd>
        </div>
        <div>
          <dt>Contact</dt>
          <dd>{me.phoneMasked}</dd>
        </div>
        <div>
          <dt>Gender</dt>
          <dd>{GENDER_LABEL[me.gender]}</dd>
        </div>
        <div>
          <dt>Date of Birth</dt>
          <dd>{date(me.dob)}</dd>
        </div>
        <div>
          <dt>Age</dt>
          <dd>{age(me.dob)}</dd>
        </div>
      </dl>
      <button className="btn btn-primary btn-block" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Icon name="down" /> Download Card
      </button>
      <HealthCardModal me={me} policy={policy} open={open} onClose={() => setOpen(false)} />
    </section>
  )
}
