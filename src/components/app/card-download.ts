/*
  Download the health card as a PNG image (only the card, not the page). The card is drawn on a canvas at print size
  (85.6 x 54 mm at about 300 dpi), with the same fields as the printed Crescent Care card.
*/
import type { Me, Policy } from '@/api/types'
import { cardBenefits, cardNo } from '@/components/health-card'
import { LOGO } from '@/lib/assets'
import { dmy } from '@/lib/format'

const W = 1012
const H = 638

const load = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })

export async function downloadCard(me: Me, p: Policy, insurerLogo?: string | null) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const round = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
  }
  // card and the three-colour stripe
  g.fillStyle = '#ffffff'
  round(0, 0, W, H, 36)
  g.fill()
  g.save()
  round(0, 0, W, H, 36)
  g.clip()
  ;[['#e0382b', 0], ['#1e9e5a', 1], ['#1d3bb8', 2]].forEach(([col, i]) => {
    g.fillStyle = col as string
    g.fillRect(0, ((i as number) * H) / 3, 70, H / 3 + 1)
  })
  g.restore()

  const X = 100
  const logo = await load(LOGO)
  if (logo) g.drawImage(logo, X, 30, 74, 74)
  g.fillStyle = '#111827'
  g.font = 'bold 20px Arial'
  g.fillText('Crescent Care (Pvt) Ltd', X, 126)
  const ins = insurerLogo ? await load(insurerLogo) : null
  if (ins) {
    const h = 90
    const w = Math.min(220, (ins.width / ins.height) * h)
    g.drawImage(ins, W - 40 - w, 28, w, h)
  } else {
    g.font = 'bold 26px Arial'
    g.textAlign = 'right'
    g.fillText(p.insurer, W - 40, 80)
    g.textAlign = 'left'
  }
  g.fillStyle = '#e0382b'
  g.fillRect(X, 140, W - X - 40, 5)

  const text = (s: string, x: number, y: number, font: string, color = '#111827', align: CanvasTextAlign = 'left') => {
    g.font = font
    g.fillStyle = color
    g.textAlign = align
    g.fillText(s, x, y)
    g.textAlign = 'left'
  }
  text(p.policyNo, X, 190, 'bold 30px Arial')
  text(me.name, X, 238, 'bold 36px Arial')
  text(p.company ?? 'Personal policy', X, 278, '28px Arial', '#374151')
  text('Effective Date', W - 260, 238, '22px Arial', '#4b5563', 'right')
  text(dmy(p.startDate), W - 260, 274, 'bold 28px Arial', '#111827', 'right')
  text('Expiry Date', W - 40, 238, '22px Arial', '#4b5563', 'right')
  text(dmy(p.endDate), W - 40, 274, 'bold 28px Arial', '#111827', 'right')

  text('Card No', X, 340, '28px Arial', '#374151')
  text(cardNo(me, p.id), X + 200, 340, 'bold 28px Arial')
  text('Policy Type', X, 382, '28px Arial', '#374151')
  text('Takaful', X + 200, 382, 'bold 28px Arial')

  text('BENEFITS COVERED', X, 452, 'bold 26px Arial', '#e0382b')
  const colW = (W - X - 40) / 2
  cardBenefits(p).forEach(([k, v], i) => {
    const cx = X + (i % 2) * (colW + 10)
    const cy = 500 + Math.floor(i / 2) * 44
    text(k, cx, cy, '26px Arial', '#374151')
    text(v, cx + colW - 30, cy, 'bold 26px Arial', '#111827', 'right')
  })

  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'))
  if (!blob) throw new Error('The card image could not be made')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Crescent-Care-card-${cardNo(me, p.id) || p.policyNo}.png`.replace(/[^\w.-]+/g, '-')
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
