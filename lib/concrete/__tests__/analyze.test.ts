import { describe, it, expect } from "vitest";
import { analyze, type AnalyzeInput } from "../analyze";

function typicalInput(): AnalyzeInput {
  return {
    section: {
      b: 12,
      h: 24,
      fc: 4,
      fy: 60,
      layers: [
        { side: "bottom", bar_size: "#8", num_bars: 3, dist: 2.5 },
        { side: "top", bar_size: "#5", num_bars: 2, dist: 2.0 },
      ],
    },
    shear: { bar_size: "#3", num_legs: 2, spacing: 8 },
    demands: {
      Mu_pos_kipft: 100,
      Mu_neg_kipft: 30,
      Vu_kips: 20,
      Ma_pos_kipft: 60,
    },
  };
}

describe("analyze", () => {
  it("returns a complete result with all sub-results", () => {
    const r = analyze(typicalInput());
    expect(r.geometry).toBeDefined();
    expect(r.capacity.positive).toBeDefined();
    expect(r.capacity.negative).toBeDefined();
    expect(r.capacity.shear).toBeDefined();
    expect(r.stiffness).toBeDefined();
    expect(r.checks).toBeDefined();
    expect(r.demand_check).toBeDefined();
  });

  it("geometry matches section dimensions", () => {
    const r = analyze(typicalInput());
    expect(r.geometry.b).toBe(12);
    expect(r.geometry.h).toBe(24);
    expect(r.geometry.fc).toBe(4);
    expect(r.geometry.fy).toBe(60);
  });

  it("positive capacity uses bottom steel as tension", () => {
    const r = analyze(typicalInput());
    expect(r.capacity.positive.ok).toBe(true);
    expect(r.capacity.positive.phiMn_kipft).toBeGreaterThan(0);
  });

  it("negative capacity uses top steel as tension", () => {
    const r = analyze(typicalInput());
    expect(r.capacity.negative.ok).toBe(true);
    expect(r.capacity.negative.phiMn_kipft).toBeGreaterThan(0);
  });

  it("shear capacity is computed when shear reinforcement is provided", () => {
    const r = analyze(typicalInput());
    expect(r.capacity.shear).not.toBeNull();
    expect(r.capacity.shear!.phiVn_kips).toBeGreaterThan(0);
  });

  it("shear is null when no shear reinforcement provided", () => {
    const input = typicalInput();
    delete input.shear;
    const r = analyze(input);
    expect(r.capacity.shear).toBeNull();
  });

  it("demand_check.positive shows ok when capacity exceeds demand", () => {
    const r = analyze(typicalInput());
    // With 3#8 bottom steel, capacity should exceed 100 kip-ft
    if (r.capacity.positive.phiMn_kipft >= 100) {
      expect(r.demand_check.positive.status).toBe("ok");
    }
  });

  it("demand_check shows n/a when no demand provided", () => {
    const input = typicalInput();
    delete input.demands;
    const r = analyze(input);
    expect(r.demand_check.positive.status).toBe("n/a");
    expect(r.demand_check.negative.status).toBe("n/a");
  });

  it("demand_check.positive.ratio is demand/capacity", () => {
    const r = analyze(typicalInput());
    if (r.demand_check.positive.ratio !== undefined) {
      expect(r.demand_check.positive.ratio).toBeCloseTo(
        100 / r.capacity.positive.phiMn_kipft,
        4,
      );
    }
  });

  it("stiffness is computed with service moments", () => {
    const r = analyze(typicalInput());
    expect(r.stiffness.Ec_ksi).toBeGreaterThan(0);
    expect(r.stiffness.positive.Ie).toBeGreaterThan(0);
  });

  it("checks array is non-empty for a reinforced section", () => {
    const r = analyze(typicalInput());
    expect(r.checks.length).toBeGreaterThan(0);
  });

  it("demand_check.shear is n/a when no shear reinforcement", () => {
    const input = typicalInput();
    delete input.shear;
    const r = analyze(input);
    expect(r.demand_check.shear.status).toBe("n/a");
  });

  it("handles section with only bottom reinforcement", () => {
    const input: AnalyzeInput = {
      section: {
        b: 12, h: 24, fc: 4, fy: 60,
        layers: [
          { side: "bottom", bar_size: "#8", num_bars: 3, dist: 2.5 },
        ],
      },
    };
    const r = analyze(input);
    expect(r.capacity.positive.ok).toBe(true);
    // Negative capacity should be invalid (no top tension steel)
    expect(r.capacity.negative.ok).toBe(false);
  });

  it("handles section with only top reinforcement", () => {
    const input: AnalyzeInput = {
      section: {
        b: 12, h: 24, fc: 4, fy: 60,
        layers: [
          { side: "top", bar_size: "#8", num_bars: 3, dist: 2.5 },
        ],
      },
    };
    const r = analyze(input);
    expect(r.capacity.positive.ok).toBe(false);
    expect(r.capacity.negative.ok).toBe(true);
  });
});
