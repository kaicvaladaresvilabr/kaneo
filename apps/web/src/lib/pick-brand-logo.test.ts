import { describe, expect, it } from "vite-plus/test";
import { pickBrandLogo } from "./pick-brand-logo";

describe("pickBrandLogo", () => {
  it("uses the logo that matches the theme", () => {
    const logos = { light: "/light", dark: "/dark" };
    expect(pickBrandLogo("light", logos)).toBe("/light");
    expect(pickBrandLogo("dark", logos)).toBe("/dark");
  });

  it("uses the only uploaded logo in both themes", () => {
    expect(pickBrandLogo("dark", { light: "/light", dark: null })).toBe(
      "/light",
    );
    expect(pickBrandLogo("light", { light: null, dark: "/dark" })).toBe(
      "/dark",
    );
  });

  it("stays empty when neither logo is set", () => {
    expect(pickBrandLogo("light", { light: null, dark: null })).toBeNull();
  });
});
