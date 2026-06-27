// Shared wire-format mappers — convert internal domain objects to the
// shape declared in the API types, avoiding repeated field-by-field
// mapping in each route handler.

import type { SectionGeometry } from "@/lib/concrete/section";
import type { AnalyzeResponse } from "./types";

type WireGeometry = AnalyzeResponse["geometry"];

/**
 * Map a SectionGeometry to the wire geometry shape used by
 * /analyze and /check responses.
 */
export function geometryToWire(g: SectionGeometry): WireGeometry {
  return {
    b: g.b,
    h: g.h,
    fc: g.fc,
    fy: g.fy,
    As_bottom: g.As_bottom,
    As_top: g.As_top,
    d_pos: g.d_pos,
    d_prime_pos: g.d_prime_pos,
    d_neg: g.d_neg,
    d_prime_neg: g.d_prime_neg,
    centroid_bottom: g.centroid_bottom,
    centroid_top: g.centroid_top,
  };
}
