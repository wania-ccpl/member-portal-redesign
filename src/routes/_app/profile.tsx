import { createFileRoute } from '@tanstack/react-router'
import { KeyRound, Landmark, LogOut, Mail, MonitorSmartphone, Phone, RotateCcw } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { API_MODE, api, messageOf, type ChangeRequest } from '@/api'
import { useChangeRequests, useDevices, useMe, useRequestChange, useSignOutDevice } from '@/api/queries'
import { resetMockData } from '@/api/mock/mock-api'
import { QueryError } from '@/components/domain'
import { useSignOut } from '@/components/layout/app-shell'
import { Avatar, Banner, Button, Card, DetailRow, LoadingCards, PageHeader, Pill, Segmented, Sheet, TextField } from '@/components/ui'
import { ago, date } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/lib/theme'
import { useSession } from '@/store/session'

export const Route = createFileRoute('/_app/profile')({ component: Profile })

type Field = ChangeRequest['field']
const FIELD_LABEL: Record<Field, string> = { phone: 'Mobile number', email: 'Email', iban: 'Bank account (IBAN)' }

function Profile() {
  const { t } = useT()
  const me = useMe()
  const requests = useChangeRequests().data ?? []
  const signOut = useSignOut()
  const [editing, setEditing] = useState<Field | null>(null)
  const [pwOpen, setPwOpen] = useState(false)
  const pending = (f: Field) => requests.find((r) => r.field === f && r.status === 'pending')

  if (me.isError) return <QueryError error={me.error} onRetry={() => me.refetch()} />
  if (me.isPending) return <LoadingCards />
  const m = me.data

  return (
    <>
      <PageHeader eyebrow={t('navProfile')} title="Profile and settings" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center gap-3">
            <Avatar name={m.name} size={52} />
            <div><p className="mp-h2">{m.name}</p><p className="text-[14px] text-mute">{m.company} · {m.employeeNo}</p></div>
          </div>
          <dl className="mp-divide m-0">
            <DetailRow label="CNIC"><span className="num font-mono">{m.cnicMasked}</span></DetailRow>
            <DetailRow label="Date of birth">{date(m.dob)}</DetailRow>
            <DetailRow label="Gender">{m.gender === 'F' ? 'Female' : 'Male'}</DetailRow>
          </dl>
          <p className="mt-3 text-[13px] text-mute">Name, CNIC or date of birth wrong? Ask your HR to correct the policy records.</p>
        </Card>

        <Card>
          <h2 className="mp-h3 mb-1">Contact and payment</h2>
          <p className="mp-sub mb-3">Changes are checked by Crescent Care before they apply, to protect your account.</p>
          <div className="mp-divide">
            <ContactRow icon={<Phone />} label={FIELD_LABEL.phone} value={m.phoneMasked} pending={pending('phone')} onEdit={() => setEditing('phone')} />
            <ContactRow icon={<Mail />} label={FIELD_LABEL.email} value={m.email} pending={pending('email')} onEdit={() => setEditing('email')} />
            <ContactRow icon={<Landmark />} label={FIELD_LABEL.iban} value={m.ibanMasked ? `${m.bankName} · ${m.ibanMasked}` : 'Not added'} pending={pending('iban')} onEdit={() => setEditing('iban')} />
          </div>
        </Card>

        <Preferences />
        <Security onChangePassword={() => setPwOpen(true)} />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="danger" icon={<LogOut />} onClick={signOut}>{t('signOut')}</Button>
        {API_MODE === 'mock' ? <Button variant="ghost" icon={<RotateCcw />} onClick={() => { resetMockData(); toast.success('Demo data reset'); signOut() }}>Reset demo data</Button> : null}
      </div>

      <ChangeSheet field={editing} onClose={() => setEditing(null)} />
      <PasswordSheet open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  )
}

function ContactRow({ icon, label, value, pending, onEdit }: { icon: ReactNode; label: string; value: string; pending?: ChangeRequest; onEdit: () => void }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="grid size-9 flex-none place-items-center rounded-full bg-track text-link [&_svg]:size-4.5">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-mute">{label}</p>
        <p className="num truncate font-medium text-ink">{value}</p>
        {pending ? <Pill tone="warn" className="mt-1">Change to {pending.newValueMasked} being checked</Pill> : null}
      </div>
      <Button size="sm" variant="secondary" onClick={onEdit}>Change</Button>
    </div>
  )
}

const RULES: Record<Field, { label: string; inputMode: 'tel' | 'email' | 'text'; placeholder: string; valid: (v: string) => boolean; error: string }> = {
  phone: { label: 'New mobile number', inputMode: 'tel', placeholder: '03XX XXXXXXX', valid: (v) => /^03\d{9}$/.test(v.replace(/\D/g, '')), error: 'Enter a Pakistani mobile number, like 0300 1234567.' },
  email: { label: 'New email', inputMode: 'email', placeholder: 'name@example.com', valid: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), error: 'Enter a valid email address.' },
  iban: { label: 'New IBAN', inputMode: 'text', placeholder: 'PK36 SCBL 0000 0011 2345 6702', valid: (v) => /^PK\d{2}[A-Z]{4}\d{16}$/.test(v.replace(/\s/g, '').toUpperCase()), error: 'A Pakistani IBAN has 24 characters and starts with PK.' },
}

function ChangeSheet({ field, onClose }: { field: Field | null; onClose: () => void }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const req = useRequestChange()
  const rule = field ? RULES[field] : null

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!field || !rule) return
    if (!rule.valid(value)) return setError(rule.error)
    try {
      await req.mutateAsync({ field, value })
      toast.success('Request sent. We’ll confirm the change by SMS.')
      setValue('')
      onClose()
    } catch (err) {
      setError(messageOf(err))
    }
  }

  return (
    <Sheet open={!!field} onClose={() => { setValue(''); setError(null); onClose() }} title={field ? `Change ${FIELD_LABEL[field].toLowerCase()}` : ''}>
      {rule ? (
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <TextField label={rule.label} inputMode={rule.inputMode} placeholder={rule.placeholder} value={value} onChange={(e) => { setValue(e.target.value); setError(null) }} error={error} autoFocus fieldClassName="num" />
          {field === 'iban' ? <Banner tone="info">The account must be in your name. Claims are paid only to the account we have confirmed.</Banner> : null}
          <Button type="submit" variant="solid" loading={req.isPending}>Request change</Button>
        </form>
      ) : null}
    </Sheet>
  )
}

function PasswordSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) return setError('Use at least 8 characters, with a letter and a number.')
    setBusy(true)
    try {
      await api.changePassword(current, next)
      toast.success('Password changed')
      setCurrent(''); setNext(''); onClose()
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet open={open} onClose={onClose} title="Change password">
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <TextField label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <TextField label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => { setNext(e.target.value); setError(null) }} error={error} help="At least 8 characters, with a letter and a number." />
        <Button type="submit" variant="solid" loading={busy}>Change password</Button>
      </form>
    </Sheet>
  )
}

function Preferences() {
  const lang = useSession((s) => s.lang)
  const setLang = useSession((s) => s.setLang)
  const { theme, toggle } = useTheme()
  return (
    <Card>
      <h2 className="mp-h3 mb-4">Preferences</h2>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[14.5px] text-body">Language</span>
          <Segmented label="Language" value={lang} onChange={setLang} options={[{ value: 'en', label: 'English' }, { value: 'ur', label: <span className="urdu">اردو</span> }]} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[14.5px] text-body">Appearance</span>
          <Segmented label="Theme" value={theme} onChange={(v) => { if (v !== theme) toggle() }} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
        </div>
      </div>
    </Card>
  )
}

function Security({ onChangePassword }: { onChangePassword: () => void }) {
  const devices = useDevices()
  const out = useSignOutDevice()
  return (
    <Card>
      <h2 className="mp-h3 mb-1">Sign-in and devices</h2>
      <p className="mp-sub mb-3">Signing in on a new device asks for a code sent to your phone.</p>
      <Button size="sm" variant="secondary" icon={<KeyRound />} onClick={onChangePassword}>Change password</Button>
      <ul className="mp-divide m-0 mt-3 p-0">
        {(devices.data ?? []).map((d) => (
          <li key={d.id} className="flex list-none items-center gap-3 py-3">
            <MonitorSmartphone className="size-5 flex-none text-mute" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-ink">{d.name}</span>
              <span className="block text-[13px] text-mute">{d.current ? 'This device' : `Last used ${ago(d.lastSeen)}`}</span>
            </span>
            {!d.current ? <Button size="sm" variant="ghost" loading={out.isPending && out.variables === d.id} onClick={() => out.mutate(d.id)}>Sign out</Button> : <Pill tone="success">Active</Pill>}
          </li>
        ))}
      </ul>
    </Card>
  )
}
