import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ApiError, api, messageOf } from '@/api'
import { useSharedRecords } from '@/api/queries'
import type { HealthRecord, ID } from '@/api/types'
import { Glyph } from '@/components/app/glyph'
import { useOpenItem } from '@/components/claims/use-open-item'
import { RecordList, RecordViewer } from '@/components/health/record-list'
import { ErrorState, LoadingCards } from '@/components/states'
import { dateTime } from '@/lib/format'
import { downloadBlob } from '@/lib/share-files'
import { BRAND } from '@/lib/whitelabel'

/**
 * Public page for a shared-records link (sent on WhatsApp or scanned from the QR). No sign-in: the token in the
 * address is the key. Shows first names and the chosen records only, until the link expires or is stopped.
 */
export const Route = createFileRoute('/shared/$token')({
  component: Page,
})

function Page() {
  const { token } = Route.useParams()
  const { data, error, refetch } = useSharedRecords(token)
  const viewer = useOpenItem<HealthRecord>()
  const [busy, setBusy] = useState(false)
  const load = useCallback((id: ID) => api.sharedRecordFile(token, id), [token])

  useEffect(() => {
    document.title = `Shared health records · ${BRAND.name}`
  }, [])

  const save = async (records: HealthRecord[]) => {
    setBusy(true)
    try {
      for (const r of records) downloadBlob(await load(r.id), r.fileName)
    } catch (e) {
      toast.error(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  const gone = error instanceof ApiError && error.status === 404
  return (
    <main id="main" className="m-page m-shared">
      <header className="m-ph is-plain">
        <div className="m-brand">
          <img src={BRAND.logo} alt="" /> {BRAND.name}
        </div>
        <h1>{data ? `${data.personName}'s health records` : 'Shared health records'}</h1>
        {data && (
          <p>
            Shared by {data.sharedBy} · open until {dateTime(data.expiresAt)}
          </p>
        )}
      </header>

      {gone ? (
        <div className="m-empty">
          <Glyph name="clock" size={40} />
          <b>This link has expired or was stopped</b>
          <span>Ask the person who shared it to send a new link or QR code.</span>
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <LoadingCards count={3} />
      ) : (
        <>
          <div className="m-folder-acts">
            <button className="m-btn" onClick={() => void save(data.records)} disabled={busy}>
              <Glyph name="download" /> {busy ? 'Downloading…' : `Download all (${data.records.length})`}
            </button>
          </div>
          <RecordList
            records={data.records}
            onOpen={viewer.show}
            trailing={(r) => (
              <button className="m-glass m-rec-dl" onClick={() => void save([r])} disabled={busy} aria-label={`Download ${r.title}`}>
                <Glyph name="download" size={20} />
              </button>
            )}
          />
          <RecordViewer viewer={viewer} load={load} />
          <p className="m-fine" style={{ margin: '18px 16px 0' }}>
            Medical records are private. Keep them safe and share them only with people who need them.
          </p>
        </>
      )}
    </main>
  )
}
