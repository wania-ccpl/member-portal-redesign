/*
  White label: the bar an admin sees while looking at this portal from the white-label Admin portal.
  "Viewing as" (opened from an account) only offers the way back. "Preview" (opened from a partner's looks) also
  switches between the looks and approves the one on screen, which makes it live for every member of that partner.
  The server checks every request; this bar only sends them.
*/
import { useState } from 'react'
import { toast } from 'sonner'
import { WL } from '@/lib/whitelabel'

async function send(url: string, body: object = {}): Promise<{ redirect?: string }> {
  // X-WL: the server refuses writes without it (a page on another site cannot add the header)
  const r = await fetch(url, { method: 'POST', headers: { 'X-WL': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const reply = (await r.json().catch(() => ({}))) as { detail?: string; redirect?: string }
  if (!r.ok) throw new Error(reply.detail || 'That did not work. Try again.')
  return reply
}

export function PreviewBar() {
  const [busy, setBusy] = useState(false)
  if (!WL?.viewing) return null
  const preview = WL.preview

  const run = (work: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    work().catch((e: Error) => {
      toast.error(e.message)
      setBusy(false)
    })
  }
  const show = (n: number) => run(async () => {
    await send('/api/preview/option', { option: n })
    window.location.reload()
  })
  const approve = () => run(async () => {
    const { redirect } = await send('/api/preview/apply')
    window.location.assign(redirect || '/back-to-admin')
  })

  return (
    <div className="wl-bar no-print" role="region" aria-label="Preview">
      <span className="wl-bar-label">{preview ? 'Previewing Member Portal' : `Viewing as ${WL.name}`}</span>
      {preview && preview.options.length > 1 &&
        preview.options.map((o) => (
          <button key={o.n} type="button" className="wl-pill" aria-pressed={o.n === preview.n} disabled={busy} onClick={() => o.n !== preview.n && show(o.n)}>
            {o.n}. {o.name}
          </button>
        ))}
      {preview && preview.options.length === 1 && <span className="wl-bar-label wl-bar-dim">{preview.options[0]?.name}</span>}
      {preview && (
        <button type="button" className="wl-pill wl-approve" disabled={busy} onClick={approve}>
          Approve and apply
        </button>
      )}
      <a className="wl-pill" href="/back-to-admin">
        Back to Admin
      </a>
    </div>
  )
}
