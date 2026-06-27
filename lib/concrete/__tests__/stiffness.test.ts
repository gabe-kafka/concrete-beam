import { describe, it, expect } from "vitest";
import {
  crackedNA,
  sectionEcKsi,
  sectionFrKsi,
  computeStiffness,
  type CrackedInput,
  type SectionStiffnessInput,
} from "../stiffness";

describe("sectionEcKsi", () => {
  it("computes Ec = 57000√f'c_psi per ACI 19.2.2.1", () => {
    // f'c = 4 ksi → 4000 psi → Ec = 57000*√4000 / 1000 ksi
    const expected = (57_000 * Math.sqrt(4000)) / 1000;
    expect(sectionEcKsi(4)).toBeCloseTo(expected, 2);
  });

  it("increases with concrete strength", () => {
    expect(sectionEcKsi(6)).toBeGreaterThan(sectionEcKsi(4));
    expect(sectionEcKsi(8)).toBeGreaterThan(sectionEcKsi(6));
  });
});

describe("sectionFrKsi", () => {
  it("computes fr = 7.5λ√f'c_psi per ACI 19.2.3.1", () => {
    const expected = (7.5 * 1.0 * Math.sqrt(4000)) / 1000;
    expect(sectionFrKsi(4)).toBeCloseTo(expected, 4);
  });
});

describe("crackedNA", () => {
  const baseInput: CrackedInput = {
    b: 12,
    d: 21.5,
    d_prime: 0,
    As: 2.356,
    As_prime: 0,
    Ec_ksi: sectionEcKsi(4),
    Es_ksi: 29_000,
  };

  it("computes NA depth and Icr for singly-reinforced section", () => {
    const r = crackedNA(baseInput);
    expect(r.kd).toBeGreaterThan(0);
    expect(r.kd).toBeLessThan(baseInput.d);
    expect(r.Icr).toBeGreaterThan(0);
  });

  it("returns NaN when As=0", () => {
    const r = crackedNA({ ...baseInput, As: 0 });
    expect(r.kd).toBeNaN();
    expect(r.Icr).toBeNaN();
  });

  it("returns NaN when d=0", () => {
    const r = crackedNA({ ...baseInput, d: 0 });
    expect(r.kd).toBeNaN();
    expect(r.Icr).toBeNaN();
  });

  it("includes compression steel effect when present", () => {
    const withoutComp = crackedNA(baseInput);
    const withComp = crackedNA({
      ...baseInput,
      As_prime: 1.2,
      d_prime: 2.0,
    });
    // Compression steel shifts the NA upward (closer to comp face)
    // and changes Icr
    expect(withComp.kd).not.toBeCloseTo(withoutComp.kd, 2);
    expect(withComp.Icr).not.toBeCloseTo(withoutComp.Icr, 0);
  });

  it("produces Icr < Ig for typical reinforcement ratios", () => {
    const r = crackedNA(baseInput);
    const Ig = (12 * 24 ** 3) / 12;  // b*h³/12
    expect(r.Icr).toBeLessThan(Ig);
  });
});

describe("computeStiffness", () => {
  function typicalInput(): SectionStiffnessInput {
    return {
      fc: 4,
      b: 12,
      h: 24,
      d_pos: 21.5,
      d_prime_pos: 2.0,
      As_pos: 2.356,
      As_prime_pos: 0.614,
      d_neg: 22.0,
      d_prime_neg: 2.5,
      As_neg: 0.614,
      As_prime_neg: 2.356,
    };
  }

  it("returns Ec, Ig, yt, fr, Mcr", () => {
    const r = computeStiffness(typicalInput());
    expect(r.Ec_ksi).toBeGreaterThan(0);
    expect(r.Ig).toBeCloseTo((12 * 24 ** 3) / 12, 0);
    expect(r.yt).toBe(12);   // h/2
    expect(r.fr_ksi).toBeGreaterThan(0);
    expect(r.Mcr_kipft).toBeGreaterThan(0);
  });

  it("returns positive and negative one-sided stiffness results", () => {
    const r = computeStiffness(typicalInput());
    expect(r.positive.kd).toBeGreaterThan(0);
    expect(r.positive.Icr).toBeGreaterThan(0);
    expect(r.positive.Ie).toBeGreaterThan(0);
    expect(r.negative.kd).toBeGreaterThan(0);
    expect(r.negative.Icr).toBeGreaterThan(0);
  });

  it("uses Ig when Ma is not provided", () => {
    const r = computeStiffness(typicalInput());
    expect(r.positive.Ie).toBeCloseTo(r.Ig, 0);
    expect(r.positive.is_cracked).toBe(false);
    expect(r.positive.Ma_over_Mcr).toBeNaN();
  });

  it("uses Ig when Ma < (2/3)*Mcr", () => {
    const inp = { ...typicalInput(), Ma_pos_kipft: 1 };  // very small moment
    const r = computeStiffness(inp);
    expect(r.positive.is_cracked).toBe(false);
    expect(r.positive.Ie).toBeCloseTo(r.Ig, 0);
  });

  it("reduces Ie below Ig when Ma > (2/3)*Mcr (cracked)", () => {
    const inp = { ...typicalInput(), Ma_pos_kipft: 200 };  // large moment
    const r = computeStiffness(inp);
    expect(r.positive.is_cracked).toBe(true);
    expect(r.positive.Ie).toBeLessThan(r.Ig);
    expect(r.positive.Ie).toBeGreaterThanOrEqual(r.positive.Icr);
  });

  it("Ie/Ig ratio is between 0 and 1 for cracked section", () => {
    const inp = { ...typicalInput(), Ma_pos_kipft: 200 };
    const r = computeStiffness(inp);
    expect(r.positive.Ie_over_Ig).toBeGreaterThan(0);
    expect(r.positive.Ie_over_Ig).toBeLessThanOrEqual(1);
  });

  it("EIeff = Ec * Ie", () => {
    const inp = { ...typicalInput(), Ma_pos_kipft: 200 };
    const r = computeStiffness(inp);
    expect(r.positive.EIeff_kipin2).toBeCloseTo(r.Ec_ksi * r.positive.Ie, 0);
  });
});
