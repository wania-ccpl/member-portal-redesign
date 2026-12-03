import { useState } from 'react'
import { toast } from 'sonner'
import { messageOf } from '@/api/errors'
import { useSendDocuments } from '@/api/queries'
import type { Claim } from '@/api/types'
import { Icon } from '@/components/icon'
import { FileDrop } from './file-drop'

/** Prototype V.claim "Action Needed" box: what is missing, an upload, and Submit Missing Documents. */
export function MissingDocuments({ claim: c }: { claim: Claim }) {
  const send = useSendDocuments(c.claimNo)
  const [files, setFiles] = useState<File[]>([])

  const submit = () => {
    if (send.isPending) return
    if (!files.length) {
      toast.error('Please add at least one document.')
      return
    }
    send.mutate(files, {
      onSuccess: () => {
        setFiles([])
        toast.success('Documents submitted successfully. Claim status updated to verification.')
      },
      onError: (err) => toast.error(messageOf(err)),
    })
  }

  return (
    <section className="card" style={{ borderLeft: '5px solid var(--alert-coral)' }}>
      <span className="pill t-warn">Action Needed</span>
      <h2 className="h2" style={{ marginTop: 10 }}>
        We need {c.missingDocuments.length} documents to complete this claim
      </h2>
      <ul className="stack" style={{ gap: 8, marginTop: 14 }}>
        {c.missingDocuments.map((m) => (
          <li key={m} className="tile row">
            <Icon name="file" size={18} style={{ color: 'var(--alert-coral)', flexShrink: 0 }} />
            <span className="grow" style={{ fontWeight: 600 }}>
              {m}
            </span>
          </li>
        ))}
      </ul>

      <FileDrop
        style={{ marginTop: 16 }}
        title="Upload required documents"
        hint="Photos, receipts or PDF up to 10MB"
        files={files}
        onChange={(next) => {
          if (next.length > files.length) toast('Document attached. Click Send to submit.')
          setFiles(next)
        }}
      />

      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn btn-coral" onClick={submit} disabled={send.isPending}>
          <Icon name="upload" /> {send.isPending ? 'Sending…' : 'Submit Missing Documents'}
        </button>
      </div>
    </section>
  )
}
