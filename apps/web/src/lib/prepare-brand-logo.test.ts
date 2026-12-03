import { describe, expect, it } from "vite-plus/test";
import { fitBrandLogoSize } from "./prepare-brand-logo";

describe("fitBrandLogoSize", () => {
  it("keeps a wide logo wide", () => {
    expect(fitBrandLogoSize(1200, 200)).toEqual({ width: 480, height: 80 });
  });

  it("shrinks a tall logo to the height limit", () => {
    expect(fitBrandLogoSize(400, 800)).toEqual({ width: 60, height: 120 });
  });

  it("leaves a small logo unchanged", () => {
    expect(fitBrandLogoSize(180, 48)).toEqual({ width: 180, height: 48 });
  });
});
