// POST /api/v1/capacity — ΦMn+, ΦMn−, ΦVn for the given section.

import type { CapacityRequest, CapacityResponse } from "@/lib/api/types";
import { validateCapacity } from "@/lib/api/validate";
import { createHandler } from "@/lib/api/handler";
import { computeGeometry } from "@/lib/concrete/section";
import { computeCapacity } from "@/lib/concrete/capacity";

const { OPTIONS, POST } = createHandler<CapacityRequest, CapacityResponse>({
  validate: validateCapacity,
  handle(body) {
    const g = computeGeometry(body.section);
    const { positive, negative, shear } = computeCapacity(g, body.shear);
    return { ok: true, positive, negative, shear };
  },
});

export { OPTIONS, POST };
