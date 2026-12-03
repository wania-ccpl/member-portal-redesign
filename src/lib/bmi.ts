import type { BmiBand } from '@/api/types'

/**
 * BMI maths for the BMI calculator. Bands: the NHS cut-offs for South Asian and other background (overweight from 23,
 * obese from 27.5), the same as ccpl-api MemberBmiService. Values are kept in cm and kg; the units only change what is
 * shown. Inputs are clamped to human ranges so a slip of the ruler can never give a BMI like 237.
 */
export const HEIGHT_CM = { min: 100, max: 220 } as const
export const WEIGHT_KG = { min: 20, max: 200 } as const

/** https://www.nhs.uk/conditions/obesity/ (South Asian, Chinese, other Asian, Middle Eastern, Black African or African-Caribbean background) */
export const BANDS = { healthyFrom: 18.5, overweightFrom: 23, obeseFrom: 27.5 } as const
export const HEALTHY = { min: BANDS.healthyFrom, max: BANDS.overweightFrom } as const

export type { BmiBand }

export const BAND_LABEL: Record<BmiBand, string> = {
  under: 'Underweight',
  healthy: 'Healthy weight',
  over: 'Overweight',
  obese: 'Obese',
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export function bmiOf(cm: number, kg: number): number {
  const m = clamp(cm, HEIGHT_CM.min, HEIGHT_CM.max) / 100
  return clamp(kg, WEIGHT_KG.min, WEIGHT_KG.max) / (m * m)
}

export function bandOf(bmi: number): BmiBand {
  if (bmi < HEALTHY.min) return 'under'
  if (bmi < HEALTHY.max) return 'healthy'
  if (bmi < BANDS.obeseFrom) return 'over'
  return 'obese'
}

/** The weight range (kg) that is a healthy BMI at this height (upper end just under 23) */
export function healthyRange(cm: number): { min: number; max: number } {
  const m2 = (clamp(cm, HEIGHT_CM.min, HEIGHT_CM.max) / 100) ** 2
  return { min: HEALTHY.min * m2, max: (HEALTHY.max - 0.1) * m2 }
}

/** kg below (negative) or above (positive) the healthy range; 0 when already in it */
export function offHealthy(cm: number, kg: number): number {
  const r = healthyRange(cm)
  if (kg < r.min) return kg - r.min
  if (kg > r.max) return kg - r.max
  return 0
}

export const KG_PER_LB = 0.45359237
export const CM_PER_IN = 2.54
export const kgToLb = (kg: number) => kg / KG_PER_LB

/** 172.7 cm as { ft: 5, in: 8 } (inches rounded, 12 in carried into a foot) */
export function cmToFtIn(cm: number): { ft: number; in: number } {
  const total = Math.round(cm / CM_PER_IN)
  return { ft: Math.floor(total / 12), in: total % 12 }
}

/** A typical starting height / weight for a person, so the figure opens believable (adjustable right away) */
export function startingSize(gender: 'M' | 'F' | null, age: number | null): { cm: number; kg: number } {
  if (age !== null && age < 16) {
    const cm = clamp(80 + age * 6, HEIGHT_CM.min, 170)
    return { cm, kg: Math.round(20 * (cm / 100) ** 2 * 10) / 10 }
  }
  return gender === 'F' ? { cm: 160, kg: 58 } : { cm: 172, kg: 70 }
}
