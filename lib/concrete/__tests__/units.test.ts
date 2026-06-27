import { describe, it, expect } from "vitest";
import {
  E_S_KSI,
  EPS_CU,
  LAMBDA_NORMAL,
  PHI_FLEXURE_TC,
  PHI_FLEXURE_CC,
  PHI_SHEAR,
  ksiToPsi,
  kipinToKipft,
  kipftToKipin,
} from "../units";

describe("unit constants", () => {
  it("E_S_KSI is 29000 per ACI 20.2.2.2", () => {
    expect(E_S_KSI).toBe(29_000);
  });

  it("EPS_CU is 0.003 per ACI 22.2.2.1", () => {
    expect(EPS_CU).toBe(0.003);
  });

  it("LAMBDA_NORMAL is 1.0 for normal-weight concrete", () => {
    expect(LAMBDA_NORMAL).toBe(1.0);
  });

  it("PHI_FLEXURE_TC is 0.9 (tension-controlled)", () => {
    expect(PHI_FLEXURE_TC).toBe(0.9);
  });

  it("PHI_FLEXURE_CC is 0.65 (compression-controlled, tied)", () => {
    expect(PHI_FLEXURE_CC).toBe(0.65);
  });

  it("PHI_SHEAR is 0.75", () => {
    expect(PHI_SHEAR).toBe(0.75);
  });
});

describe("unit conversions", () => {
  it("ksiToPsi multiplies by 1000", () => {
    expect(ksiToPsi(4)).toBe(4000);
    expect(ksiToPsi(0)).toBe(0);
    expect(ksiToPsi(1.5)).toBe(1500);
  });

  it("kipinToKipft divides by 12", () => {
    expect(kipinToKipft(120)).toBe(10);
    expect(kipinToKipft(0)).toBe(0);
    expect(kipinToKipft(12)).toBe(1);
  });

  it("kipftToKipin multiplies by 12", () => {
    expect(kipftToKipin(10)).toBe(120);
    expect(kipftToKipin(0)).toBe(0);
    expect(kipftToKipin(1)).toBe(12);
  });

  it("kipinToKipft and kipftToKipin are inverses", () => {
    const value = 42.7;
    expect(kipinToKipft(kipftToKipin(value))).toBeCloseTo(value, 10);
    expect(kipftToKipin(kipinToKipft(value))).toBeCloseTo(value, 10);
  });
});
