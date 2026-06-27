import { describe, it, expect } from "vitest";
import { computeGeometry, DEFAULT_COVER, type BeamSection } from "../section";

function makeSection(overrides?: Partial<BeamSection>): BeamSection {
  return {
    b: 12,
    h: 24,
    fc: 4,
    fy: 60,
    layers: [
      { side: "bottom", bar_size: "#8", num_bars: 3, dist: 2.5 },
    ],
    ...overrides,
  };
}

describe("DEFAULT_COVER", () => {
  it("is 1.5 in on all faces", () => {
    expect(DEFAULT_COVER).toEqual({ top: 1.5, bottom: 1.5, side: 1.5 });
  });
});

describe("computeGeometry", () => {
  it("computes bottom-only reinforcement geometry", () => {
    const g = computeGeometry(makeSection());
    expect(g.b).toBe(12);
    expect(g.h).toBe(24);
    expect(g.fc).toBe(4);
    expect(g.fy).toBe(60);
    // 3 #8 bars → As = 3 * π/4 ≈ 2.356 in²
    expect(g.As_bottom).toBeCloseTo(3 * Math.PI / 4, 4);
    expect(g.As_top).toBe(0);
    // Centroid at 2.5 in from bottom
    expect(g.centroid_bottom).toBeCloseTo(2.5, 10);
    // d_pos = h - centroid_bottom = 24 - 2.5 = 21.5
    expect(g.d_pos).toBeCloseTo(21.5, 10);
    // No top steel → NaN
    expect(g.centroid_top).toBeNaN();
    expect(g.d_prime_pos).toBeNaN();
    expect(g.d_neg).toBeNaN();
    expect(g.d_prime_neg).toBeCloseTo(2.5, 10);
  });

  it("computes doubly-reinforced geometry", () => {
    const g = computeGeometry(makeSection({
      layers: [
        { side: "bottom", bar_size: "#8", num_bars: 3, dist: 2.5 },
        { side: "top", bar_size: "#5", num_bars: 2, dist: 2.0 },
      ],
    }));
    expect(g.As_bottom).toBeGreaterThan(0);
    expect(g.As_top).toBeGreaterThan(0);
    expect(g.centroid_bottom).toBeCloseTo(2.5, 10);
    expect(g.centroid_top).toBeCloseTo(2.0, 10);
    expect(g.d_pos).toBeCloseTo(21.5, 10);
    expect(g.d_prime_pos).toBeCloseTo(2.0, 10);
    expect(g.d_neg).toBeCloseTo(22.0, 10);
    expect(g.d_prime_neg).toBeCloseTo(2.5, 10);
  });

  it("handles multiple layers on the same face via weighted centroid", () => {
    const g = computeGeometry(makeSection({
      layers: [
        { side: "bottom", bar_size: "#8", num_bars: 3, dist: 2.5 },
        { side: "bottom", bar_size: "#8", num_bars: 3, dist: 5.0 },
      ],
    }));
    // Equal areas at 2.5 and 5.0 → centroid at 3.75
    expect(g.centroid_bottom).toBeCloseTo(3.75, 10);
    expect(g.As_bottom).toBeCloseTo(6 * Math.PI / 4, 4);
  });

  it("skips layers with num_bars = 0", () => {
    const g = computeGeometry(makeSection({
      layers: [
        { side: "bottom", bar_size: "#8", num_bars: 0, dist: 2.5 },
        { side: "bottom", bar_size: "#8", num_bars: 3, dist: 4.0 },
      ],
    }));
    expect(g.centroid_bottom).toBeCloseTo(4.0, 10);
    expect(g.As_bottom).toBeCloseTo(3 * Math.PI / 4, 4);
  });

  it("returns NaN values when no layers provided", () => {
    const g = computeGeometry(makeSection({ layers: [] }));
    expect(g.As_bottom).toBe(0);
    expect(g.As_top).toBe(0);
    expect(g.centroid_bottom).toBeNaN();
    expect(g.centroid_top).toBeNaN();
    expect(g.d_pos).toBeNaN();
    expect(g.d_neg).toBeNaN();
  });

  it("uses custom cover when provided", () => {
    const g = computeGeometry(makeSection({
      cover: { top: 2.0, bottom: 2.0, side: 2.0 },
    }));
    expect(g.cover).toEqual({ top: 2.0, bottom: 2.0, side: 2.0 });
  });

  it("merges partial cover with defaults", () => {
    const g = computeGeometry(makeSection({
      cover: { top: 2.0 },
    }));
    expect(g.cover).toEqual({ top: 2.0, bottom: 1.5, side: 1.5 });
  });
});
