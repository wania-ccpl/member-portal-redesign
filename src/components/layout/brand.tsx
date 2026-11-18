/** The Crescent Care logo's red, green and blue, as on the ERP header: the only place they appear. */
export function BrandHairline() {
  return (
    <div
      aria-hidden
      className="h-[3px]"
      style={{ background: 'linear-gradient(90deg, var(--brand-red) 0 33%, var(--brand-green) 33% 66%, var(--brand-blue) 66% 100%)' }}
    />
  )
}

export const LOGO_SRC = `${import.meta.env.BASE_URL}assets/images/ccpl-mark.png`

export function Logo({ size = 36 }: { size?: number }) {
  return <img src={LOGO_SRC} alt="" width={size} height={size} className="flex-none object-contain" style={{ height: size, width: 'auto' }} />
}
