import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  deleteInstanceLogo,
  setInstanceLogo,
} from "@/fetchers/admin/set-instance-logo";
import { ADMIN_SETTINGS_QUERY_KEY } from "@/hooks/queries/admin/use-admin-settings";
import { configQueryOptions } from "@/hooks/queries/config/use-get-config";
import { prepareBrandLogo } from "@/lib/prepare-brand-logo";

type BrandLogoVariant = "light" | "dark";

function refresh(queryClient: ReturnType<typeof useQueryClient>) {
  return (settings: unknown) => {
    queryClient.setQueriesData(
      { queryKey: ADMIN_SETTINGS_QUERY_KEY },
      settings,
    );
    void queryClient.invalidateQueries({
      queryKey: configQueryOptions().queryKey,
    });
  };
}

export function useSetInstanceLogo(variant: BrandLogoVariant) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const prepared = await prepareBrandLogo(file);
      return setInstanceLogo(variant, prepared);
    },
    onSuccess: refresh(queryClient),
  });
}

export function useDeleteInstanceLogo(variant: BrandLogoVariant) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteInstanceLogo(variant),
    onSuccess: refresh(queryClient),
  });
}
