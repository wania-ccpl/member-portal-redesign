import { z } from 'zod'

export const cnicSchema = z.string().refine((v) => v.replace(/\D/g, '').length === 13, 'Enter your 13-digit CNIC.')
export const nameSchema = z.string().trim().min(2, 'Enter your name as on your health card.').max(100, 'Use at most 100 characters.')
/** Same rule as ccpl-api (bcrypt reads at most 72 bytes). */
export const newPasswordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use at most 72 characters.')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Use at least one letter and one number.')

/** First error message per field, for showing under each input. */
export function errorsOf<T extends z.ZodType>(schema: T, values: unknown): Partial<Record<keyof z.input<T>, string>> | null {
  const r = schema.safeParse(values)
  if (r.success) return null
  const out: Partial<Record<keyof z.input<T>, string>> = {}
  for (const issue of r.error.issues) {
    const key = issue.path[0] as keyof z.input<T>
    out[key] ??= issue.message
  }
  return out
}

/** Only same-app paths may be returned to after sign-in (no //evil.com or https:// open redirects). */
export function safeNext(next: string | undefined): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
}
