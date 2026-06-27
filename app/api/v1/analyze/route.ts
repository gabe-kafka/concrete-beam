// POST /api/v1/analyze — full doubly-reinforced beam analysis.
// One-shot endpoint that structural-terminal calls per member,
// per iteration of the FEA → cracked-section → updated EI loop.

import type { AnalyzeRequest, AnalyzeResponse } from "@/lib/api/types";
import { validateAnalyze } from "@/lib/api/validate";
import { createHandler } from "@/lib/api/handler";
import { geometryToWire } from "@/lib/api/wire";
import { analyze } from "@/lib/concrete/analyze";

const { OPTIONS, POST } = createHandler<AnalyzeRequest, AnalyzeResponse>({
  validate: validateAnalyze,
  handle(body) {
    const result = analyze({
      section: body.section,
      shear: body.shear,
      demands: body.demands,
    });
    return {
      ok: true,
      geometry: geometryToWire(result.geometry),
      capacity: result.capacity,
      stiffness: result.stiffness,
      checks: result.checks,
      demand_check: result.demand_check,
    };
  },
});

export { OPTIONS, POST };
