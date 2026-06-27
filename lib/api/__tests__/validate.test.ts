import { describe, it, expect } from "vitest";
import {
  validateAnalyze,
  validateCapacity,
  validateStiffness,
  validateDesign,
  validateCheck,
} from "../validate";

function validSection() {
  return {
    b: 12, h: 24, fc: 4, fy: 60,
    layers: [
      { side: "bottom", bar_size: "#8", num_bars: 3, dist: 2.5 },
    ],
  };
}

function validShear() {
  return { bar_size: "#3", num_legs: 2, spacing: 8 };
}

describe("validateAnalyze", () => {
  it("returns null for valid input", () => {
    expect(validateAnalyze({ section: validSection() })).toBeNull();
  });

  it("returns null with shear and demands", () => {
    expect(
      validateAnalyze({
        section: validSection(),
        shear: validShear(),
        demands: { Mu_pos_kipft: 100, Vu_kips: 30 },
      }),
    ).toBeNull();
  });

  it("rejects non-object body", () => {
    expect(validateAnalyze(null)).not.toBeNull();
    expect(validateAnalyze("bad")).not.toBeNull();
  });

  it("rejects missing section fields", () => {
    expect(validateAnalyze({ section: {} })).not.toBeNull();
    expect(validateAnalyze({ section: { b: 12 } })).not.toBeNull();
  });

  it("rejects negative section dimensions", () => {
    const s = { ...validSection(), b: -1 };
    expect(validateAnalyze({ section: s })).not.toBeNull();
  });

  it("rejects invalid layer side", () => {
    const s = {
      ...validSection(),
      layers: [{ side: "left", bar_size: "#8", num_bars: 3, dist: 2.5 }],
    };
    expect(validateAnalyze({ section: s })).not.toBeNull();
  });

  it("rejects unknown rebar size", () => {
    const s = {
      ...validSection(),
      layers: [{ side: "bottom", bar_size: "#99", num_bars: 3, dist: 2.5 }],
    };
    expect(validateAnalyze({ section: s })).not.toBeNull();
  });

  it("rejects negative num_bars", () => {
    const s = {
      ...validSection(),
      layers: [{ side: "bottom", bar_size: "#8", num_bars: -1, dist: 2.5 }],
    };
    expect(validateAnalyze({ section: s })).not.toBeNull();
  });

  it("rejects non-integer num_bars", () => {
    const s = {
      ...validSection(),
      layers: [{ side: "bottom", bar_size: "#8", num_bars: 2.5, dist: 2.5 }],
    };
    expect(validateAnalyze({ section: s })).not.toBeNull();
  });

  it("rejects dist exceeding section height", () => {
    const s = {
      ...validSection(),
      layers: [{ side: "bottom", bar_size: "#8", num_bars: 3, dist: 30 }],
    };
    expect(validateAnalyze({ section: s })).not.toBeNull();
  });

  it("rejects negative demands", () => {
    expect(
      validateAnalyze({
        section: validSection(),
        demands: { Mu_pos_kipft: -10 },
      }),
    ).not.toBeNull();
  });

  it("accepts demands with zero values", () => {
    expect(
      validateAnalyze({
        section: validSection(),
        demands: { Mu_pos_kipft: 0 },
      }),
    ).toBeNull();
  });
});

describe("validateCapacity", () => {
  it("returns null for valid input", () => {
    expect(validateCapacity({ section: validSection() })).toBeNull();
  });

  it("returns null with valid shear", () => {
    expect(
      validateCapacity({ section: validSection(), shear: validShear() }),
    ).toBeNull();
  });

  it("rejects invalid shear bar_size", () => {
    expect(
      validateCapacity({
        section: validSection(),
        shear: { bar_size: "#99", num_legs: 2, spacing: 8 },
      }),
    ).not.toBeNull();
  });

  it("rejects shear num_legs < 2", () => {
    expect(
      validateCapacity({
        section: validSection(),
        shear: { bar_size: "#3", num_legs: 1, spacing: 8 },
      }),
    ).not.toBeNull();
  });

  it("rejects shear spacing <= 0", () => {
    expect(
      validateCapacity({
        section: validSection(),
        shear: { bar_size: "#3", num_legs: 2, spacing: 0 },
      }),
    ).not.toBeNull();
  });
});

describe("validateStiffness", () => {
  it("returns null for valid input", () => {
    expect(validateStiffness({ section: validSection() })).toBeNull();
  });

  it("accepts optional Ma fields", () => {
    expect(
      validateStiffness({
        section: validSection(),
        Ma_pos_kipft: 50,
        Ma_neg_kipft: 30,
      }),
    ).toBeNull();
  });

  it("rejects negative Ma values", () => {
    expect(
      validateStiffness({ section: validSection(), Ma_pos_kipft: -1 }),
    ).not.toBeNull();
  });
});

describe("validateDesign", () => {
  const validDesign = {
    b: 12, h: 24, fc: 4, fy: 60, d_pos: 21.5,
    Mu_pos_kipft: 100,
  };

  it("returns null for valid input", () => {
    expect(validateDesign(validDesign)).toBeNull();
  });

  it("rejects missing required fields", () => {
    expect(validateDesign({ b: 12, h: 24, fc: 4, fy: 60, Mu_pos_kipft: 100 })).not.toBeNull();
  });

  it("rejects when no Mu is provided", () => {
    expect(validateDesign({ b: 12, h: 24, fc: 4, fy: 60, d_pos: 21.5 })).not.toBeNull();
  });

  it("rejects invalid phi", () => {
    expect(validateDesign({ ...validDesign, phi: 1.5 })).not.toBeNull();
    expect(validateDesign({ ...validDesign, phi: 0 })).not.toBeNull();
    expect(validateDesign({ ...validDesign, phi: -0.5 })).not.toBeNull();
  });

  it("accepts valid phi", () => {
    expect(validateDesign({ ...validDesign, phi: 0.9 })).toBeNull();
    expect(validateDesign({ ...validDesign, phi: 1.0 })).toBeNull();
  });

  it("accepts optional d_neg and d_prime fields", () => {
    expect(
      validateDesign({
        ...validDesign,
        d_neg: 22.0,
        d_prime_pos: 2.0,
        d_prime_neg: 2.5,
        Mu_neg_kipft: 50,
      }),
    ).toBeNull();
  });
});

describe("validateCheck", () => {
  it("returns null for valid input (same as analyze)", () => {
    expect(validateCheck({ section: validSection() })).toBeNull();
  });

  it("rejects invalid section", () => {
    expect(validateCheck({ section: {} })).not.toBeNull();
  });
});
