import { describe, it, expect } from "vitest";
import {
  rhoMin,
  reinforcementChecks,
  totalArea,
  type CheckResult,
} from "../checks";
import { computeGeometry, type BeamSection } from "../section";
import { barArea } from "../rebar";

describe("rhoMin", () => {
  it("returns max(3√f'c_psi / fy_psi, 200/fy_psi) per ACI 9.6.1.1", () => {
    // f'c=4ksi, fy=60ksi
    const fc_psi = 4000;
    const fy_psi = 60_000;
    const a = (3 * Math.sqrt(fc_psi)) / fy_psi;
    const b = 200 / fy_psi;
    expect(rhoMin(4, 60)).toBeCloseTo(Math.max(a, b), 6);
  });

  it("200/fy controls for low-strength concrete", () => {
    // f'c=3ksi: 3*√3000/60000 ≈ 0.00274, 200/60000 ≈ 0.00333
    expect(rhoMin(3, 60)).toBeCloseTo(200 / 60_000, 4);
  });

  it("3√f'c controls for higher-strength concrete", () => {
    // f'c=8ksi: 3*√8000/60000 ≈ 0.00447, 200/60000 ≈ 0.00333
    const expected = (3 * Math.sqrt(8000)) / 60_000;
    expect(rhoMin(8, 60)).toBeCloseTo(expected, 4);
  });
});

describe("reinforcementChecks", () => {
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

  it("passes ρ_min check for adequately reinforced bottom steel", () => {
    const section = makeSection();
    const geom = computeGeometry(section);
    const checks = reinforcementChecks(geom, section.layers);
    const rhoCheck = checks.find(c => c.rule.includes("ρ_min (bottom)"));
    expect(rhoCheck).toBeDefined();
    expect(rhoCheck!.level).toBe("ok");
  });

  it("fails ρ_min check for insufficient bottom steel", () => {
    // Single #3 bar in wide beam → very low ρ
    const section = makeSection({
      b: 36,
      layers: [{ side: "bottom", bar_size: "#3", num_bars: 1, dist: 2.5 }],
    });
    const geom = computeGeometry(section);
    const checks = reinforcementChecks(geom, section.layers);
    const rhoCheck = checks.find(c => c.rule.includes("ρ_min (bottom)"));
    expect(rhoCheck).toBeDefined();
    expect(rhoCheck!.level).toBe("fail");
  });

  it("warns about no bottom reinforcement when absent", () => {
    const section = makeSection({
      layers: [{ side: "top", bar_size: "#8", num_bars: 3, dist: 2.5 }],
    });
    const geom = computeGeometry(section);
    const checks = reinforcementChecks(geom, section.layers);
    const noBot = checks.find(c => c.rule === "Bottom reinforcement");
    expect(noBot).toBeDefined();
    expect(noBot!.level).toBe("warn");
  });

  it("reports info when no top reinforcement", () => {
    const section = makeSection();
    const geom = computeGeometry(section);
    const checks = reinforcementChecks(geom, section.layers);
    const noTop = checks.find(c => c.rule === "Top reinforcement");
    expect(noTop).toBeDefined();
    expect(noTop!.level).toBe("info");
  });

  it("warns about ρ > 0.04 (congested)", () => {
    // Large area in narrow, short beam to push ρ > 0.04
    const section = makeSection({
      b: 8,
      h: 18,
      layers: [{ side: "bottom", bar_size: "#11", num_bars: 4, dist: 2.5 }],
    });
    const geom = computeGeometry(section);
    const checks = reinforcementChecks(geom, section.layers);
    const rhoMax = checks.find(c => c.rule.includes("ρ_max"));
    expect(rhoMax).toBeDefined();
    expect(rhoMax!.level).toBe("warn");
  });

  it("catches cover violation", () => {
    // Bar centroid too close to face (dist < cover + db/2)
    const section = makeSection({
      layers: [{ side: "bottom", bar_size: "#8", num_bars: 3, dist: 1.0 }],
    });
    const geom = computeGeometry(section);
    const checks = reinforcementChecks(geom, section.layers);
    const coverCheck = checks.find(c => c.rule.includes("cover"));
    expect(coverCheck).toBeDefined();
    expect(coverCheck!.level).toBe("fail");
  });

  it("catches horizontal spacing violation", () => {
    // Many large bars in narrow beam
    const section = makeSection({
      b: 8,
      layers: [{ side: "bottom", bar_size: "#11", num_bars: 5, dist: 2.5 }],
    });
    const geom = computeGeometry(section);
    const checks = reinforcementChecks(geom, section.layers);
    const spacingCheck = checks.find(c => c.rule.includes("horizontal spacing"));
    expect(spacingCheck).toBeDefined();
    expect(spacingCheck!.level).toBe("fail");
  });

  it("catches vertical spacing violation between layers", () => {
    // Two bottom layers too close together
    const section = makeSection({
      layers: [
        { side: "bottom", bar_size: "#8", num_bars: 3, dist: 2.5 },
        { side: "bottom", bar_size: "#8", num_bars: 3, dist: 3.0 },
      ],
    });
    const geom = computeGeometry(section);
    const checks = reinforcementChecks(geom, section.layers);
    const vertCheck = checks.find(c => c.rule.includes("vertical spacing"));
    expect(vertCheck).toBeDefined();
    expect(vertCheck!.level).toBe("fail");
  });

  it("passes all spacing checks for a well-proportioned section", () => {
    const section = makeSection({
      b: 16,
      layers: [{ side: "bottom", bar_size: "#6", num_bars: 3, dist: 2.5 }],
    });
    const geom = computeGeometry(section);
    const checks = reinforcementChecks(geom, section.layers);
    const failures = checks.filter(c => c.level === "fail");
    expect(failures).toHaveLength(0);
  });
});

describe("totalArea", () => {
  it("sums bar areas for the given face", () => {
    const layers = [
      { side: "bottom" as const, bar_size: "#8" as const, num_bars: 3, dist: 2.5 },
      { side: "top" as const, bar_size: "#5" as const, num_bars: 2, dist: 2.0 },
    ];
    const botArea = totalArea(layers, "bottom");
    expect(botArea).toBeCloseTo(3 * barArea("#8"), 6);
    const topArea = totalArea(layers, "top");
    expect(topArea).toBeCloseTo(2 * barArea("#5"), 6);
  });

  it("returns 0 when no bars on that face", () => {
    const layers = [
      { side: "bottom" as const, bar_size: "#8" as const, num_bars: 3, dist: 2.5 },
    ];
    expect(totalArea(layers, "top")).toBe(0);
  });

  it("skips layers with num_bars=0", () => {
    const layers = [
      { side: "bottom" as const, bar_size: "#8" as const, num_bars: 0, dist: 2.5 },
    ];
    expect(totalArea(layers, "bottom")).toBe(0);
  });
});
