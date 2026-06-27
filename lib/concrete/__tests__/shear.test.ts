import { describe, it, expect } from "vitest";
import { computePhiVn, type ShearInput } from "../shear";
import { PHI_SHEAR } from "../units";
import { barArea } from "../rebar";

function typicalShear(): ShearInput {
  return {
    fc: 4,    // ksi
    fy: 60,   // ksi
    b: 12,    // in
    d: 21.5,  // in
    shear: {
      bar_size: "#3",
      num_legs: 2,
      spacing: 8,   // in
    },
  };
}

describe("computePhiVn", () => {
  it("returns correct phi factor per ACI 21.2.1", () => {
    const r = computePhiVn(typicalShear());
    expect(r.phi).toBe(PHI_SHEAR);
    expect(r.phi).toBe(0.75);
  });

  it("computes Vc using simplified ACI formula", () => {
    const r = computePhiVn(typicalShear());
    // Vc = 2*λ*√(f'c_psi)*b*d / 1000
    // = 2*1.0*√4000*12*21.5 / 1000
    const expected_Vc = (2 * 1.0 * Math.sqrt(4000) * 12 * 21.5) / 1000;
    expect(r.Vc_kips).toBeCloseTo(expected_Vc, 2);
  });

  it("computes Vs from stirrup reinforcement", () => {
    const r = computePhiVn(typicalShear());
    // Av = 2 * barArea(#3)
    const Av = 2 * barArea("#3");
    // Vs = Av*fy_psi*d / s / 1000
    const expected_Vs = (Av * 60_000 * 21.5) / 8 / 1000;
    expect(r.Vs_kips).toBeCloseTo(expected_Vs, 2);
  });

  it("Vn = Vc + Vs and phiVn = phi * Vn", () => {
    const r = computePhiVn(typicalShear());
    expect(r.Vn_kips).toBeCloseTo(r.Vc_kips + r.Vs_kips, 4);
    expect(r.phiVn_kips).toBeCloseTo(0.75 * r.Vn_kips, 4);
  });

  it("reports correct Av (total stirrup leg area)", () => {
    const r = computePhiVn(typicalShear());
    const expected_Av = 2 * barArea("#3");
    expect(r.Av).toBeCloseTo(expected_Av, 6);
  });

  it("caps Vs at 8√f'c*b*d when Vs exceeds limit", () => {
    // Very tight spacing with large bars to exceed the Vs cap
    const input: ShearInput = {
      fc: 4, fy: 60, b: 12, d: 21.5,
      shear: { bar_size: "#8", num_legs: 4, spacing: 2 },
    };
    const r = computePhiVn(input);
    const Vs_max = (8 * Math.sqrt(4000) * 12 * 21.5) / 1000;
    expect(r.Vs_kips).toBeCloseTo(Vs_max, 2);
    expect(r.warnings.length).toBeGreaterThan(0);
    expect(r.warnings[0]).toContain("Vs exceeds maximum");
  });

  it("returns Vs=0 when spacing is 0", () => {
    const input: ShearInput = {
      ...typicalShear(),
      shear: { bar_size: "#3", num_legs: 2, spacing: 0 },
    };
    const r = computePhiVn(input);
    expect(r.Vs_kips).toBe(0);
  });

  it("has no warnings for normal inputs", () => {
    const r = computePhiVn(typicalShear());
    expect(r.warnings).toHaveLength(0);
  });
});
