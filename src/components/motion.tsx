/*
  Shared motion presets (motion/react). Page entry is the CSS #main.enter animation in portal.css; use these for
  what appears inside a page: a list after it loads, a card, a count. main.tsx sets MotionConfig
  reducedMotion="user", so transforms switch off for members who ask for less motion.
*/
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Variants,
} from "motion/react";
import {
  type AriaAttributes,
  type AriaRole,
  type CSSProperties,
  type ReactNode,
  useEffect,
} from "react";
import { money } from "@/lib/format";

export const EASE = [0.22, 1, 0.36, 1] as const;

interface BoxProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** Fades in with an 8px rise. */
export function FadeIn({
  children,
  className,
  style,
  delay = 0,
}: BoxProps & { delay?: number }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

const list: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } },
};

const LIST_TAGS = {
  div: motion.div,
  ul: motion.ul,
  ol: motion.ol,
  section: motion.section,
};
const ITEM_TAGS = {
  div: motion.div,
  li: motion.li,
  section: motion.section,
  article: motion.article,
};

/** role and aria-* attributes go straight to the element (e.g. table rows that keep their table roles). */
type A11yProps = AriaAttributes & { role?: AriaRole };

/** A list whose StaggerItem children come in one after another (40ms apart). */
export function Stagger({
  children,
  className,
  style,
  as = "div",
  ...a11y
}: BoxProps & A11yProps & { as?: keyof typeof LIST_TAGS }) {
  const Tag = LIST_TAGS[as];
  return (
    <Tag
      {...a11y}
      className={className}
      style={style}
      variants={list}
      initial="hidden"
      animate="show"
    >
      {children}
    </Tag>
  );
}

export function StaggerItem({
  children,
  className,
  style,
  as = "div",
  ...a11y
}: BoxProps & A11yProps & { as?: keyof typeof ITEM_TAGS }) {
  const Tag = ITEM_TAGS[as];
  return (
    <Tag {...a11y} className={className} style={style} variants={item}>
      {children}
    </Tag>
  );
}

/** Press feedback for tappable cards and tiles (.btn already scales in CSS). */
export function PressScale({ children, className, style }: BoxProps) {
  return (
    <motion.div
      className={className}
      style={style}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.1 }}
    >
      {children}
    </motion.div>
  );
}

/** Counts up to `value` (money by default) in tabular figures; screen readers get the final value only. */
export function AnimatedNumber({
  value,
  format = money,
  duration = 0.8,
  className,
  style,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const run = animate(mv, value, { duration, ease: EASE });
    return () => run.stop();
  }, [value, reduce, duration, mv]);
  return (
    <span
      className={className}
      style={{ fontVariantNumeric: "tabular-nums", ...style }}
    >
      <motion.span aria-hidden="true">{text}</motion.span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}

/** Dropdown menus (bell, account): drop in, leave faster. */
export const dropdownMotion = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.18, ease: EASE } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.12, ease: EASE } },
};
