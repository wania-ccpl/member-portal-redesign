import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useHealthRecords, useMe, useRecordFile } from '@/api/queries'
import type { HealthRecord, Person } from '@/api/types'
import { Glyph, Tile } from '@/components/app/glyph'
import { SoonSheet, SosButton } from '@/components/app/sheets'
import { useOpenItem } from '@/components/claims/use-open-item'
import { FamilyAvatar } from '@/components/family-avatar'
import { RecordList, RecordViewer } from '@/components/health/record-list'
import { ShareRecordsSheet } from '@/components/health/share-records-sheet'
import { openDrawer } from '@/components/home/navy-home'
import { ErrorState, LoadingCards } from '@/components/states'
import { RELATION_LABEL, age, firstName } from '@/lib/format'

export const Route = createFileRoute('/_app/health')({
  staticData: { title: 'My Health', back: false, tabbar: true, band: true },
  component: Screen,
})

/**
 * My health: one folder per family member with their records gathered over time (documents sent with claims,
 * Lab at Doorstep reports), which the member can share on WhatsApp or by QR, and the health tools.
 * Adding a report of their own is still to come.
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
          <SosButton className="nv-sos m-bar-sos" />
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
          <Folder person={open} onAdd={() => setSoon(true)} />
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

/** One person's records, newest first, with Share (WhatsApp / QR) and a viewer. */
function Folder({ person, onAdd }: { person: Person; onAdd: () => void }) {
  const { data: records, error, refetch } = useHealthRecords(person.id)
  const { mutateAsync: fetchFile } = useRecordFile()
  const viewer = useOpenItem<HealthRecord>()
  const [sharing, setSharing] = useState(false)
  const name = firstName(person.name)

  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (!records) return <LoadingCards count={3} />
  if (records.length === 0) {
    return (
      <div className="m-empty">
        <FamilyAvatar relation={person.relation} gender={person.gender} age={age(person.dob)} size={64} />
        <b>{name}'s folder is empty</b>
        <span>Lab reports from Lab at Doorstep and documents sent with claims will appear here by themselves. You can also add a photo or PDF of any report.</span>
        <button className="m-btn" onClick={onAdd}>
          <Glyph name="plus" /> Add a report
        </button>
      </div>
    )
  }
  return (
    <>
      <div className="m-folder-head">
        <FamilyAvatar relation={person.relation} gender={person.gender} age={age(person.dob)} size={48} />
        <div>
          <b>{name}'s records</b>
          <span>
            {records.length} document{records.length === 1 ? '' : 's'} · {RELATION_LABEL[person.relation]}
          </span>
        </div>
      </div>
      <div className="m-folder-acts">
        <button className="m-btn" onClick={() => setSharing(true)}>
          <Glyph name="share" /> Share records
        </button>
        <button className="m-btn m-btn-ghost" onClick={onAdd}>
          <Glyph name="plus" /> Add a report
        </button>
      </div>
      <RecordList records={records} onOpen={viewer.show} />
      <RecordViewer viewer={viewer} load={fetchFile} />
      <ShareRecordsSheet open={sharing} onClose={() => setSharing(false)} person={person} records={records} />
    </>
  )
}
