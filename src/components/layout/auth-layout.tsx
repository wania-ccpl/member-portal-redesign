import { CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useDocumentLanguage } from '@/lib/i18n'
import { BrandHairline, Logo } from './brand'
import { API_MODE } from '@/api'

/** Sign-in, activation and reset: a calm two-panel page (one panel on phones). */
export function AuthLayout({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children: ReactNode }) {
  useDocumentLanguage()
  return (
    <div className="flex min-h-dvh flex-col">
      <BrandHairline />
      <div className="grid flex-1 lg:grid-cols-[1.05fr_1fr]">
        <aside className="mp-hero !rounded-none !border-0 hidden flex-col justify-between p-12 lg:flex">
          <div className="flex items-center gap-3">
            <Logo size={44} />
            <div>
              <p className="text-[17px] font-semibold text-ink">Crescent Care</p>
              <p className="mp-eyebrow">Member portal</p>
            </div>
          </div>
          <div className="max-w-md">
            <h2 className="mp-h1 !text-[34px]">Your health cover, in your pocket.</h2>
            <ul className="mt-6 grid gap-3 p-0 text-[15px] text-body">
              {['See what you and your family are covered for', 'Show your health card at any panel hospital', 'Claim back what you paid and follow it to payment', 'Find a panel hospital near you'].map((line) => (
                <li key={line} className="flex list-none items-start gap-3"><CheckCircle2 className="mt-0.5 size-5 flex-none text-success" />{line}</li>
              ))}
            </ul>
          </div>
          <p className="text-[13px] text-mute">Crescent Care Pvt. Ltd. · Helpline 0800-00000 (9am–6pm, Mon–Sat)</p>
        </aside>
        <main className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[420px]">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <Logo size={40} />
              <div>
                <p className="text-[16px] font-semibold text-ink">Crescent Care</p>
                <p className="mp-eyebrow">Member portal</p>
              </div>
            </div>
            <h1 className="mp-h1">{title}</h1>
            {sub ? <p className="mp-sub mt-2">{sub}</p> : null}
            <div className="mt-7">{children}</div>
            {API_MODE === 'mock' ? (
              <p className="mt-8 rounded-[var(--radius-tile)] border border-dashed border-line p-3 text-[12.5px] text-mute">
                Demo mode: no real data. Sign in with CNIC <span className="num font-mono">35202-1234567-1</span>, password <span className="num font-mono">Member@123</span>, code <span className="num font-mono">123456</span>.
              </p>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  )
}
