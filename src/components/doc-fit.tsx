import { type CSSProperties, type KeyboardEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react'

interface DocFitProps {
  /** accessible name of the document region */
  label: string
  /** style of the A4 article (the prototype's inline document style) */
  style?: CSSProperties
  children: ReactNode
}

/**
 * Prototype .lt-fit: an A4-wide document (794px) scaled down to the width it has; tap (or Enter) shows it at full
 * size with scrolling, tap again to fit. Wide screens show it at full size and there is nothing to zoom.
 */
export function DocFit({ label, style, children }: DocFitProps) {
  const box = useRef<HTMLDivElement>(null)
  const doc = useRef<HTMLElement>(null)
  const [fit, setFit] = useState({ scale: 1, height: 0 })
  const [zoomed, setZoomed] = useState(false)

  useLayoutEffect(() => {
    const b = box.current
    const d = doc.current
    if (!b || !d) return
    // offsetWidth/offsetHeight ignore the transform, so these are the document's own A4 measurements
    const measure = () => {
      const scale = Math.min(1, b.clientWidth / d.offsetWidth)
      const height = d.offsetHeight
      setFit((f) => (f.scale === scale && f.height === height ? f : { scale, height }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(b)
    ro.observe(d)
    return () => ro.disconnect()
  }, [])

  const zoomable = fit.scale < 1
  const scale = zoomed || !zoomable ? 1 : fit.scale
  const toggle = () => zoomable && setZoomed((z) => !z)
  const onKey = (e: KeyboardEvent) => {
    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      toggle()
    }
  }

  return (
    <div
      ref={box}
      className={`lt-fit${zoomed ? ' zoomed' : ''}${zoomable ? '' : ' lt-static'}`}
      role="region"
      aria-label={label}
      // focusable so keyboard users can zoom and scroll the full-size document
      tabIndex={0}
      title={zoomable ? (zoomed ? 'Tap to fit' : 'Tap to zoom') : undefined}
      onClick={toggle}
      onKeyDown={onKey}
      style={scale < 1 && fit.height ? { height: Math.ceil(fit.height * scale) } : undefined}
    >
      <article ref={doc} className="lt" style={{ ...style, transform: scale < 1 ? `scale(${scale})` : undefined }}>
        {children}
      </article>
    </div>
  )
}
