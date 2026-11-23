import { Moon, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { useDocumentLanguage } from '@/lib/i18n'
import { useTheme } from '@/lib/theme'
import { LOGO_SRC } from './brand'
import { API_MODE } from '@/api'

/**
 * Sign-in, activation and reset, laid out like the Provider Portal's sign-in: a dotted brand panel with the
 * logo and a one-line pitch on the left, the form in a card on the right (stacked on phones).
 */
export function AuthLayout({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children: ReactNode }) {
  useDocumentLanguage()
  const { theme, toggle } = useTheme()
  return (
    <div className="mp-login">
      <section className="cc-hero mp-login__brand">
        <img className="cc-hero__wm cc-hero__wm--center" src={LOGO_SRC} alt="" aria-hidden />
        <img className="mp-login__logo" src={LOGO_SRC} alt="Crescent Care" />
        <div className="mp-login__pitch">
          <h1 className="cc-h1">Member Portal</h1>
          <p className="cc-lede">See what you and your family are covered for, show your health card, and claim back what you paid, then follow it to payment.</p>
        </div>
        <p className="cc-note"><span className="cc-dot" />Powered by Crescent Care Pvt. Ltd.</p>
      </section>
      <main className="mp-login__panel">
        <div className="mp-login__theme">
          <button type="button" className="cc-btn cc-btn--secondary cc-btn--icon" onClick={toggle} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </button>
        </div>
        <div className="cc-card cc-card--stack mp-login__card">
          <div className="cc-card-head__title">
            <h2 className="cc-h2">{title}</h2>
            {sub ? <span className="cc-sub">{sub}</span> : null}
          </div>
          {children}
        </div>
        <p className="cc-sub m-0 text-center">Helpline 0800-00000 (9am–6pm, Mon–Sat)</p>
        {API_MODE === 'mock' ? (
          <p className="m-0 max-w-[440px] rounded-[var(--radius-tile)] border border-dashed border-line p-3 text-[12.5px] text-mute">
            Demo mode: no real data. Sign in with CNIC <span className="num font-mono">35202-1234567-1</span>, password <span className="num font-mono">Member@123</span>, code <span className="num font-mono">123456</span>.
          </p>
        ) : null}
      </main>
    </div>
  )
}
