import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { HealthRecord, ID, RecordTag } from '@/api/types'
import { Glyph, type GlyphName, Tile } from '@/components/app/glyph'
import type { OpenItem } from '@/components/claims/use-open-item'
import { Icon } from '@/components/icon'
import { Modal } from '@/components/modal'
import { ErrorState, LoadingCards } from '@/components/states'
import { date } from '@/lib/format'
import { downloadBlob } from '@/lib/share-files'

const LOOK: Record<RecordTag, [GlyphName, string]> = {
  'Lab report': ['flask', 'teal'],
  Prescription: ['pill', 'green'],
  'Discharge summary': ['hosp', 'violet'],
  'Medical report': ['doc', 'blue'],
  Invoice: ['receipt', 'amber'],
}

/** Records grouped by year, newest first. `trailing` adds a control to each row (a checkbox, a Download button). */
export function RecordList({
  records,
  onOpen,
  trailing,
}: {
  records: HealthRecord[]
  onOpen: (r: HealthRecord) => void
  trailing?: (r: HealthRecord) => ReactNode
}) {
  const years = [...new Set(records.map((r) => r.date.slice(0, 4)))]
  return (
    <div className="m-records">
      {years.map((y) => (
        <section key={y}>
          <h3 className="m-rec-year">{y}</h3>
          {records
            .filter((r) => r.date.startsWith(y))
            .map((r) => {
              const [icon, tone] = LOOK[r.tag]
              return (
                <div key={r.id} className="m-rec">
                  <button className="m-rec-main" onClick={() => onOpen(r)}>
                    <Tile name={icon} tone={tone} size={42} />
                    <div>
                      <b>{r.title}</b>
                      <span>
                        {r.tag} · {date(r.date)}
                      </span>
                      <small>{r.origin}</small>
                    </div>
                  </button>
                  {trailing?.(r)}
                </div>
              )
            })}
        </section>
      ))}
    </div>
  )
}

/**
 * One record's file in a pop-up, with Download. `load` fetches it (with the session, or through a shared link);
 * pass a stable function (a mutation's mutateAsync, or useCallback).
 */
export function RecordViewer({ viewer, load }: { viewer: OpenItem<HealthRecord>; load: (id: ID) => Promise<Blob> }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const r = viewer.item
  return (
    <Modal open={viewer.open} onClose={viewer.close} label={r?.title ?? ''} className="dd-panel" initialFocus={closeRef}>
      {r && <View key={r.id} record={r} load={load} onClose={viewer.close} closeRef={closeRef} />}
    </Modal>
  )
}

function View({
  record,
  load,
  onClose,
  closeRef,
}: {
  record: HealthRecord
  load: (id: ID) => Promise<Blob>
  onClose: () => void
  closeRef: React.RefObject<HTMLButtonElement | null>
}) {
  const [file, setFile] = useState<{ blob: Blob; url: string } | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)

  // shown from an object URL, released when the viewer closes
  useEffect(() => {
    let live = true
    let url: string | undefined
    load(record.id).then(
      (blob) => {
        if (!live) return
        url = URL.createObjectURL(blob)
        setFile({ blob, url })
      },
      (err: unknown) => live && setError(err),
    )
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [record.id, attempt, load])

  return (
    <>
      <div className="dd-bar">
        <div style={{ minWidth: 0 }}>
          <b>{record.title}</b> <span className="small muted">· {record.tag}</span>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => file && downloadBlob(file.blob, record.fileName)} disabled={!file}>
            <Glyph name="download" size={18} /> Download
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
        ) : file.blob.type.startsWith('image/') ? (
          <img src={file.url} alt={record.title} style={{ display: 'block', maxWidth: '100%', margin: '0 auto' }} />
        ) : (
          <iframe src={file.url} title={record.title} style={{ display: 'block', width: '100%', height: '70vh', border: 0 }} />
        )}
      </div>
    </>
  )
}
