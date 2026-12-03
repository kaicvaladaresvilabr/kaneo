import { describe, expect, it } from "vite-plus/test";
import { brandLogoUrl } from "./brand-logo";

describe("brandLogoUrl", () => {
  it("stays empty until a logo is saved", () => {
    expect(brandLogoUrl("light", null)).toBeNull();
    expect(brandLogoUrl("dark", null)).toBeNull();
  });

  it("keeps the light and dark logos on different addresses", () => {
    const updatedAt = new Date(1_700_000_000_000);
    expect(brandLogoUrl("light", updatedAt)).toBe(
      "/api/config/logo/light?v=1700000000000",
    );
    expect(brandLogoUrl("dark", updatedAt)).toBe(
      "/api/config/logo/dark?v=1700000000000",
    );
  });
});
