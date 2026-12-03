import { Link, createFileRoute } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useBmi, useMe } from '@/api/queries'
import type { BmiInput, BmiResult, BmiTip, Gender, Person } from '@/api/types'
import { BmiGauge } from '@/components/bmi/bmi-gauge'
import { BodyFigure } from '@/components/bmi/body-figure'
import { HeightRuler } from '@/components/bmi/height-ruler'
import { WeightDial } from '@/components/bmi/weight-dial'
import { FamilyAvatar, avatarVariant } from '@/components/family-avatar'
import { Icon } from '@/components/icon'
import { AnimatedNumber, EASE } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { ErrorState } from '@/components/states'
import { BAND_LABEL, HEIGHT_CM, type BmiBand, bandOf, bmiOf, clamp, cmToFtIn, healthyRange, kgToLb, offHealthy, startingSize } from '@/lib/bmi'
import { RELATION_LABEL, age, displayName } from '@/lib/format'
import { useMediaQuery } from '@/lib/use-media-query'

export const Route = createFileRoute('/_app/bmi')({
  staticData: { title: 'BMI Calculator' },
  component: Screen,
})

/** px of stage under the feet, and kept free above the tallest figure */
const FLOOR = 18
const HEADROOM = 30
/** how long the figure keeps walking after the last change */
const WALK_MS = 450
/** a sideways swipe of at least this many px turns the tip card */
const SWIPE_PX = 50

type Who = { key: string; person: Person | null }
type Sizes = Record<string, { cm: number; kg: number }>
type Other = { gender: Gender; age: number | null }
type Step = 'details' | 'result' | 'tips'
const STEPS: Step[] = ['details', 'result', 'tips']

/** The value once it has stopped changing for `ms` (compared by content, so an equal new object is no change). */
function useSettled<T>(value: T, ms: number): T {
  const key = JSON.stringify(value)
  const [settled, setSettled] = useState(key)
  useEffect(() => {
    const id = setTimeout(() => setSettled(key), ms)
    return () => clearTimeout(id)
  }, [key, ms])
  return JSON.parse(settled) as T
}

/** A ref that reports the element's height as it changes. */
function useHeight(): [(el: HTMLElement | null) => () => void, number] {
  const [h, setH] = useState(0)
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return () => undefined
    const ro = new ResizeObserver(([e]) => setH(Math.round(e!.contentRect.height)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, h]
}

/** A ref that sizes the element to the rest of the screen below it (phone: each step is one screen, no page scroll). */
const fillScreen = (el: HTMLElement | null) => {
  if (!el) return () => undefined
  const fit = () => {
    const top = el.getBoundingClientRect().top + window.scrollY
    el.style.height = `${Math.max(460, window.innerHeight - top - 12)}px`
  }
  fit()
  window.addEventListener('resize', fit)
  return () => window.removeEventListener('resize', fit)
}

/**
 * BMI calculator. Pick a family member (their portrait, gender and age come from the card) or someone else, drag the
 * ruler for height and turn the dial for weight: the figure grows, fills out and walks while values change. The BMI and
 * its band move live; once the values settle, ccpl-api gives the result and tips from official sources (nothing is
 * stored). Laptop: everything on one page. Phone: three screens (details, result, tips) with no page scroll.
 */
function Screen() {
  const { data: me } = useMe()
  const phone = useMediaQuery('(max-width: 640px)')
  const people = me?.people ?? []

  const [whoKey, setWhoKey] = useState<string | null>(null)
  const [other, setOther] = useState<Other>({ gender: 'M', age: null })
  const [sizes, setSizes] = useState<Sizes>({})
  const [hUnit, setHUnit] = useState<'cm' | 'ft'>('cm')
  const [wUnit, setWUnit] = useState<'kg' | 'lb'>('kg')
  const [walking, setWalking] = useState(false)
  const [step, setStep] = useState<Step>('details')
  const [dir, setDir] = useState(1)
  const [stageRef, measured] = useHeight()
  const walkTimer = useRef(0)
  useEffect(() => () => clearTimeout(walkTimer.current), [])

  const who: Who =
    whoKey === 'other'
      ? { key: 'other', person: null }
      : { key: whoKey ?? people[0]?.id ?? 'other', person: people.find((p) => p.id === whoKey) ?? people[0] ?? null }
  const gender: Gender = who.person?.gender ?? other.gender
  const years = who.person ? age(who.person.dob) : other.age
  const variant = who.person ? avatarVariant(who.person.relation, who.person.gender, years) : avatarVariant('self', other.gender, years)
  const size = sizes[who.key] ?? startingSize(gender, years)

  const walk = () => {
    setWalking(true)
    clearTimeout(walkTimer.current)
    walkTimer.current = window.setTimeout(() => setWalking(false), WALK_MS)
  }
  const update = (patch: Partial<{ cm: number; kg: number }>) => {
    setSizes((s) => ({ ...s, [who.key]: { ...size, ...patch } }))
    walk()
  }
  const pick = (key: string) => {
    if (key === who.key) return
    // the person on stage starts walking first, so they walk off rather than slide
    setWalking(true)
    requestAnimationFrame(() => {
      setWhoKey(key)
      clearTimeout(walkTimer.current)
      walkTimer.current = window.setTimeout(() => setWalking(false), 900)
    })
  }
  const move = (s: Step) => {
    setDir(STEPS.indexOf(s) > STEPS.indexOf(step) ? 1 : -1)
    setStep(s)
  }

  const bmi = bmiOf(size.cm, size.kg)
  const band = bandOf(bmi)
  const input: BmiInput = { heightCm: Math.round(size.cm), weightKg: size.kg, ...(years !== null ? { age: years } : {}) }
  const settled = useSettled(input, 350)
  // phone: asked once the member taps Next (the details screen shows the live number); laptop: whenever values settle
  const assessment = useBmi(phone && step === 'details' ? null : settled)
  const fresh = assessment.data && !assessment.isPlaceholderData ? assessment.data : null

  const { ft, in: inch } = cmToFtIn(size.cm)
  const heightText = hUnit === 'cm' ? `${Math.round(size.cm)} cm` : `${ft} ft ${inch} in`
  const weightText = wUnit === 'kg' ? `${size.kg.toFixed(1).replace(/\.0$/, '')} kg` : `${Math.round(kgToLb(size.kg))} lb`

  const whoPicker = <WhoPicker people={people} who={who} pick={pick} other={other} setOther={setOther} walk={walk} compact={phone} />
  const stage = (stageH: number) => (
    <Stage
      who={who}
      variant={variant}
      girth={clamp(Math.sqrt(bmi / 22), 0.8, 1.55)}
      walking={walking}
      cm={size.cm}
      onCm={(cm) => update({ cm })}
      hUnit={hUnit}
      stageH={stageH}
      heightText={heightText}
      bmi={bmi}
      band={band}
    />
  )
  const hSeg = <Seg label="Height unit" value={hUnit} options={['cm', 'ft']} onChange={setHUnit} />
  const wSeg = <Seg label="Weight unit" value={wUnit} options={['kg', 'lb']} onChange={setWUnit} />
  const weightHead = (
    <div className="bmi-stage-head">
      <div>
        <span className="bmi-label">Weight</span>
        <b className="bmi-big">{weightText}</b>
      </div>
      {wSeg}
    </div>
  )
  const summary = <Summary bmi={fresh?.bmi ?? bmi} band={fresh?.band ?? band} cm={size.cm} kg={size.kg} unit={wUnit} result={fresh} />
  const retry = assessment.error && <ErrorState error={assessment.error} onRetry={() => void assessment.refetch()} />

  if (phone) {
    return (
      <div className="bmi-ph" ref={fillScreen}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            className="bmi-ph-screen"
            initial={{ x: dir * 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir * -40, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            {step === 'details' && (
              <>
                <PhoneHead title="Choose details" step={step} />
                {whoPicker}
                <div className="bmi-ph-stage" ref={stageRef}>
                  {measured > 0 && stage(measured)}
                  <div className="bmi-ph-tool">{hSeg}</div>
                </div>
                <div className="bmi-ph-weight">
                  {weightHead}
                  <div className="bmi-ph-dial">
                    <WeightDial kg={size.kg} unit={wUnit} onChange={(kg) => update({ kg })} />
                    <button type="button" className="bmi-next" onClick={() => move('result')} aria-label="See the result">
                      <Icon name="chev" size={26} />
                    </button>
                  </div>
                </div>
              </>
            )}

            {step === 'result' && (
              <>
                <PhoneHead title="Your result" step={step} onBack={() => move('details')} backLabel="Change details" />
                <div className="bmi-ph-body">
                  <ForWhom who={who} heightText={heightText} weightText={weightText} />
                  {retry || summary}
                </div>
                <div className="bmi-ph-actions">
                  <button type="button" className="btn btn-primary btn-block" onClick={() => move('tips')} disabled={!fresh}>
                    Tips for you <Icon name="chev" />
                  </button>
                </div>
              </>
            )}

            {step === 'tips' && (
              <>
                <PhoneHead title="Tips for you" step={step} onBack={() => move('result')} backLabel="Back to the result" />
                {fresh ? (
                  <TipDeck result={fresh} />
                ) : (
                  <div className="bmi-ph-body">{retry || <div className="skel" style={{ height: 220 }} />}</div>
                )}
                <div className="bmi-ph-actions">
                  {fresh && fresh.band !== 'healthy' && (
                    <Link to="/doctor" className="btn btn-secondary btn-block">
                      <Icon name="video" /> Talk to a doctor online
                    </Link>
                  )}
                  <button type="button" className="btn btn-ghost btn-block" onClick={() => move('details')}>
                    Start again
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    )
  }

  return (
    <>
      <PageHero title="BMI Calculator" />

      <div className="bmi-layout">
        <section className="card bmi-who" aria-label="Who is this for">
          {whoPicker}
        </section>

        <section className="card bmi-stage-card" aria-label="Height">
          <div className="bmi-stage-head">
            <div>
              <span className="bmi-label">Height</span>
              <b className="bmi-big">{heightText}</b>
            </div>
            {hSeg}
          </div>
          {stage(440)}
          <p className="bmi-hint">Drag the ruler or use the arrow keys</p>
        </section>

        <section className="card bmi-weight" aria-label="Weight">
          {weightHead}
          <WeightDial kg={size.kg} unit={wUnit} onChange={(kg) => update({ kg })} />
        </section>

        <section className="card bmi-result" aria-live="polite" aria-label="Your BMI">
          {summary}
          {fresh && fresh.band !== 'healthy' && (
            <Link to="/doctor" className="btn btn-secondary bmi-doctor">
              <Icon name="video" /> Talk to a doctor online
            </Link>
          )}
        </section>

        <section className="card bmi-tips" aria-label="Tips for you">
          <h2 className="bmi-tips-title">Tips for you</h2>
          {retry ||
            (!assessment.data ? (
              <div className="bmi-tip-grid">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skel" style={{ height: 120 }} />
                ))}
              </div>
            ) : (
              <ul className={`bmi-tip-grid${assessment.isPlaceholderData ? ' is-stale' : ''}`}>
                {assessment.data.tips.map((t) => (
                  <li key={t.title} className="bmi-tip">
                    <TipBody tip={t} />
                  </li>
                ))}
              </ul>
            ))}
        </section>
      </div>
    </>
  )
}

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: T[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  )
}

interface WhoPickerProps {
  people: Person[]
  who: Who
  pick: (key: string) => void
  other: Other
  setOther: (f: (o: Other) => Other) => void
  walk: () => void
  compact: boolean
}

/** Portraits from the card, or someone else (gender and age). */
function WhoPicker({ people, who, pick, other, setOther, walk, compact }: WhoPickerProps) {
  return (
    <div className={compact ? 'bmi-who-ph' : undefined}>
      <ul className="bmi-people" aria-label="Who is this for">
        {people.map((p) => {
          const on = who.key === p.id
          const y = age(p.dob)
          return (
            <li key={p.id}>
              <button type="button" className={`bmi-person${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => pick(p.id)}>
                <FamilyAvatar relation={p.relation} gender={p.gender} age={y} size={compact ? 34 : 44} />
                <span className="bmi-person-name">{displayName(p.name).split(' ')[0]}</span>
                {!compact && <span className="bmi-person-rel">{RELATION_LABEL[p.relation]}</span>}
              </button>
            </li>
          )
        })}
        <li>
          <button type="button" className={`bmi-person${who.key === 'other' ? ' is-on' : ''}`} aria-pressed={who.key === 'other'} onClick={() => pick('other')}>
            <span className="bmi-person-other" aria-hidden="true">
              <Icon name="plus" />
            </span>
            <span className="bmi-person-name">{compact ? 'Other' : 'Someone'}</span>
            {!compact && <span className="bmi-person-rel">else</span>}
          </button>
        </li>
      </ul>
      {who.key === 'other' && (
        <div className="bmi-other">
          <div className="seg" role="group" aria-label="Gender">
            {(['F', 'M'] as const).map((g) => (
              <button key={g} type="button" aria-pressed={other.gender === g} onClick={() => (setOther((o) => ({ ...o, gender: g })), walk())}>
                {g === 'F' ? 'Female' : 'Male'}
              </button>
            ))}
          </div>
          <label className="bmi-age">
            {!compact && 'Age'}
            <input
              className="input"
              type="number"
              inputMode="numeric"
              min={2}
              max={110}
              placeholder="Age"
              aria-label="Age in years"
              value={other.age ?? ''}
              onChange={(e) => setOther((o) => ({ ...o, age: e.target.value === '' ? null : clamp(Number(e.target.value), 2, 110) }))}
            />
          </label>
        </div>
      )}
    </div>
  )
}

interface StageProps {
  who: Who
  variant: ReturnType<typeof avatarVariant>
  girth: number
  walking: boolean
  cm: number
  onCm: (cm: number) => void
  hUnit: 'cm' | 'ft'
  stageH: number
  heightText: string
  bmi: number
  band: BmiBand
}

/** The figure stands on the floor and grows against the ruler. */
function Stage({ who, variant, girth, walking, cm, onCm, hUnit, stageH, heightText, bmi, band }: StageProps) {
  const pxPerCm = (stageH - FLOOR - HEADROOM) / HEIGHT_CM.max
  const figH = cm * pxPerCm
  return (
    <div className="bmi-stage" style={{ height: stageH }}>
      <div className="bmi-headline" style={{ bottom: FLOOR + figH }}>
        <span>{heightText}</span>
      </div>
      <AnimatePresence initial={false}>
        <motion.div
          key={who.key}
          className="bmi-figure-wrap"
          style={{ height: figH, width: (figH * 100) / 240, bottom: FLOOR }}
          initial={{ x: '140%', opacity: 0 }}
          animate={{ x: '-50%', opacity: 1 }}
          exit={{ x: '-240%', opacity: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <BodyFigure variant={variant} girth={girth} walking={walking} />
        </motion.div>
      </AnimatePresence>
      <div className="bmi-floor" style={{ height: FLOOR }} />
      <HeightRuler cm={cm} onChange={onCm} unit={hUnit} pxPerCm={pxPerCm} floor={FLOOR} height={stageH} />
      <div className={`bmi-live is-${band}`} aria-hidden="true">
        <b>{bmi.toFixed(1)}</b> BMI
      </div>
    </div>
  )
}

function PhoneHead({ title, step, onBack, backLabel }: { title: string; step: Step; onBack?: () => void; backLabel?: string }) {
  const at = STEPS.indexOf(step)
  return (
    <div className="bmi-ph-head">
      {onBack ? (
        <button type="button" className="bmi-ph-back" onClick={onBack} aria-label={backLabel}>
          <Icon name="back" size={20} />
        </button>
      ) : (
        <span className="bmi-ph-back" aria-hidden="true" />
      )}
      <h1 className="bmi-ph-title">{title}</h1>
      <span className="bmi-ph-steps" role="img" aria-label={`Step ${at + 1} of ${STEPS.length}`}>
        {STEPS.map((s, i) => (
          <span key={s} className={i === at ? 'on' : i < at ? 'done' : undefined} />
        ))}
      </span>
    </div>
  )
}

function ForWhom({ who, heightText, weightText }: { who: Who; heightText: string; weightText: string }) {
  const p = who.person
  return (
    <div className="bmi-for">
      {p ? (
        <FamilyAvatar relation={p.relation} gender={p.gender} age={age(p.dob)} size={36} />
      ) : (
        <span className="bmi-person-other" aria-hidden="true">
          <Icon name="plus" />
        </span>
      )}
      <div>
        <b>{p ? displayName(p.name).split(' ')[0] : 'Someone else'}</b>
        <span>
          {heightText} · {weightText}
        </span>
      </div>
    </div>
  )
}

/**
 * Gauge, BMI, band and the healthy weight. The live numbers show at once (lib/bmi, the same rules as the API) and the
 * API's result replaces them when it is in, so dragging never waits on the network.
 */
function Summary({ bmi, band, cm, kg, unit, result }: { bmi: number; band: BmiBand; cm: number; kg: number; unit: 'kg' | 'lb'; result: BmiResult | null }) {
  const range = result?.healthyWeight ?? healthyRange(cm)
  const off = result?.offBy ?? offHealthy(cm, kg)
  const w = (v: number) => (unit === 'kg' ? `${Math.round(v)} kg` : `${Math.round(kgToLb(v))} lb`)
  const lines = [
    Math.round(off) === 0 ? 'In the healthy range for this height' : off > 0 ? `About ${w(off)} above the healthy range` : `About ${w(-off)} below the healthy range`,
    `Healthy weight at this height: ${w(range.min)} to ${w(range.max)}`,
  ]
  return (
    <>
      <div className="bmi-result-top">
        <BmiGauge bmi={bmi} />
        <div className="bmi-result-num">
          <span className="bmi-label">BMI</span>
          <AnimatedNumber value={bmi} format={(v) => v.toFixed(1)} className="bmi-score" />
          <span className={`bmi-band is-${band}`}>{result?.label ?? BAND_LABEL[band]}</span>
        </div>
      </div>
      <ul className="bmi-lines">
        {lines.map((l, i) => (
          <motion.li key={`${band}-${i}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE, delay: 0.08 * i }}>
            {l}
          </motion.li>
        ))}
      </ul>
      <p className="bmi-note">
        Bands for South Asian background: healthy 18.5 to 22.9, overweight from 23, obese from 27.5.
        {result?.child && ' For anyone under 18 these adult bands are only a rough guide.'}{' '}
        {result && (
          <>
            {result.note.text}{' '}
            <a href={result.note.source.url} target="_blank" rel="noopener noreferrer">
              {result.note.source.name}
            </a>
          </>
        )}
      </p>
    </>
  )
}

function TipBody({ tip }: { tip: BmiTip }) {
  return (
    <>
      <b className="bmi-tip-title">{tip.title}</b>
      <p className="bmi-tip-text">{tip.text}</p>
      {tip.source && (
        <a className="bmi-tip-src" href={tip.source.url} target="_blank" rel="noopener noreferrer">
          Source: {tip.source.name} <Icon name="arrow" size={12} />
        </a>
      )}
    </>
  )
}

/** Phone: one tip card at a time; swipe, the arrows or the arrow keys turn it. */
function TipDeck({ result }: { result: BmiResult }) {
  const [at, setAt] = useState(0)
  const [dir, setDir] = useState(1)
  const start = useRef<{ x: number; y: number } | null>(null)
  const n = result.tips.length
  const go = (d: number) => {
    const next = clamp(at + d, 0, n - 1)
    if (next === at) return
    setDir(d)
    setAt(next)
  }
  return (
    <div className="bmi-ph-body bmi-deck">
      <p className="bmi-deck-for">
        For a BMI of <b>{result.bmi.toFixed(1)}</b> <span className={`bmi-band is-${result.band}`}>{result.label}</span>
      </p>
      <div
        className="bmi-deck-stage"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label={`Tip ${at + 1} of ${n}`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(1)
          if (e.key === 'ArrowLeft') go(-1)
        }}
        onTouchStart={(e) => (start.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY })}
        onTouchEnd={(e) => {
          const s = start.current
          start.current = null
          if (!s) return
          const dx = e.changedTouches[0]!.clientX - s.x
          const dy = e.changedTouches[0]!.clientY - s.y
          // only a mostly sideways swipe
          if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1)
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.article
            key={at}
            className="bmi-tip is-card"
            initial={{ x: dir * 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir * -60, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <span className="bmi-tip-no">
              {at + 1} / {n}
            </span>
            <TipBody tip={result.tips[at]!} />
          </motion.article>
        </AnimatePresence>
      </div>
      <div className="bmi-pager">
        <button type="button" className="uz-arrow" onClick={() => go(-1)} disabled={at === 0} aria-label="Previous tip">
          <Icon name="back" />
        </button>
        <div className="uz-dots" aria-hidden="true">
          {result.tips.map((t, i) => (
            <span key={t.title} className={i === at ? 'on' : undefined} />
          ))}
        </div>
        <button type="button" className="uz-arrow" onClick={() => go(1)} disabled={at === n - 1} aria-label="Next tip">
          <Icon name="chev" />
        </button>
      </div>
    </div>
  )
}
