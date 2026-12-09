import { type RefObject, useEffect, useRef, useState } from 'react'
import { API_MODE } from '@/api'
import { useDocumentFile, useHospitals, useMe } from '@/api/queries'
import type { Claim, ClaimDocument } from '@/api/types'
import { Icon } from '@/components/icon'
import { Modal } from '@/components/modal'
import { ErrorState, LoadingCards } from '@/components/states'
import { age, amount, date } from '@/lib/format'
import type { OpenItem } from './use-open-item'
import { BRAND } from '@/lib/whitelabel'

/** Prototype openDoc(): one claim document in a pop-up, with Print. */
export function DocumentModal({ claim, viewer }: { claim: Claim; viewer: OpenItem<ClaimDocument> }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const doc = viewer.item
  return (
    <Modal open={viewer.open} onClose={viewer.close} label={doc?.name ?? ''} className="dd-panel" initialFocus={closeRef}>
      {doc && <DocumentView key={doc.id} claim={claim} doc={doc} onClose={viewer.close} closeRef={closeRef} />}
    </Modal>
  )
}

interface ViewProps {
  claim: Claim
  doc: ClaimDocument
  onClose: () => void
  closeRef: RefObject<HTMLButtonElement | null>
}

function DocumentView({ claim, doc, onClose, closeRef }: ViewProps) {
  const { mutateAsync: fetchFile } = useDocumentFile()
  const [file, setFile] = useState<{ url: string; type: string } | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)
  const paperRef = useRef<HTMLElement>(null)

  // The file comes with the session token, so it is shown from an object URL, released when the viewer closes.
  useEffect(() => {
    let live = true
    let url: string | undefined
    fetchFile(doc.id).then(
      (blob) => {
        if (!live) return
        url = URL.createObjectURL(blob)
        setFile({ url, type: blob.type })
      },
      (err: unknown) => live && setError(err),
    )
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [doc.id, attempt, fetchFile])

  const print = () => {
    const d = paperRef.current
    if (!d) return
    d.classList.add('printme')
    document.body.classList.add('printing')
    window.print()
    document.body.classList.remove('printing')
    d.classList.remove('printme')
  }

  return (
    <>
      <div className="dd-bar">
        <div className="row" style={{ gap: 10, minWidth: 0 }}>
          <Icon name="file" size={18} style={{ color: 'var(--brand)', flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <b>{doc.name}</b> <span className="small muted">· {doc.tag}</span>
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-secondary" onClick={print} disabled={!file}>
            <Icon name="print" /> Print
          </button>
          <button ref={closeRef} className="btn btn-icon" style={{ width: 38, height: 38 }} onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
      </div>
      <div className="dd-body">
        {error ? (
          <ErrorState
            error={error}
            onRetry={() => {
              setError(null)
              setAttempt((n) => n + 1)
            }}
          />
        ) : !file ? (
          <LoadingCards count={1} />
        ) : (
          <article ref={paperRef} className="demodoc">
            {/* the demo API has no real files: show the prototype's sample document instead */}
            {API_MODE === 'mock' ? (
              <DemoDoc claim={claim} doc={doc} />
            ) : file.type.startsWith('image/') ? (
              <img src={file.url} alt={doc.name} style={{ display: 'block', maxWidth: '100%', margin: '0 auto' }} />
            ) : (
              <iframe src={file.url} title={doc.name} style={{ display: 'block', width: '100%', height: '70vh', border: 0 }} />
            )}
          </article>
        )}
      </div>
    </>
  )
}

/** Prototype demoDoc(): a sample invoice or document page for the demo. */
function DemoDoc({ claim: c, doc }: { claim: Claim; doc: ClaimDocument }) {
  const { data: me } = useMe()
  const { data: hospitals } = useHospitals()
  const p = me?.people.find((x) => x.id === c.patientId)
  const h = hospitals?.find((x) => c.place.startsWith(x.name))
  const addr = h ? `${h.area}, ${h.city} · ${h.phone}` : 'Lahore'
  const t = c.claimed

  const head = (title: string) => (
    <>
      <div className="dd-head">
        <div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>{c.place}</div>
          <div className="small muted">{addr}</div>
        </div>
        <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--brand)' }}>{title}</div>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          margin: '14px 0',
          paddingBottom: 12,
          borderBottom: '1px solid #e5e7eb',
          fontSize: 12.5,
        }}
      >
        <div>
          <b>Patient:</b> {p?.name} ({p?.gender === 'F' ? 'Female' : 'Male'}, {p ? age(p.dob) : ''} yrs)
        </div>
        <div>
          <b>Date:</b> {date(c.treatmentDate)} | <b>Ref:</b> {c.claimNo}
        </div>
      </div>
    </>
  )

  if (doc.tag !== 'Invoice') {
    return (
      <>
        {head('DOCUMENT PREVIEW')}
        <p style={{ margin: '20px 0' }}>{doc.name}: Verified claim document on file with {BRAND.name}.</p>
      </>
    )
  }

  const split = c.claimType === 'OPD' ? [0.35, 0.45] : [0.25, 0.5]
  const a = Math.round(t * split[0]!)
  const b = Math.round(t * split[1]!)
  const lines: [string, number][] =
    c.claimType === 'OPD'
      ? [['Doctor Consultation Fee', a], ['Pharmacy & Medicines', b], ['Diagnostic Screening', t - a - b]]
      : [['Room and Board Charges', a], ['Surgeon and OT Fees', b], ['Medicines and Consumables', t - a - b]]

  return (
    <>
      {head('OFFICIAL INVOICE')}
      <table className="dd-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Description</th>
            <th className="r">Amount (PKR)</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(([d, v], i) => (
            <tr key={d}>
              <td>{i + 1}</td>
              <td>{d}</td>
              <td className="r">{amount(v)}</td>
            </tr>
          ))}
          <tr style={{ fontWeight: 800, borderTop: '2px solid #111827' }}>
            <td />
            <td>Total Paid</td>
            <td className="r">{amount(t)}</td>
          </tr>
        </tbody>
      </table>
      <div style={{ marginTop: 24, textAlign: 'right' }}>
        <b>Authorized Signature &amp; Stamp</b>
        <br />
        <span className="small muted">Accounts Dept.</span>
      </div>
    </>
  )
}
