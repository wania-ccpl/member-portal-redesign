import { AnimatePresence, motion } from 'motion/react'
import { type CSSProperties, type ChangeEvent, type DragEvent, type ReactNode, useState } from 'react'
import { toast } from 'sonner'
import type { FieldControlProps } from '@/components/fields'
import { Icon } from '@/components/icon'
import { EASE } from '@/components/motion'
import { SuccessTick } from '@/components/success-tick'
import { ACCEPT, checkFiles } from './claim-logic'
import '@/styles/claims.css'

interface FileDropProps {
  title: ReactNode
  hint: ReactNode
  files: File[]
  onChange: (files: File[]) => void
  /** from <Field> when the dropzone is a form field */
  control?: FieldControlProps
  style?: CSSProperties
}

const keyOf = (f: File) => `${f.name}-${f.size}-${f.lastModified}`

/**
 * Prototype .dropzone (click or drop files) with the picked files listed under it, each removable.
 * Files that are not PDF / PNG / JPG, are over 10MB, or go past 20 files are refused with a toast.
 */
export function FileDrop({ title, hint, files, onChange, control, style }: FileDropProps) {
  const [drag, setDrag] = useState(false)

  const add = (list: FileList | null) => {
    if (!list?.length) return
    // the same file picked twice is kept once
    const fresh = [...list].filter((f) => !files.some((x) => keyOf(x) === keyOf(f)))
    const { accepted, problems } = checkFiles(fresh, files.length)
    if (problems.length) toast.error(problems.join(' '))
    if (accepted.length) onChange([...files, ...accepted])
  }
  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    add(e.target.files)
    e.target.value = '' // the same file can be picked again after removing it
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDrag(false)
    add(e.dataTransfer.files)
  }

  return (
    <>
      <label
        className={drag ? 'dropzone drag' : 'dropzone'}
        style={style}
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
      >
        <Icon name="upload" />
        <b>{title}</b>
        <span className="small muted">{hint}</span>
        <input {...control} type="file" multiple accept={ACCEPT} className="sr-only" onChange={onPick} />
      </label>

      {files.length > 0 && (
        <ul className="stack" style={{ gap: 6, marginTop: 10 }}>
          <AnimatePresence initial={false}>
            {files.map((f, i) => (
              <motion.li
                key={keyOf(f)}
                className="tile row between"
                style={{ padding: '10px 14px' }}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE } }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
              >
                <div className="row" style={{ gap: 8, minWidth: 0 }}>
                  {/* added: a tick draws in beside the file */}
                  <SuccessTick size={18} />
                  <span className="small" style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                    {f.name}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '0 6px' }}
                  aria-label={`Remove ${f.name}`}
                  onClick={() => onChange(files.filter((_, k) => k !== i))}
                >
                  <Icon name="x" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </>
  )
}
