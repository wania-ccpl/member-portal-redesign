/*
  Pick claim documents from the phone camera or files, and tag each one (Invoice, Prescription …).
  Limits from the scope document: up to 10 files, 10 MB each, PDF, JPG or PNG. With the live API each
  file goes to storage through a short-lived signed upload link; the mock keeps only name, size and tag.
*/
import { Camera, FileText, Trash2, Upload } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { DocTag } from '@/api/types'

export interface PickedDoc {
  key: string
  name: string
  sizeKb: number
  tag: DocTag
  file: File
}

export const MAX_FILES = 10
export const MAX_MB = 10
const ACCEPT = ['application/pdf', 'image/jpeg', 'image/png']

export const TAGS: { value: DocTag; label: string }[] = [
  { value: 'invoice', label: 'Invoice / bill' },
  { value: 'prescription', label: 'Prescription' },
  { value: 'lab_report', label: 'Lab report' },
  { value: 'medical_report', label: 'Medical report' },
  { value: 'discharge_summary', label: 'Discharge summary' },
]

/** Validate picked files against the limits; returns the accepted docs and one message per rejected file. */
export function acceptFiles(files: File[], existing: number): { docs: PickedDoc[]; errors: string[] } {
  const docs: PickedDoc[] = []
  const errors: string[] = []
  for (const f of files) {
    if (existing + docs.length >= MAX_FILES) { errors.push(`You can add up to ${MAX_FILES} files.`); break }
    if (!ACCEPT.includes(f.type)) { errors.push(`${f.name}: use a PDF, JPG or PNG.`); continue }
    if (f.size > MAX_MB * 1024 * 1024) { errors.push(`${f.name}: larger than ${MAX_MB} MB.`); continue }
    docs.push({ key: `${f.name}-${f.size}-${f.lastModified}-${Math.random().toString(36).slice(2, 7)}`, name: f.name, sizeKb: Math.max(1, Math.round(f.size / 1024)), tag: 'invoice', file: f })
  }
  return { docs, errors }
}

export function DocumentPicker({ value, onChange, error }: { value: PickedDoc[]; onChange: (docs: PickedDoc[]) => void; error?: string | null }) {
  const files = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const [problems, setProblems] = useState<string[]>([])
  const helpId = useId()

  function add(list: FileList | null) {
    if (!list) return
    const { docs, errors } = acceptFiles(Array.from(list), value.length)
    setProblems(errors)
    if (docs.length) onChange([...value, ...docs])
  }

  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" className="mp-btn mp-btn--secondary" onClick={() => camera.current?.click()} aria-describedby={helpId}><Camera />Take a photo</button>
        <button type="button" className="mp-btn mp-btn--secondary" onClick={() => files.current?.click()} aria-describedby={helpId}><Upload />Choose files</button>
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        <input ref={files} type="file" accept={ACCEPT.join(',')} multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
      </div>
      <p id={helpId} className="mp-help">PDF, JPG or PNG · up to {MAX_FILES} files · {MAX_MB} MB each. Make sure names, dates and amounts are readable.</p>
      {[...problems, ...(error ? [error] : [])].map((p) => <p key={p} className="mp-help mp-help--error" role="alert">{p}</p>)}
      {value.length ? (
        <ul className="m-0 grid gap-2 p-0">
          {value.map((d) => (
            <li key={d.key} className="mp-tile flex list-none flex-wrap items-center gap-3 !py-2.5">
              <FileText className="size-5 flex-none text-link" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-ink">{d.name}</span>
                <span className="block text-[12.5px] text-mute">{d.sizeKb} KB</span>
              </span>
              <select
                className="mp-field !min-h-9 !w-auto !px-2.5 !text-[13.5px]"
                aria-label={`What is ${d.name}?`}
                value={d.tag}
                onChange={(e) => onChange(value.map((x) => (x.key === d.key ? { ...x, tag: e.target.value as DocTag } : x)))}
              >
                {TAGS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <button type="button" className="mp-btn mp-btn--ghost !min-h-9 !px-2 text-danger-ink" aria-label={`Remove ${d.name}`} onClick={() => onChange(value.filter((x) => x.key !== d.key))}>
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
