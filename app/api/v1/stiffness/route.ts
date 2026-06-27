// POST /api/v1/stiffness — Ec, Ig, Mcr, Icr ±, Ie ±, EIeff ± for the
// given section under provided service moments. This is the value the
// FEA solver pulls back to update its member stiffness matrix.

import type { StiffnessRequest, StiffnessResponse } from "@/lib/api/types";
import { validateStiffness } from "@/lib/api/validate";
import { createHandler } from "@/lib/api/handler";
import { computeGeometry } from "@/lib/concrete/section";
import { computeStiffness } from "@/lib/concrete/stiffness";

const { OPTIONS, POST } = createHandler<StiffnessRequest, StiffnessResponse>({
  validate: validateStiffness,
  handle(body) {
    const g = computeGeometry(body.section);
    const stiffness = computeStiffness({
      fc: g.fc,
      b: g.b, h: g.h,
      d_pos: g.d_pos, d_prime_pos: g.d_prime_pos || 0,
      As_pos: g.As_bottom, As_prime_pos: g.As_top,
      d_neg: g.d_neg, d_prime_neg: g.d_prime_neg || 0,
      As_neg: g.As_top, As_prime_neg: g.As_bottom,
      Ma_pos_kipft: body.Ma_pos_kipft,
      Ma_neg_kipft: body.Ma_neg_kipft,
    });
    return { ok: true, ...stiffness };
  },
});

export { OPTIONS, POST };
