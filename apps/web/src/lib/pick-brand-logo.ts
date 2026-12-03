export function pickBrandLogo(
  appearance: "light" | "dark",
  logos: { light: string | null | undefined; dark: string | null | undefined },
) {
  const light = logos.light ?? null;
  const dark = logos.dark ?? null;
  return appearance === "dark" ? (dark ?? light) : (light ?? dark);
}
