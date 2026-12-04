import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useMe } from '@/api/queries'
import { Glyph, Tile } from '@/components/app/glyph'
import { SoonSheet } from '@/components/app/sheets'
import { FamilyAvatar } from '@/components/family-avatar'
import { openDrawer } from '@/components/home/mobile-home'
import { LoadingCards } from '@/components/states'
import { RELATION_LABEL, age, firstName } from '@/lib/format'

export const Route = createFileRoute('/_app/health')({
  staticData: { title: 'My Health', back: false, tabbar: true, band: true },
  component: Screen,
})

/**
 * My health: one folder per family member (the records vault fills these: lab reports, prescriptions, discharge
 * summaries) and the health tools. Storing files needs the backend, so a folder opens empty for now.
 */
function Screen() {
  const { data: me } = useMe()
  const [soon, setSoon] = useState(false)
  const [folder, setFolder] = useState<string | null>(null)
  if (!me) return <LoadingCards count={2} />
  const open = me.people.find((p) => p.id === folder)
  return (
    <div className="m-page">
      <header className="m-ph">
        <div className="m-bar">
          <button className="m-glass" onClick={openDrawer} aria-label="Open menu">
            <Glyph name="menu" />
          </button>
        </div>
        <h1>My health</h1>
        <p>A folder for each family member: reports, prescriptions, discharge summaries</p>
      </header>

      {open ? (
        <>
          <div className="m-crumb">
            <button className="m-link" onClick={() => setFolder(null)}>
              <Glyph name="back" size={18} /> All folders
            </button>
          </div>
          <div className="m-empty">
            <FamilyAvatar relation={open.relation} gender={open.gender} age={age(open.dob)} size={64} />
            <b>{firstName(open.name)}'s folder is empty</b>
            <span>Lab reports from Lab at Doorstep will appear here by themselves. You can also add a photo or PDF of any report.</span>
            <button className="m-btn" onClick={() => setSoon(true)}>
              <Glyph name="plus" /> Add a report
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 className="m-h2">Health records</h2>
          <div className="m-folders">
            {me.people.map((p) => (
              <button key={p.id} className="m-folder" onClick={() => setFolder(p.id)}>
                <FamilyAvatar relation={p.relation} gender={p.gender} age={age(p.dob)} size={44} />
                <div>
                  <b>{firstName(p.name)}</b>
                  <span>{RELATION_LABEL[p.relation]}</span>
                </div>
              </button>
            ))}
          </div>
          <h2 className="m-h2">Health tools</h2>
          <div className="m-tools">
            <Link className="m-tool" to="/bmi">
              <Tile name="scale" tone="teal" size={46} />
              <div>
                <b>BMI calculator</b>
                <span>Height and weight</span>
              </div>
            </Link>
            <button className="m-tool" onClick={() => setSoon(true)}>
              <Tile name="scan" tone="green" size={46} />
              <div>
                <b>AI Vitals</b>
                <span>Coming soon</span>
              </div>
            </button>
          </div>
        </>
      )}

      <SoonSheet
        open={soon}
        title="Coming soon"
        text="Uploading reports and the AI Vitals face scan are on the way. We will let you know as soon as they are ready."
        onClose={() => setSoon(false)}
      />
    </div>
  )
}
