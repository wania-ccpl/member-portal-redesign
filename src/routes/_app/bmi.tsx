import { Link, createFileRoute } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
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

type Who = { key: string; person: Person | null }
type Sizes = Record<string, { cm: number; kg: number }>
type Other = { gender: Gender; age: number | null }
type Step = 'who' | 'measure' | 'result'
const STEPS: Step[] = ['who', 'measure', 'result']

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
  const [hUnit, setHUnit] = useState<'cm' | 'ft'>('ft')
  const [wUnit, setWUnit] = useState<'kg' | 'lb'>('kg')
  const [walking, setWalking] = useState(false)
  const [step, setStep] = useState<Step>('who')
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
  // crossing into another band: a short tap on phones that can (Android), alongside the dot's pop
  const lastBand = useRef(band)
  useEffect(() => {
    if (lastBand.current !== band && phone && step === 'measure') navigator.vibrate?.(12)
    lastBand.current = band
  }, [band, phone, step])
  const input: BmiInput = { heightCm: Math.round(size.cm), weightKg: size.kg, ...(years !== null ? { age: years } : {}) }
  const settled = useSettled(input, 350)
  // phone: asked on the result screen (the measuring screen shows the live number); laptop: whenever values settle
  const assessment = useBmi(phone && step !== 'result' ? null : settled)
  const fresh = assessment.data && !assessment.isPlaceholderData ? assessment.data : null

  const { ft, in: inch } = cmToFtIn(size.cm)
  const heightText = hUnit === 'cm' ? `${Math.round(size.cm)} cm` : `${ft} ft ${inch} in`
  const weightText = wUnit === 'kg' ? `${size.kg.toFixed(1).replace(/\.0$/, '')} kg` : `${Math.round(kgToLb(size.kg))} lb`

  const whoPicker = <WhoPicker people={people} who={who} pick={pick} other={other} setOther={setOther} walk={walk} compact={phone} />
  const stage = (stageH: number, bare = false) => (
    <Stage
      bare={bare}
      who={who}
      variant={variant}
      girth={clamp(bmi / 22, 0.75, 1.6)}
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
    const firstName = who.person ? displayName(who.person.name).split(' ')[0] : 'Someone else'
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
            {step === 'who' && (
              <>
                <PhoneHead title="Who is this for?" sub="Pick someone on your card, or someone else" step={step} />
                <WhoList
                  people={people}
                  other={other}
                  setOther={setOther}
                  onPick={(key) => {
                    pick(key)
                    move('measure')
                  }}
                />
              </>
            )}

            {step === 'measure' && (
              <>
                <PhoneHead
                  title="Height and weight"
                  sub="Drag the ruler, turn the dial"
                  step={step}
                  onBack={() => move('who')}
                  backLabel="Choose someone else"
                  right={
                    <span className="bmi-ph-who">
                      {who.person ? (
                        <FamilyAvatar relation={who.person.relation} gender={who.person.gender} age={years} size={32} />
                      ) : (
                        <span className="bmi-person-other" aria-hidden="true">
                          <Icon name="user" />
                        </span>
                      )}
                      <span>{firstName}</span>
                    </span>
                  }
                />
                <div className="bmi-ph-stage" ref={stageRef}>
                  {measured > 0 && stage(measured, true)}
                  <div className="bmi-readout">
                    <span aria-hidden="true">Height</span>
                    <b aria-hidden="true">
                      {hUnit === 'cm' ? (
                        <>
                          {Math.round(size.cm)}
                          <small>cm</small>
                        </>
                      ) : (
                        <>
                          {ft}
                          <small>ft</small> {inch}
                          <small>in</small>
                        </>
                      )}
                    </b>
                    <div className="bmi-unit">{hSeg}</div>
                  </div>
                </div>
                <div className="bmi-ph-dial">
                  <div className="bmi-unit is-weight">{wSeg}</div>
                  <WeightDial kg={size.kg} unit={wUnit} onChange={(kg) => update({ kg })} />
                  <div className="bmi-readout is-weight" aria-hidden="true">
                    <span>Weight</span>
                    <b>
                      {wUnit === 'kg' ? size.kg.toFixed(1).replace(/\.0$/, '') : Math.round(kgToLb(size.kg))}
                      <small>{wUnit}</small>
                    </b>
                  </div>
                </div>
                <button type="button" className="bmi-cta" onClick={() => move('result')} aria-label={`See the result. BMI ${bmi.toFixed(1)}, ${BAND_LABEL[band]}`}>
                  <span className="bmi-cta-now">
                    <i key={band} className={`bmi-dot is-${band}`} aria-hidden="true" />
                    <b>{bmi.toFixed(1)}</b>
                    <span>{BAND_LABEL[band]}</span>
                  </span>
                  <span className="bmi-cta-go">
                    <Icon name="next" size={20} />
                  </span>
                </button>
              </>
            )}

            {step === 'result' && (
              <>
                <PhoneHead title="Your result" step={step} onBack={() => move('measure')} backLabel="Change height or weight" />
                <div className="bmi-ph-body">
                  <ForWhom who={who} heightText={heightText} weightText={weightText} />
                  {retry || summary}
                  <section className="bmi-ph-tips" aria-label="Tips for you">
                    <h2 className="bmi-tips-title">Tips for you</h2>
                    {fresh ? (
                      <ul className="bmi-tip-list">
                        {fresh.tips.map((t, i) => (
                          <motion.li
                            key={t.title}
                            className="bmi-tip"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35, ease: EASE, delay: 0.15 + 0.06 * i }}
                          >
                            <TipBody tip={t} />
                          </motion.li>
                        ))}
                      </ul>
                    ) : (
                      !retry && <div className="skel" style={{ height: 160 }} />
                    )}
                  </section>
                </div>
                <div className="bmi-ph-actions">
                  {fresh && fresh.band !== 'healthy' && (
                    <Link to="/doctor" className="btn btn-primary btn-block">
                      <Icon name="video" /> Talk to a doctor online
                    </Link>
                  )}
                  <button type="button" className="btn btn-secondary btn-block" onClick={() => move('who')}>
                    Check someone else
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

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T | string; options: T[]; onChange: (v: T) => void }) {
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
                <FamilyAvatar relation={p.relation} gender={p.gender} age={y} size={compact ? 40 : 44} />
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
  /** phone: the screen shows height and BMI itself, so the stage draws only the figure, line and ruler */
  bare: boolean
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
function Stage({ bare, who, variant, girth, walking, cm, onCm, hUnit, stageH, heightText, bmi, band }: StageProps) {
  const pxPerCm = (stageH - FLOOR - HEADROOM) / HEIGHT_CM.max
  const figH = cm * pxPerCm
  return (
    <div className={`bmi-stage${bare ? ' is-bare' : ''}`} style={{ height: stageH }}>
      <div className="bmi-headline" style={{ bottom: FLOOR + figH }}>
        {!bare && <span>{heightText}</span>}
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
      {!bare && (
        <div className={`bmi-live is-${band}`} aria-hidden="true">
          <b>{bmi.toFixed(1)}</b> BMI
        </div>
      )}
    </div>
  )
}

interface PhoneHeadProps {
  title: string
  /** a line under the title */
  sub?: string
  step: Step
  /** the previous step; on the first step the back arrow goes Home */
  onBack?: () => void
  backLabel?: string
  right?: ReactNode
}

/**
 * Phone header: a round back button, "1 of 3" with a short progress pill in the middle, an optional control on the
 * right; under it the step's question, large and centred, and a short line.
 */
function PhoneHead({ title, sub, step, onBack, backLabel, right }: PhoneHeadProps) {
  const at = STEPS.indexOf(step)
  return (
    <div className="bmi-ph-headwrap">
      <div className="bmi-ph-head">
        {onBack ? (
          <button type="button" className="bmi-ph-back" onClick={onBack} aria-label={backLabel}>
            <Icon name="back" size={20} />
          </button>
        ) : (
          <Link to="/" className="bmi-ph-back" aria-label="Back to Home">
            <Icon name="back" size={20} />
          </Link>
        )}
        <div className="bmi-ph-count">
          <span>
            {at + 1} of {STEPS.length}
          </span>
          <span className="bmi-ph-progress" role="progressbar" aria-label="Step" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={at + 1}>
            <i style={{ width: `${((at + 1) / STEPS.length) * 100}%` }} />
          </span>
        </div>
        <div className="bmi-ph-right">{right}</div>
      </div>
      <h1 className="bmi-ph-title">{title}</h1>
      {sub && <p className="bmi-ph-sub">{sub}</p>}
    </div>
  )
}

/** Someone not on the card: two cards (Woman, Man) with the figure, and the age on a strip of numbers. */
function OtherPicker({ other, setOther, onDone }: { other: Other; setOther: (f: (o: Other) => Other) => void; onDone: () => void }) {
  const years = other.age ?? 30
  return (
    <div className="bmi-other-pick">
      <div className="bmi-gender" role="group" aria-label="Gender">
        {(['F', 'M'] as const).map((g) => {
          const on = other.gender === g
          return (
            <button key={g} type="button" className={`bmi-gender-card${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => setOther((o) => ({ ...o, gender: g }))}>
              <span className="bmi-gender-name">{g === 'F' ? 'Woman' : 'Man'}</span>
              <span className="bmi-gender-fig" aria-hidden="true">
                <BodyFigure variant={avatarVariant('self', g, years)} girth={1} walking={false} />
              </span>
            </button>
          )
        })}
      </div>
      <span className="bmi-age-label">Age</span>
      <AgeStrip value={years} onChange={(a) => setOther((o) => ({ ...o, age: a }))} />
      <button
        type="button"
        className="bmi-next"
        onClick={() => {
          setOther((o) => ({ ...o, age: years }))
          onDone()
        }}
        aria-label="Next: height and weight"
      >
        <Icon name="next" size={20} />
      </button>
    </div>
  )
}

const AGE = { min: 2, max: 100 }
const CELL = 52

/** Ages in a sideways strip that snaps; the one in the middle is chosen. Arrow keys and taps work too. */
function AgeStrip({ value, onChange }: { value: number; onChange: (a: number) => void }) {
  const strip = useRef<HTMLDivElement>(null)
  const settle = useRef(0)
  const ages = Array.from({ length: AGE.max - AGE.min + 1 }, (_, i) => AGE.min + i)
  const scrollTo = (a: number, smooth: boolean) =>
    strip.current?.scrollTo({ left: (a - AGE.min) * CELL, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })
  // on first show, the chosen age in the middle
  useEffect(() => {
    scrollTo(value, false)
    return () => clearTimeout(settle.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const pick = (a: number) => {
    const next = clamp(a, AGE.min, AGE.max)
    onChange(next)
    scrollTo(next, true)
  }
  return (
    <div
      ref={strip}
      className="bmi-age-strip"
      role="slider"
      tabIndex={0}
      aria-label="Age in years"
      aria-valuemin={AGE.min}
      aria-valuemax={AGE.max}
      aria-valuenow={value}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault()
          pick(value - 1)
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault()
          pick(value + 1)
        }
      }}
      onScroll={(e) => {
        const el = e.currentTarget
        clearTimeout(settle.current)
        settle.current = window.setTimeout(() => {
          const a = clamp(AGE.min + Math.round(el.scrollLeft / CELL), AGE.min, AGE.max)
          if (a !== value) onChange(a)
        }, 90)
      }}
    >
      {ages.map((a) => (
        <button key={a} type="button" tabIndex={-1} className={a === value ? 'is-on' : undefined} onClick={() => pick(a)}>
          {a}
        </button>
      ))}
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
      <p className="bmi-say">
        Your BMI is <b>{bmi.toFixed(1)}</b>, which is in the <em className={`is-${band}`}>{result?.label ?? BAND_LABEL[band]}</em> range for an adult of this height.
      </p>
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

interface WhoListProps {
  people: Person[]
  other: Other
  setOther: (f: (o: Other) => Other) => void
  onPick: (key: string) => void
}

/** Phone, step 1: everyone on the card as a large row; tapping one moves on. Someone else asks gender and age first. */
function WhoList({ people, other, setOther, onPick }: WhoListProps) {
  const [open, setOpen] = useState(false)
  return (
    <div className="bmi-ph-body">
      <ul className="bmi-pick">
        {people.map((p, i) => {
          const y = age(p.dob)
          return (
            <motion.li key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE, delay: 0.04 * i }}>
              <button type="button" className="bmi-pick-row" onClick={() => onPick(p.id)}>
                <FamilyAvatar relation={p.relation} gender={p.gender} age={y} size={48} />
                <span className="bmi-pick-text">
                  <b>{displayName(p.name)}</b>
                  <span>
                    {RELATION_LABEL[p.relation]} · {y} {y === 1 ? 'year' : 'years'}
                  </span>
                </span>
                <Icon name="chev" size={18} />
              </button>
            </motion.li>
          )
        })}
        <li className={open ? 'is-open' : undefined}>
          <button type="button" className="bmi-pick-row" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span className="bmi-person-other" aria-hidden="true">
              <Icon name="plus" />
            </span>
            <span className="bmi-pick-text">
              <b>Someone else</b>
              <span>Not on your card</span>
            </span>
            <Icon name={open ? 'chevd' : 'chev'} size={18} />
          </button>
          {open && (
            <div className="bmi-pick-other">
              <OtherPicker other={other} setOther={setOther} onDone={() => onPick('other')} />
            </div>
          )}
        </li>
      </ul>
    </div>
  )
}
