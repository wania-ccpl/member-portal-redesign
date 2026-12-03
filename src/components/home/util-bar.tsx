import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { EASE } from '@/components/motion'

/** Share of `limit` used, 0-100 (prototype: Math.min(100, Math.round(used / limit * 100))). */
export const percent = (used: number, limit: number) => (limit ? Math.min(100, Math.round((used / limit) * 100)) : 0)

/** Prototype .util-bar-track / .util-bar-fill; the fill grows with a transform instead of a width change. */
export function UtilBar({ pct, style }: { pct: number; style?: CSSProperties }) {
  return (
    <div className="util-bar-track" style={style} aria-hidden="true">
      <motion.div
        className="util-bar-fill"
        style={{ transformOrigin: 'left' }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: pct / 100 }}
        transition={{ duration: 0.8, ease: EASE }}
      />
    </div>
  )
}
