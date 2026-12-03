import { useEffect, useState } from "react";
import { useUserPreferencesStore } from "@/store/user-preferences";

function systemPrefersDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** The theme actually painted on the page, including the system choice. */
export function useResolvedTheme() {
  const theme = useUserPreferencesStore((state) => state.theme);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => setSystemDark(media.matches);
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  if (theme === "system") return systemDark ? "dark" : "light";
  return theme;
}
