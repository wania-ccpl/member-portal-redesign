import type { SyntheticEvent } from "react";
import { useCurrentPolicy, useLogoSrc } from "@/api/queries";
import { BRAND, sameAsBrand } from "@/lib/whitelabel";
import { initials } from "@/lib/format";

/**
 * Sizes a logo shown in a circle to the biggest box of its own shape that fits inside the circle, so round, square
 * and wide logos all fill it cleanly and no corner is cut off. A w × h box fits a circle of diameter d when
 * w² + h² = d²; 0.9 keeps a little white space between the logo and the edge.
 */
export const fitInCircle = (e: SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  const ratio = img.naturalWidth / img.naturalHeight || 1;
  const diag = Math.sqrt(ratio * ratio + 1);
  img.style.setProperty("--fit-w", `${((0.9 * ratio) / diag) * 100}%`);
  img.style.setProperty("--fit-h", `${(0.9 / diag) * 100}%`);
};

/**
 * The portal's logo (Crescent Care, or the white-label partner) and the selected policy's partner (insurer) logo, side by side in white circles with a thin
 * divider, as at the top of the laptop side menu. Phones and tablets show it at the top left of each screen.
 * `on="dark"` for the dark page headers, `on="light"` for the cream top bar.
 */
export function BrandMarks({ on = "dark" }: { on?: "dark" | "light" }) {
  const { policy } = useCurrentPolicy();
  const partner = useLogoSrc(policy?.insurerLogoUrl);
  return (
    <span className={`bm bm-${on}`}>
      <span className="bm-disc">
        <img src={BRAND.logo} alt={BRAND.name} />
      </span>
      {policy && !sameAsBrand(policy.insurer) && (
        <>
          <span className="bm-div" aria-hidden="true" />
          <span className="bm-disc bm-partner" title={policy.insurer}>
            {partner ? <img src={partner} alt={policy.insurer} onLoad={fitInCircle} /> : <span aria-label={policy.insurer}>{initials(policy.insurer)}</span>}
          </span>
        </>
      )}
    </span>
  );
}
