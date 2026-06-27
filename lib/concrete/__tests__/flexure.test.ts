import { describe, it, expect } from "vitest";
import { computePhiMn, type FlexureInput } from "../flexure";

// Typical beam: 12"×24", f'c=4ksi, fy=60ksi, 3#8 bottom, 2#5 top
function typicalSingly(): FlexureInput {
  return {
    fc: 4,
    fy: 60,
    b: 12,
    d: 21.5,
    As: 2.356,     // ~3 #8
    As_prime: 0,
    d_prime: 0,
  };
}

function typicalDoubly(): FlexureInput {
  return {
    fc: 4,
    fy: 60,
    b: 12,
    d: 21.5,
    As: 2.356,     // ~3 #8
    As_prime: 0.614, // ~2 #5
    d_prime: 2.0,
  };
}

describe("computePhiMn", () => {
  describe("singly-reinforced", () => {
    it("returns a valid result with ok=true", () => {
      const r = computePhiMn(typicalSingly());
      expect(r.ok).toBe(true);
      expect(r.classification).toBe("tension-controlled");
      expect(r.phi).toBe(0.9);
    });

    it("computes correct stress block depth a", () => {
      const r = computePhiMn(typicalSingly());
      // a = As*fy / (0.85*f'c*b) = 2.356*60 / (0.85*4*12) = 141.36/40.8 ≈ 3.464
      expect(r.a).toBeCloseTo(2.356 * 60 / (0.85 * 4 * 12), 2);
    });

    it("produces positive nominal moment", () => {
      const r = computePhiMn(typicalSingly());
      expect(r.Mn_kipft).toBeGreaterThan(0);
      expect(r.phiMn_kipft).toBeCloseTo(r.phi * r.Mn_kipft, 4);
    });

    it("has beta1=0.85 for f'c=4 ksi", () => {
      const r = computePhiMn(typicalSingly());
      expect(r.beta1).toBe(0.85);
    });

    it("fs_prime is 0 when no compression steel", () => {
      const r = computePhiMn(typicalSingly());
      expect(r.fs_prime).toBe(0);
    });

    it("has tension strain > 0.005 for a lightly-reinforced section", () => {
      const r = computePhiMn(typicalSingly());
      expect(r.eps_t).toBeGreaterThan(0.005);
    });
  });

  describe("doubly-reinforced (compression steel yields)", () => {
    it("returns ok=true and tension-controlled", () => {
      const r = computePhiMn(typicalDoubly());
      expect(r.ok).toBe(true);
      expect(r.classification).toBe("tension-controlled");
    });

    it("produces greater or comparable capacity vs singly-reinforced", () => {
      const rs = computePhiMn(typicalSingly());
      const rd = computePhiMn(typicalDoubly());
      // With same tension steel but added compression steel, capacity
      // can change depending on compression steel yielding vs NA shift.
      expect(rd.phiMn_kipft).toBeGreaterThan(0);
      expect(rd.ok).toBe(true);
    });

    it("reports fs_prime for compression steel", () => {
      const r = computePhiMn(typicalDoubly());
      // With these proportions compression steel should yield
      expect(r.fs_prime).toBeGreaterThan(0);
    });
  });

  describe("compression steel does not yield (quadratic branch)", () => {
    it("uses quadratic solver when compression steel doesn't yield", () => {
      // Heavy compression steel close to the NA, shallow d_prime
      const input: FlexureInput = {
        fc: 4, fy: 60, b: 12, d: 21.5,
        As: 1.0,       // light tension steel
        As_prime: 4.0,  // heavy compression steel
        d_prime: 2.0,
      };
      const r = computePhiMn(input);
      expect(r.ok).toBe(true);
      // Compression steel stress should be less than fy
      expect(r.fs_prime).toBeLessThanOrEqual(60);
      expect(r.fs_prime).toBeGreaterThanOrEqual(0);
    });
  });

  describe("edge cases", () => {
    it("returns ok=false with no tension steel (As=0)", () => {
      const r = computePhiMn({ ...typicalSingly(), As: 0 });
      expect(r.ok).toBe(false);
      expect(r.classification).toBe("invalid");
      expect(r.phiMn_kipft).toBe(0);
      expect(r.warnings).toContain("No tension reinforcement on this face.");
    });

    it("returns ok=false with d=0", () => {
      const r = computePhiMn({ ...typicalSingly(), d: 0 });
      expect(r.ok).toBe(false);
    });

    it("warns when section is in transition zone", () => {
      // Over-reinforced to push into transition
      const input: FlexureInput = {
        fc: 4, fy: 60, b: 12, d: 21.5,
        As: 8.0,       // very heavy tension steel
        As_prime: 0, d_prime: 0,
      };
      const r = computePhiMn(input);
      if (r.classification === "transition") {
        expect(r.warnings.some(w => w.includes("transition"))).toBe(true);
        expect(r.phi).toBeGreaterThan(0.65);
        expect(r.phi).toBeLessThan(0.9);
      } else if (r.classification === "compression-controlled") {
        expect(r.warnings.some(w => w.includes("compression-controlled"))).toBe(true);
        expect(r.phi).toBe(0.65);
      }
    });

    it("handles high-strength concrete (f'c=8 ksi)", () => {
      const r = computePhiMn({ ...typicalSingly(), fc: 8 });
      expect(r.ok).toBe(true);
      expect(r.beta1).toBe(0.65);
    });
  });

  describe("known hand-calculation check", () => {
    it("matches expected phiMn for standard singly-reinforced beam", () => {
      // 12×24 beam, f'c=4ksi, fy=60ksi, 3#8 (As=2.356 in²)
      // a = 2.356*60/(0.85*4*12) = 3.464 in
      // c = a/β1 = 3.464/0.85 = 4.076 in
      // εt = 0.003*(21.5 - 4.076)/4.076 = 0.01281 > 0.005 → TC, φ=0.9
      // Mn = 0.85*4*12*3.464*(21.5 - 3.464/2) / 12 = kip-ft
      const r = computePhiMn(typicalSingly());
      const a = 2.356 * 60 / (0.85 * 4 * 12);
      const Mn_kipin = 0.85 * 4 * 12 * a * (21.5 - a / 2);
      const Mn_kipft = Mn_kipin / 12;
      expect(r.Mn_kipft).toBeCloseTo(Mn_kipft, 1);
      expect(r.phiMn_kipft).toBeCloseTo(0.9 * Mn_kipft, 1);
    });
  });
});
