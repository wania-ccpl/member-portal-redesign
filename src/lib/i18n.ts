/*
  English and Urdu copy. Urdu flips the page right-to-left (see AppShell). Amounts, dates, card and
  claim numbers stay in Latin digits so they match bills, cards and SMS.
  Coverage so far: navigation, page titles, statuses, buttons and the most-read labels. Longer help
  text is English until the Urdu copy is reviewed by a native speaker (scope: English and Urdu).
*/
import { useCallback, useEffect } from 'react'
import { useSession, type Lang } from '@/store/session'

const STRINGS = {
  appName: { en: 'Member portal', ur: 'ممبر پورٹل' },
  brand: { en: 'Crescent Care', ur: 'کریسنٹ کیئر' },

  navHome: { en: 'Home', ur: 'ہوم' },
  navCoverage: { en: 'Coverage', ur: 'کوریج' },
  navCard: { en: 'Health card', ur: 'ہیلتھ کارڈ' },
  navClaims: { en: 'Claims', ur: 'کلیمز' },
  navUsage: { en: 'Usage', ur: 'استعمال' },
  navFamily: { en: 'My family', ur: 'میرا خاندان' },
  navHospitals: { en: 'Hospitals', ur: 'ہسپتال' },
  navDoctor: { en: 'Doctor online', ur: 'آن لائن ڈاکٹر' },
  navHelp: { en: 'Help', ur: 'مدد' },
  navProfile: { en: 'Profile', ur: 'پروفائل' },
  navNotifications: { en: 'Notifications', ur: 'اطلاعات' },
  navMore: { en: 'More', ur: 'مزید' },
  navCard_short: { en: 'Card', ur: 'کارڈ' },

  newClaim: { en: 'New claim', ur: 'نیا کلیم' },
  showCard: { en: 'Show card', ur: 'کارڈ دکھائیں' },
  findHospital: { en: 'Find a hospital', ur: 'ہسپتال تلاش کریں' },
  seeDoctor: { en: 'See a doctor', ur: 'ڈاکٹر سے ملیں' },
  signOut: { en: 'Sign out', ur: 'سائن آؤٹ' },
  signIn: { en: 'Sign in', ur: 'سائن ان' },
  continue: { en: 'Continue', ur: 'جاری رکھیں' },
  back: { en: 'Back', ur: 'واپس' },
  viewAll: { en: 'View all', ur: 'سب دیکھیں' },
  download: { en: 'Download', ur: 'ڈاؤن لوڈ' },
  tryAgain: { en: 'Try again', ur: 'دوبارہ کوشش کریں' },
  policy: { en: 'Policy', ur: 'پالیسی' },
  yourPlan: { en: 'Your plan', ur: 'آپ کا پلان' },
  left: { en: 'left', ur: 'باقی' },
  of: { en: 'of', ur: 'میں سے' },
  validUntil: { en: 'Valid until', ur: 'تاریخ تنسیخ' },
  needsPreAuth: { en: 'Needs pre-approval', ur: 'پیشگی منظوری ضروری' },
  panelOnly: { en: 'Panel hospitals only', ur: 'صرف پینل ہسپتال' },
  covered: { en: 'Covered', ur: 'شامل' },
  notCovered: { en: 'Not covered', ur: 'شامل نہیں' },

  st_submitted: { en: 'Submitted', ur: 'جمع ہو گیا' },
  st_under_review: { en: 'Under review', ur: 'زیرِ جائزہ' },
  st_action_needed: { en: 'Action needed', ur: 'کارروائی درکار' },
  st_approved: { en: 'Approved', ur: 'منظور' },
  st_rejected: { en: 'Rejected', ur: 'مسترد' },
  st_paid: { en: 'Paid', ur: 'ادا شدہ' },

  rel_self: { en: 'You', ur: 'آپ' },
  rel_spouse: { en: 'Spouse', ur: 'شریکِ حیات' },
  rel_son: { en: 'Son', ur: 'بیٹا' },
  rel_daughter: { en: 'Daughter', ur: 'بیٹی' },
  rel_father: { en: 'Father', ur: 'والد' },
  rel_mother: { en: 'Mother', ur: 'والدہ' },

  homeNeedsAction: { en: 'Needs your attention', ur: 'آپ کی توجہ درکار ہے' },
  homeRecentClaims: { en: 'Recent claims', ur: 'حالیہ کلیمز' },
  homeYourPolicies: { en: 'Your policies', ur: 'آپ کی پالیسیاں' },
  homeQuick: { en: 'Quick actions', ur: 'فوری کام' },
} as const

export type StringKey = keyof typeof STRINGS

export function translate(key: StringKey, lang: Lang): string {
  return STRINGS[key][lang] ?? STRINGS[key].en
}

export function useT() {
  const lang = useSession((s) => s.lang)
  const t = useCallback((key: StringKey) => translate(key, lang), [lang])
  return { t, lang }
}

/** Keeps <html lang dir> in step with the chosen language. */
export function useDocumentLanguage() {
  const lang = useSession((s) => s.lang)
  useEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = lang === 'ur' ? 'rtl' : 'ltr'
  }, [lang])
}
