import { ImageMinusIcon, ImageUpIcon } from "lucide-react";
import { type ChangeEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  useDeleteInstanceLogo,
  useSetInstanceLogo,
} from "@/hooks/mutations/admin/use-instance-logo";
import { ACCEPTED_BRAND_LOGO_TYPES } from "@/lib/prepare-brand-logo";
import { resolveAvatarSrc } from "@/lib/resolve-avatar-src";
import { toast } from "@/lib/toast";

type BrandLogoVariant = "light" | "dark";

type BrandLogoRowProps = {
  brandLogoLightUrl: string | null;
  brandLogoDarkUrl: string | null;
};

export function BrandLogoRow({
  brandLogoLightUrl,
  brandLogoDarkUrl,
}: BrandLogoRowProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-3 px-4 py-3.5">
      <div className="space-y-0.5">
        <p className="text-sm font-medium">
          {t("settings:adminSettings.brandLogo")}
        </p>
        <p className="text-xs text-muted-foreground">
          {t("settings:adminSettings.brandLogoDescription")}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <LogoSlot
          variant="light"
          url={brandLogoLightUrl}
          title={t("settings:adminSettings.brandLogoLight")}
        />
        <LogoSlot
          variant="dark"
          url={brandLogoDarkUrl}
          title={t("settings:adminSettings.brandLogoDark")}
        />
      </div>
    </div>
  );
}

function LogoSlot({
  variant,
  url,
  title,
}: {
  variant: BrandLogoVariant;
  url: string | null;
  title: string;
}) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useSetInstanceLogo(variant);
  const remove = useDeleteInstanceLogo(variant);
  const pending = upload.isPending || remove.isPending;
  const src = url ? resolveAvatarSrc(url) : undefined;

  const handleSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      await upload.mutateAsync(file);
      toast.success(t("settings:adminSettings.brandLogoSaved"), {
        icon: ImageUpIcon,
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("settings:adminSettings.brandLogoError"),
      );
    }
  };

  const handleRemove = async () => {
    try {
      await remove.mutateAsync();
      toast.success(t("settings:adminSettings.brandLogoRemoved"), {
        icon: ImageMinusIcon,
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("settings:adminSettings.brandLogoError"),
      );
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3">
      <p className="text-xs font-medium">{title}</p>
      <div
        className={
          variant === "dark"
            ? "flex h-14 items-center rounded-md bg-zinc-950 px-3"
            : "flex h-14 items-center rounded-md bg-white px-3"
        }
      >
        {src ? (
          <img
            src={src}
            alt=""
            className="h-8 max-w-full object-contain object-left"
          />
        ) : (
          <span className="text-xs text-zinc-400">
            {t("settings:adminSettings.brandLogoEmpty")}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_BRAND_LOGO_TYPES}
          className="sr-only"
          onChange={handleSelected}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
        >
          {t("settings:adminSettings.brandLogoChoose")}
        </Button>
        {url ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={handleRemove}
          >
            {t("settings:adminSettings.brandLogoRemove")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
