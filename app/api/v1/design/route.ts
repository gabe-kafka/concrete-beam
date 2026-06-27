// POST /api/v1/design — required reinforcement for given Mu+ / Mu−.
// Returns face-by-face sizing: tension As, plus As' if doubly-reinforced
// is required to keep the section tension-controlled.

import type { DesignFaceWire, DesignRequest, DesignResponse } from "@/lib/api/types";
import { validateDesign } from "@/lib/api/validate";
import { createHandler } from "@/lib/api/handler";
import { designFace } from "@/lib/concrete/designer";

const { OPTIONS, POST } = createHandler<DesignRequest, DesignResponse>({
  validate: validateDesign,
  handle(body) {
    const phi = body.phi;

    let positive: DesignFaceWire | undefined;
    let negative: DesignFaceWire | undefined;

    if (body.Mu_pos_kipft !== undefined && body.Mu_pos_kipft >= 0) {
      positive = designFace({
        Mu_kipft: body.Mu_pos_kipft,
        fc: body.fc, fy: body.fy,
        b: body.b, d: body.d_pos,
        d_prime: body.d_prime_pos,
        phi,
      });
    }
    if (body.Mu_neg_kipft !== undefined && body.Mu_neg_kipft >= 0) {
      const d_neg = body.d_neg ?? body.d_pos;
      negative = designFace({
        Mu_kipft: body.Mu_neg_kipft,
        fc: body.fc, fy: body.fy,
        b: body.b, d: d_neg,
        d_prime: body.d_prime_neg,
        phi,
      });
    }

    return { ok: true, positive, negative };
  },
});

export { OPTIONS, POST };
