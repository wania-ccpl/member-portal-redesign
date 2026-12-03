import { type CSSProperties, type ReactNode, useState } from 'react'
import { useLogoSrc } from '@/api/queries'

interface InsurerLogoProps {
  /** Policy.insurerLogoUrl / SalientFeatures.insurerLogoUrl */
  url: string | null | undefined
  insurer: string
  className?: string
  style?: CSSProperties
  /** shown when the policy has no logo, or it fails to load */
  fallback: ReactNode
}

/** The selected policy's insurer (partner) logo (decisions.md Q12-14), or the fallback. */
export function InsurerLogo({ url, insurer, className, style, fallback }: InsurerLogoProps) {
  const src = useLogoSrc(url)
  const [failed, setFailed] = useState<string | null>(null)
  if (!src || failed === src) return <>{fallback}</>
  return <img src={src} alt={insurer} className={className} style={style} onError={() => setFailed(src)} />
}
