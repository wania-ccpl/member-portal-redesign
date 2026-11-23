export const LOGO_SRC = `${import.meta.env.BASE_URL}assets/images/ccpl-mark.png`

export function Logo({ size = 36 }: { size?: number }) {
  return <img src={LOGO_SRC} alt="" width={size} height={size} className="flex-none object-contain" style={{ height: size, width: 'auto' }} />
}
