import qrcode from 'qrcode-generator'
import { useMemo } from 'react'

/** A QR code drawn as one SVG path (crisp at any size, prints well). */
export function QrCode({ value, size = 120, label }: { value: string; size?: number; label: string }) {
  const { d, n } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(value)
    qr.make()
    const count = qr.getModuleCount()
    let path = ''
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`
      }
    }
    return { d: path, n: count }
  }, [value])
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} shapeRendering="crispEdges" className="rounded-lg bg-white">
      <rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#121a26" />
    </svg>
  )
}
