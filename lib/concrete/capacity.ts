// Shared capacity computation — used by both the /analyze orchestrator
// and the standalone /capacity endpoint to avoid duplicating the
// positive/negative flexure + shear calculation logic.

import type { SectionGeometry } from "./section";
import { computePhiMn, type FlexureResult } from "./flexure";
import { computePhiVn, type ShearReinf, type ShearResult } from "./shear";

export interface CapacityResult {
  positive: FlexureResult;
  negative: FlexureResult;
  shear: ShearResult | null;
}

/**
 * Resolve the effective depth to use for shear calculations.
 * Per ACI, use d for the active tension face; when both faces have
 * steel, prefer d_pos (the more common gravity-loaded case).
 */
export function resolveShearDepth(geom: SectionGeometry): number {
  if (Number.isFinite(geom.d_pos)) return geom.d_pos;
  if (Number.isFinite(geom.d_neg)) return geom.d_neg;
  return 0;
}

/**
 * Compute ΦMn+, ΦMn−, and optionally ΦVn for a section.
 */
export function computeCapacity(
  geom: SectionGeometry,
  shearReinf?: ShearReinf,
): CapacityResult {
  const positive = computePhiMn({
    fc: geom.fc, fy: geom.fy, b: geom.b,
    d: geom.d_pos,
    As: geom.As_bottom,
    As_prime: geom.As_top,
    d_prime: geom.d_prime_pos || 0,
  });

  const negative = computePhiMn({
    fc: geom.fc, fy: geom.fy, b: geom.b,
    d: geom.d_neg,
    As: geom.As_top,
    As_prime: geom.As_bottom,
    d_prime: geom.d_prime_neg || 0,
  });

  const dForShear = resolveShearDepth(geom);
  const shear: ShearResult | null =
    shearReinf && dForShear > 0
      ? computePhiVn({
          fc: geom.fc, fy: geom.fy,
          b: geom.b, d: dForShear,
          shear: shearReinf,
        })
      : null;

  return { positive, negative, shear };
}
