import { describe, it, expect } from "vitest";
import {
  REBAR_DIAMETERS_IN,
  REBAR_SIZES,
  isRebarSize,
  barDiameter,
  barArea,
} from "../rebar";

describe("REBAR_DIAMETERS_IN", () => {
  it("contains all standard US rebar sizes", () => {
    expect(REBAR_DIAMETERS_IN["#3"]).toBe(0.375);
    expect(REBAR_DIAMETERS_IN["#8"]).toBe(1.0);
    expect(REBAR_DIAMETERS_IN["#11"]).toBe(1.41);
    expect(REBAR_DIAMETERS_IN["#18"]).toBe(2.257);
  });

  it("has 11 sizes total", () => {
    expect(Object.keys(REBAR_DIAMETERS_IN)).toHaveLength(11);
  });
});

describe("REBAR_SIZES", () => {
  it("is an array of all rebar size keys", () => {
    expect(REBAR_SIZES).toContain("#3");
    expect(REBAR_SIZES).toContain("#18");
    expect(REBAR_SIZES).toHaveLength(11);
  });
});

describe("isRebarSize", () => {
  it("returns true for valid rebar sizes", () => {
    expect(isRebarSize("#3")).toBe(true);
    expect(isRebarSize("#8")).toBe(true);
    expect(isRebarSize("#18")).toBe(true);
  });

  it("returns false for invalid strings", () => {
    expect(isRebarSize("#2")).toBe(false);
    expect(isRebarSize("#20")).toBe(false);
    expect(isRebarSize("")).toBe(false);
    expect(isRebarSize("8")).toBe(false);
  });
});

describe("barDiameter", () => {
  it("returns the nominal diameter for each size", () => {
    expect(barDiameter("#3")).toBe(0.375);
    expect(barDiameter("#4")).toBe(0.5);
    expect(barDiameter("#10")).toBe(1.27);
  });
});

describe("barArea", () => {
  it("returns π/4 · d² for each size", () => {
    // #8: d = 1.0 in → A = π/4 ≈ 0.7854
    expect(barArea("#8")).toBeCloseTo(Math.PI / 4, 6);
    // #4: d = 0.5 in → A = π/4 * 0.25 ≈ 0.19635
    expect(barArea("#4")).toBeCloseTo(Math.PI * 0.25 ** 2, 6);
  });

  it("matches known rebar areas from design tables", () => {
    // #3: 0.11 in²
    expect(barArea("#3")).toBeCloseTo(0.1104, 3);
    // #5: 0.31 in²
    expect(barArea("#5")).toBeCloseTo(0.3068, 3);
    // #9: 1.00 in²
    expect(barArea("#9")).toBeCloseTo(0.9993, 2);
  });
});
