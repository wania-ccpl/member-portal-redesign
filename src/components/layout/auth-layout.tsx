import { type ReactNode, useEffect } from 'react'
import { API_MODE } from '@/api'
import { Icon } from '@/components/icon'
import { LOGO } from '@/lib/assets'
import { useTheme } from '@/lib/theme'

/**
 * Sign-in, activation and reset (after the "Login – Desktop / Mobile" reference). Laptops: a brand panel on the left
 * and the form card on the right. Phones and tablets: the form card alone, centred, with the logo at its top.
 * The form itself (fields, links and buttons) comes from each page and is unchanged.
 */
export function AuthLayout({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  useEffect(() => {
    document.title = `${title} · Crescent Care Member Portal`
  }, [title])

  return (
    <main id="main" className="m-auth">
      {/* the room: soft lights and a faint grid; on laptops the lights drift and the grid slides (refresh.css) */}
      <div className="m-auth-bg" aria-hidden="true">
        <span className="m-auth-blob b1" />
        <span className="m-auth-blob b2" />
        <span className="m-auth-blob b3" />
      </div>

      {/* laptops only: what the portal does, in a sentence */}
      <section className="m-auth-show" aria-label="About Crescent Care Member Portal">
        <div className="m-auth-brand">
          <span className="m-auth-mark">
            <img src={LOGO} alt="" />
          </span>
          <b>Crescent Care</b>
        </div>
        <div className="m-auth-pitch">
          <div className="m-auth-float" aria-hidden="true">
            <div className="m-auth-glass f1">
              <small>Panel hospitals</small>
              <b>Cashless care</b>
            </div>
            <div className="m-auth-glass f2">
              <small>Claim status</small>
              <svg viewBox="0 0 214 34" width="214" height="34">
                <path d="M0 18H60L70 6L82 30L92 12L100 18H214" />
              </svg>
            </div>
          </div>
          <h2>
            Your health cover, <span>always with you.</span>
          </h2>
          <p>Track claims, view your health card and talk to a doctor, all in one place.</p>
          <ul className="m-auth-chips">
            <li>Claims</li>
            <li>Health card</li>
            <li>Doctor Online</li>
          </ul>
        </div>
        <p className="m-auth-foot">Health cover for you and your family</p>
      </section>

      <div className="m-auth-main">
        <div className="m-auth-sheet">
          {/* Light / Dark: the portal's own setting, so the choice carries on after signing in */}
          <button
            type="button"
            className="m-auth-mode"
            onClick={toggle}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={dark ? 'Light mode' : 'Dark mode'}
          >
            <Icon name={dark ? 'sun' : 'moon'} size={18} />
          </button>
          <div className="m-auth-head">
            <div className="m-logo-disc">
              <img src={LOGO} alt="Crescent Care" />
            </div>
            <h1>{title}</h1>
            {sub && <p className="m-auth-lead">{sub}</p>}
          </div>
          <div className="m-auth-form">{children}</div>
          {API_MODE === 'mock' && <p className="m-auth-demo">Demo: CNIC 35202-1234567-1, password Member@123. To activate or reset, use name Ahmed Raza.</p>}
          <p className="m-auth-help">
            <span className="m-auth-secure">
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              Secure, encrypted login
            </span>
            <span>
              Need help? Call <b>021 111 112 275</b>
            </span>
          </p>
        </div>
      </div>
    </main>
  )
}
