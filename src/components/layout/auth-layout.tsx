import { type ReactNode, useEffect } from 'react'
import { API_MODE } from '@/api'
import { LOGO } from '@/lib/assets'

/** Prototype authWrapper(): the centred sign-in card. */
export function AuthLayout({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Crescent Care Member Portal`
  }, [title])

  return (
    <main id="main" style={{ minHeight: '90vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      <div className="card stack" style={{ width: 'min(440px, 100%)', padding: '36px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src={LOGO} alt="Crescent Care" style={{ height: 38 }} />
          <div>
            <b style={{ fontSize: 16, display: 'block' }}>Crescent Care</b>
            <span className="small muted">Member Portal</span>
          </div>
        </div>
        <div style={{ marginTop: 14 }}>
          <h1 className="h1" style={{ fontSize: 24 }}>
            {title}
          </h1>
          {sub && (
            <p className="sub" style={{ marginTop: 4 }}>
              {sub}
            </p>
          )}
        </div>
        <div style={{ marginTop: 16 }}>{children}</div>
        {API_MODE === 'mock' && (
          <div className="small muted" style={{ marginTop: 16, padding: 12, background: 'var(--surface-2)', borderRadius: 'var(--r-ctl)', textAlign: 'center' }}>
            Demo mode: CNIC 35202-1234567-1, password Member@123. To activate or reset, use name Ahmed Raza.
          </div>
        )}
      </div>
    </main>
  )
}
