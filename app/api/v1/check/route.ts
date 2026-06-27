// POST /api/v1/check — section + demands → pass/fail report.
// Same payload shape as /analyze; response is the analyze response,
// which already includes ACI checks and demand_check ratios.

import type { CheckRequest, CheckResponse } from "@/lib/api/types";
import { validateCheck } from "@/lib/api/validate";
import { createHandler } from "@/lib/api/handler";
import { geometryToWire } from "@/lib/api/wire";
import { analyze } from "@/lib/concrete/analyze";

const { OPTIONS, POST } = createHandler<CheckRequest, CheckResponse>({
  validate: validateCheck,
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
