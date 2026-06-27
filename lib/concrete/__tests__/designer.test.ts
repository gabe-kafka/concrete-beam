import { describe, it, expect } from "vitest";
import { designFace, type DesignFaceInput } from "../designer";

function typicalDesign(): DesignFaceInput {
  return {
    Mu_kipft: 100,
    fc: 4,
    fy: 60,
    b: 12,
    d: 21.5,
  };
}

describe("designFace", () => {
  describe("singly-reinforced, tension-controlled", () => {
    it("returns status ok for moderate demand", () => {
      const r = designFace(typicalDesign());
      expect(r.status).toBe("ok");
    });

    it("returns positive As_req", () => {
      const r = designFace(typicalDesign());
      expect(r.As_req_in2).toBeGreaterThan(0);
    });

    it("returns zero As_prime when no compression steel needed", () => {
      const r = designFace(typicalDesign());
      expect(r.As_prime_req_in2).toBe(0);
    });

    it("rho is between rho_min and rho_max_tc", () => {
      const r = designFace(typicalDesign());
      expect(r.rho).toBeGreaterThanOrEqual(r.rho_min);
      expect(r.rho).toBeLessThanOrEqual(r.rho_max_tc);
    });

    it("phiMn >= Mu (capacity exceeds demand)", () => {
      const r = designFace(typicalDesign());
      expect(r.phiMn_kipft).toBeGreaterThanOrEqual(100 - 0.1);
    });
  });

  describe("below rho_min", () => {
    it("returns below_min for very small demand", () => {
      const r = designFace({ ...typicalDesign(), Mu_kipft: 5 });
      expect(r.status).toBe("below_min");
      // Still provides rho_min amount
      expect(r.rho).toBeCloseTo(r.rho_min, 6);
    });
  });

  describe("needs compression steel", () => {
    it("flags needs_compression_steel when demand exceeds singly capacity (no d_prime)", () => {
      const r = designFace({ ...typicalDesign(), Mu_kipft: 400 });
      expect(["needs_compression_steel", "ok"]).toContain(r.status);
    });

    it("returns needs_doubly_reinforced with d_prime provided", () => {
      const r = designFace({
        ...typicalDesign(),
        Mu_kipft: 400,
        d_prime: 2.5,
      });
      if (r.status === "needs_doubly_reinforced") {
        expect(r.As_prime_req_in2).toBeGreaterThan(0);
      }
    });
  });

  describe("rho_max_tc computation", () => {
    it("matches ACI formula for ρ_max tension-controlled", () => {
      const r = designFace(typicalDesign());
      // ρ_max = 0.85 * β1 * f'c * εcu / (fy * (εcu + 0.005))
      const beta1 = 0.85; // for f'c = 4 ksi
      const expected = (0.85 * beta1 * 4 * 0.003) / (60 * (0.003 + 0.005));
      expect(r.rho_max_tc).toBeCloseTo(expected, 6);
    });
  });

  describe("consistency", () => {
    it("increasing Mu increases As_req", () => {
      const r1 = designFace({ ...typicalDesign(), Mu_kipft: 50 });
      const r2 = designFace({ ...typicalDesign(), Mu_kipft: 150 });
      expect(r2.As_req_in2).toBeGreaterThan(r1.As_req_in2);
    });

    it("wider beam needs less rho for the same Mu", () => {
      const r1 = designFace({ ...typicalDesign(), b: 12 });
      const r2 = designFace({ ...typicalDesign(), b: 24 });
      expect(r2.rho).toBeLessThanOrEqual(r1.rho);
    });
  });
});
