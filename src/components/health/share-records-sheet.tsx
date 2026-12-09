import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { messageOf } from '@/api'
import { useCreateRecordsShare, useRecordFile, useRevokeRecordsShare } from '@/api/queries'
import type { HealthRecord, Person, RecordsShare } from '@/api/types'
import { Glyph, Tile } from '@/components/app/glyph'
import { QrCode } from '@/components/qr-code'
import { Sheet } from '@/components/sheet'
import { date, dateTime, firstName } from '@/lib/format'
import { canShareFiles, shareFiles, whatsappUrl } from '@/lib/share-files'
import { useMediaQuery } from '@/lib/use-media-query'
import { BRAND } from '@/lib/whitelabel'

const DURATIONS = [
  [1, '1 hour'],
  [24, '24 hours'],
  [24 * 7, '7 days'],
] as const

/**
 * Share some of one person's records. Step 1: pick the records and how long the link stays open. Step 2: send the
 * link on WhatsApp, send the files themselves through the phone's share sheet, or let someone scan the QR (phones).
 * Anyone with the link or the QR can open and download those records until it expires or is stopped; that is
 * the point (family, a doctor), so the sheet says so plainly.
 */
export function ShareRecordsSheet({
  open,
  onClose,
  person,
  records,
}: {
  open: boolean
  onClose: () => void
  person: Person
  records: HealthRecord[]
}) {
  return (
    <Sheet open={open} onClose={onClose} label={`Share ${firstName(person.name)}'s records`} title={<b style={{ fontSize: 19 }}>Share records</b>}>
      {/* remounts on every open, so each opening starts at step 1 */}
      {open && <Body person={person} records={records} onClose={onClose} />}
    </Sheet>
  )
}

function Body({ person, records, onClose }: { person: Person; records: HealthRecord[]; onClose: () => void }) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set(records.map((r) => r.id)))
  const [hours, setHours] = useState<number>(24)
  const [share, setShare] = useState<RecordsShare | null>(null)
  const create = useCreateRecordsShare()
  const revoke = useRevokeRecordsShare()
  const name = firstName(person.name)

  const toggle = (id: string) =>
    setPicked((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const start = () =>
    create.mutate(
      { personId: person.id, recordIds: records.filter((r) => picked.has(r.id)).map((r) => r.id), hours },
      { onSuccess: setShare, onError: (e) => toast.error(messageOf(e)) },
    )

  if (share) {
    return (
      <Ready
        name={name}
        share={share}
        records={records}
        stopping={revoke.isPending}
        onStop={() =>
          revoke.mutate(share.token, {
            onSuccess: () => {
              toast.success('Link stopped. It no longer opens.')
              onClose()
            },
            onError: (e) => toast.error(messageOf(e)),
          })
        }
      />
    )
  }

  const all = picked.size === records.length
  return (
    <div className="m-sheet-body">
      <p className="m-sheet-text">
        Choose which of {name}'s records to share. Anyone you give the link or QR code to can open and download them, without signing in, until the link expires.
      </p>
      <div className="m-pick-head">
        <b>
          {picked.size} of {records.length} chosen
        </b>
        <button className="m-link" onClick={() => setPicked(all ? new Set() : new Set(records.map((r) => r.id)))}>
          {all ? 'Clear all' : 'Choose all'}
        </button>
      </div>
      <div className="m-pick">
        {records.map((r) => (
          <label key={r.id} className="m-pick-row">
            <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
            <span>
              <b>{r.title}</b>
              <small>
                {r.tag} · {date(r.date)}
              </small>
            </span>
          </label>
        ))}
      </div>
      <p className="m-sheet-h">Link stays open for</p>
      <div className="m-chips m-chips-flat" role="group" aria-label="Link stays open for">
        {DURATIONS.map(([h, label]) => (
          <button key={h} aria-pressed={hours === h} onClick={() => setHours(h)}>
            {label}
          </button>
        ))}
      </div>
      <button className="m-btn" style={{ marginTop: 18 }} onClick={start} disabled={picked.size === 0 || create.isPending}>
        <Glyph name="link" /> {create.isPending ? 'Making the link…' : 'Make a share link'}
      </button>
    </div>
  )
}

function Ready({
  name,
  share,
  records,
  stopping,
  onStop,
}: {
  name: string
  share: RecordsShare
  records: HealthRecord[]
  stopping: boolean
  onStop: () => void
}) {
  const phone = useMediaQuery('(max-width: 767px)')
  const chosen = useMemo(() => records.filter((r) => share.recordIds.includes(r.id)), [records, share.recordIds])
  const until = dateTime(share.expiresAt)
  const count = `${chosen.length} record${chosen.length === 1 ? '' : 's'}`
  const message = `${name}'s health records (${count}) from ${BRAND.name}. Open until ${until}: ${share.url}`
  const files = useFiles(chosen)
  const canSend = files !== null && canShareFiles(files)

  const sendFiles = async () => {
    if (!files) return
    try {
      await shareFiles(files, `${name}'s health records`, `${name}'s health records from ${BRAND.name}`)
    } catch (e) {
      toast.error(messageOf(e))
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(share.url)
      toast.success('Link copied')
    } catch {
      toast.error('Could not copy. Press and hold the link to copy it.')
    }
  }

  return (
    <div className="m-sheet-body">
      <p className="m-sheet-text">
        {count} ready to share. The link works until <b>{until}</b>.
      </p>

      <a className="m-srow" href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer">
        <Tile name="chat" tone="green" size={44} />
        <div>
          <b>Send the link on WhatsApp</b>
          <span>Pick a chat; they open the records from the link</span>
        </div>
      </a>

      {canSend && (
        <button className="m-srow m-srow-btn" onClick={() => void sendFiles()}>
          <Tile name="share" tone="blue" size={44} />
          <div>
            <b>Send the files</b>
            <span>Attach the {count} to WhatsApp or another app. They keep a copy.</span>
          </div>
        </button>
      )}

      {phone && (
        <div className="m-qr">
          <QrCode value={share.url} size={196} label={`QR code to open ${name}'s shared records`} />
          <b>Let someone scan this</b>
          <span>Their phone camera opens the {count}. No sign-in needed.</span>
        </div>
      )}

      <button className="m-srow m-srow-btn" onClick={() => void copy()}>
        <Tile name="link" tone="ink" size={44} />
        <div style={{ minWidth: 0 }}>
          <b>Copy link</b>
          <span className="m-ellipsis">{share.url}</span>
        </div>
      </button>

      <button className="m-btn m-btn-ghost" onClick={onStop} disabled={stopping}>
        <Glyph name="stop" /> {stopping ? 'Stopping…' : 'Stop sharing now'}
      </button>
      <p className="m-fine">Only share with people you trust. Stopping the link doesn't remove files already sent.</p>
    </div>
  )
}

/**
 * The chosen files, fetched as soon as the link is ready. Phones only let a page open the share sheet straight
 * from a tap, so the files must already be in hand when the member taps "Send the files". null while loading or
 * if a file couldn't be fetched (the button just doesn't show).
 */
function useFiles(records: HealthRecord[]): File[] | null {
  const { mutateAsync: fetchFile } = useRecordFile()
  const [files, setFiles] = useState<File[] | null>(null)
  useEffect(() => {
    let live = true
    Promise.all(records.map(async (r) => new File([await fetchFile(r.id)], r.fileName, { type: r.mime }))).then(
      (list) => live && setFiles(list),
      () => live && setFiles(null),
    )
    return () => {
      live = false
    }
  }, [records, fetchFile])
  return files
}
