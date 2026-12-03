import { createLink } from '@tanstack/react-router'
import type { AnchorHTMLAttributes, Ref } from 'react'
import { Icon } from '@/components/icon'

function BackAnchor({ children, className, ref, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { ref?: Ref<HTMLAnchorElement> }) {
  return (
    <a ref={ref} {...rest} className={className ? `back-link ${className}` : 'back-link'}>
      <Icon name="back" size={16} /> {children}
    </a>
  )
}

/** Prototype back link ("‹ Back to claims"); takes typed router props: <BackLink to="/claims">Back to claims</BackLink> */
export const BackLink = createLink(BackAnchor)
