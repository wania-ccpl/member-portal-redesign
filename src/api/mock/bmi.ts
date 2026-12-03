/* Demo copy of ccpl-api MemberBmiService.assess (src/modules/member/services/member_bmi.services.ts). Keep the two in step. */
import type { BmiBand, BmiInput, BmiResult, BmiSource, BmiTip } from '@/api/types'
import { BANDS, bandOf } from '@/lib/bmi'

const LABEL: Record<BmiBand, string> = { under: 'Underweight', healthy: 'Healthy weight', over: 'Overweight', obese: 'Obese' }

const NHS_OBESITY: BmiSource = { name: 'NHS: Overweight and obesity in adults', url: 'https://www.nhs.uk/conditions/obesity/' }
const NHS_GAIN: BmiSource = { name: 'NHS: Healthy ways to gain weight', url: 'https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/advice-for-underweight-adults/' }
const WHO_DIET: BmiSource = { name: 'WHO: Healthy diet', url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet' }
const WHO_ACTIVITY: BmiSource = { name: 'WHO: Physical activity', url: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity' }
const CDC_LOSING: BmiSource = { name: 'CDC: Losing weight', url: 'https://www.cdc.gov/healthy-weight-growth/losing-weight/index.html' }

const one = (v: number) => Math.round(v * 10) / 10
const kg = (v: number) => `${Math.round(v)} kg`

function tipsFor(band: BmiBand, cm: number, weight: number): BmiTip[] {
  const waist: BmiTip = {
    title: 'Watch your waist',
    text: `Keep your waist under half your height: under ${Math.round(cm / 2)} cm for you. If it is more, see a doctor.`,
    source: NHS_OBESITY,
  }
  const sugar: BmiTip = {
    title: 'Cut added sugar',
    text: 'Keep added sugar under 10% of your daily calories, about 12 teaspoons a day on a 2,000-calorie diet. Less is better.',
    source: WHO_DIET,
  }
  const salt: BmiTip = { title: 'Go easy on salt', text: 'Keep salt under 5 g a day.', source: WHO_DIET }

  if (band === 'under') {
    return [
      { title: 'Gain it gradually', text: 'Add around 300 to 500 extra calories a day rather than a lot at once.', source: NHS_GAIN },
      { title: 'Eat little and often', text: 'Have smaller meals more often, with healthy snacks such as yoghurt, nuts and seeds.', source: NHS_GAIN },
      { title: 'Add protein', text: 'Beans, lentils, fish, eggs and lean meat help you gain weight in a healthy way.', source: NHS_GAIN },
      { title: 'Skip the junk', text: "Don't rely on sweets, cakes and sugary drinks to put weight on.", source: NHS_GAIN },
      { title: 'Build muscle', text: 'Strength exercises or yoga build muscle and can improve your appetite.', source: NHS_GAIN },
      { title: 'When to see a doctor', text: 'See a doctor if you have lost weight suddenly or without trying.', source: NHS_GAIN },
    ]
  }
  if (band === 'healthy') {
    return [
      { title: 'Fruit and vegetables', text: 'Eat at least 400 g of fruit and vegetables a day.', source: WHO_DIET },
      { title: 'Stay active', text: 'Aim for at least 150 minutes of moderate activity a week, and sit less.', source: WHO_ACTIVITY },
      sugar,
      salt,
      waist,
    ]
  }
  return [
    ...(band === 'obese'
      ? [{ title: 'Talk to a doctor', text: 'A doctor can check your blood pressure, blood sugar and cholesterol and plan your weight loss with you.', source: CDC_LOSING }]
      : []),
    {
      title: 'Small losses count',
      text: `Losing just 5 to 10% of your weight can improve your health: about ${kg(weight * 0.05)} to ${kg(weight * 0.1)} for you.`,
      source: NHS_OBESITY,
    },
    { title: 'Go steady', text: 'Aim to lose about 0.5 to 1 kg a week. Steady loss is more likely to stay off.', source: NHS_OBESITY },
    {
      title: 'Eat a little less',
      text: 'Eat and drink fewer calories than your body uses. On average a woman uses about 2,000 a day and a man about 2,500.',
      source: NHS_OBESITY,
    },
    { title: 'Move every day', text: 'Get active for 45 to 60 minutes a day. Shorter sessions that add up count too.', source: NHS_OBESITY },
    sugar,
    waist,
  ]
}

export function assessBmi({ heightCm, weightKg, age }: BmiInput): BmiResult {
  const m2 = (heightCm / 100) ** 2
  const bmi = weightKg / m2
  const band = bandOf(bmi)
  const healthyWeight = { min: one(BANDS.healthyFrom * m2), max: one((BANDS.overweightFrom - 0.1) * m2) }
  const offBy = weightKg < healthyWeight.min ? one(weightKg - healthyWeight.min) : weightKg > healthyWeight.max ? one(weightKg - healthyWeight.max) : 0
  const child = age !== undefined && age < 18
  return {
    bmi: one(bmi),
    band,
    label: LABEL[band],
    bands: { ...BANDS },
    healthyWeight,
    offBy,
    child,
    tips: child
      ? [{ title: 'Ask their doctor', text: 'For anyone under 18, doctors read BMI on age and sex growth charts, so the adult bands are only a rough guide.', source: null }]
      : tipsFor(band, heightCm, weightKg),
    note: { text: "BMI is a quick check, not a diagnosis: it can't tell muscle from fat.", source: NHS_OBESITY },
  }
}
