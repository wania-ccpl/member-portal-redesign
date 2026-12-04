import { type ReactNode, useEffect } from 'react'
import { API_MODE } from '@/api'
import { LOGO } from '@/lib/assets'

/** Sign-in, activation and reset: brand on deep blue, the form in a sheet that rises from the bottom (phones). */
export function AuthLayout({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Crescent Care Member Portal`
  }, [title])

  return (
    <main id="main" className="m-auth">
      <div className="m-auth-top">
        <div className="m-logo-disc">
          <img src={LOGO} alt="" />
        </div>
        <p className="m-auth-name">Crescent Care</p>
        <p className="m-auth-sub">Health cover for you and your family</p>
      </div>
      <div className="m-auth-sheet">
        <h1>{title}</h1>
        {sub && <p className="m-auth-lead">{sub}</p>}
        <div style={{ marginTop: 16 }}>{children}</div>
        {API_MODE === 'mock' && <p className="m-auth-demo">Demo: CNIC 35202-1234567-1, password Member@123. To activate or reset, use name Ahmed Raza.</p>}
        <p className="m-auth-help">
          Need help? Call <b>021 111 112 275</b>
        </p>
      </div>
    </main>
  )
}
