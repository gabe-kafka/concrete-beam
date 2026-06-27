import { describe, it, expect } from "vitest";
import { beta1FromFc } from "../beta1";

describe("beta1FromFc", () => {
  it("returns 0.85 for f'c ≤ 4 ksi", () => {
    expect(beta1FromFc(3)).toBe(0.85);
    expect(beta1FromFc(4)).toBe(0.85);
    expect(beta1FromFc(2.5)).toBe(0.85);
  });

  it("returns 0.65 for f'c ≥ 8 ksi", () => {
    expect(beta1FromFc(8)).toBe(0.65);
    expect(beta1FromFc(10)).toBe(0.65);
    expect(beta1FromFc(12)).toBe(0.65);
  });

  it("interpolates linearly between 4 and 8 ksi", () => {
    // At 5 ksi: 0.85 − 0.05*(5−4) = 0.80
    expect(beta1FromFc(5)).toBeCloseTo(0.80, 10);
    // At 6 ksi: 0.85 − 0.05*(6−4) = 0.75
    expect(beta1FromFc(6)).toBeCloseTo(0.75, 10);
    // At 7 ksi: 0.85 − 0.05*(7−4) = 0.70
    expect(beta1FromFc(7)).toBeCloseTo(0.70, 10);
  });

  it("handles exact boundary values", () => {
    // At 4 ksi exactly: 0.85
    expect(beta1FromFc(4)).toBe(0.85);
    // At 8 ksi exactly: 0.65
    expect(beta1FromFc(8)).toBe(0.65);
  });
});
