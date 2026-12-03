import { useLocation } from "@tanstack/react-router";
import type * as React from "react";
import { useEffect } from "react";

import { NavMain } from "@/components/nav-main";
import { NavProjects } from "@/components/nav-projects";
import { NavSecondary } from "@/components/nav-secondary";
import { ThemeToggleDropdown } from "@/components/theme-toggle-dropdown";
import { TrialCard } from "@/components/trial-card";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import { VersionDisplay } from "@/components/version-display";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";
import useGetConfig from "@/hooks/queries/config/use-get-config";
import { useResolvedTheme } from "@/hooks/use-resolved-theme";
import { pickBrandLogo } from "@/lib/pick-brand-logo";
import { resolveAvatarSrc } from "@/lib/resolve-avatar-src";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { setOpenMobile } = useSidebar();
  const pathname = useLocation({ select: (location) => location.pathname });
  const { data: config } = useGetConfig();
  const appearance = useResolvedTheme();
  const brandLogoUrl = config
    ? pickBrandLogo(appearance, {
        light: config.brandLogoLightUrl,
        dark: config.brandLogoDarkUrl,
      })
    : null;
  const brandLogoSrc = brandLogoUrl
    ? resolveAvatarSrc(brandLogoUrl)
    : undefined;

  // Navigation that doesn't start from a sidebar link (creating a project,
  // the command palette) must still dismiss the mobile drawer.
  useEffect(() => {
    if (pathname) setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  return (
    <Sidebar
      collapsible="offcanvas"
      variant="inset"
      className="border-none"
      {...props}
    >
      <SidebarHeader className="pt-1 pb-1.5">
        {brandLogoSrc ? (
          <img
            src={brandLogoSrc}
            alt={config?.instanceName ?? ""}
            className="h-10 max-w-full object-contain object-left px-2"
          />
        ) : null}
        <WorkspaceSwitcher />
      </SidebarHeader>
      <SidebarContent className="overflow-hidden gap-1 py-1">
        <NavMain />
        <NavProjects />
      </SidebarContent>
      <SidebarFooter>
        <NavSecondary />
        <TrialCard />
        <div className="flex items-center justify-between">
          <VersionDisplay />
          <ThemeToggleDropdown />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
