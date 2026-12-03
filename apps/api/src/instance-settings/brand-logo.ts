import { eq } from "drizzle-orm";
import db from "../database";
import { instanceSettingsTable } from "../database/schema";
import type { DbOrTx } from "../project-access/db-or-tx";
import { INSTANCE_SETTINGS_ID } from "./read-stored-settings";

export const BRAND_LOGO_VARIANTS = ["light", "dark"] as const;
export type BrandLogoVariant = (typeof BRAND_LOGO_VARIANTS)[number];

const columns = {
  light: {
    mimeType: instanceSettingsTable.brandLogoLightMimeType,
    size: instanceSettingsTable.brandLogoLightSize,
    data: instanceSettingsTable.brandLogoLightData,
    updatedAt: instanceSettingsTable.brandLogoLightUpdatedAt,
  },
  dark: {
    mimeType: instanceSettingsTable.brandLogoDarkMimeType,
    size: instanceSettingsTable.brandLogoDarkSize,
    data: instanceSettingsTable.brandLogoDarkData,
    updatedAt: instanceSettingsTable.brandLogoDarkUpdatedAt,
  },
} as const;

export function isBrandLogoVariant(value: string): value is BrandLogoVariant {
  return (BRAND_LOGO_VARIANTS as readonly string[]).includes(value);
}

export function brandLogoUrl(
  variant: BrandLogoVariant,
  updatedAt: Date | null,
) {
  if (!updatedAt) return null;
  return `/api/config/logo/${variant}?v=${updatedAt.getTime()}`;
}

export async function readBrandLogoUpdatedAt(
  variant: BrandLogoVariant,
  tx: DbOrTx = db,
) {
  const column = columns[variant];
  const [row] = await tx
    .select({
      mimeType: column.mimeType,
      updatedAt: column.updatedAt,
    })
    .from(instanceSettingsTable)
    .where(eq(instanceSettingsTable.id, INSTANCE_SETTINGS_ID))
    .limit(1);
  if (!row?.mimeType || !row.updatedAt) return null;
  return row.updatedAt;
}

export async function readBrandLogoUrls(tx: DbOrTx = db) {
  const [row] = await tx
    .select({
      lightMimeType: columns.light.mimeType,
      lightUpdatedAt: columns.light.updatedAt,
      darkMimeType: columns.dark.mimeType,
      darkUpdatedAt: columns.dark.updatedAt,
    })
    .from(instanceSettingsTable)
    .where(eq(instanceSettingsTable.id, INSTANCE_SETTINGS_ID))
    .limit(1);
  return {
    light: brandLogoUrl(
      "light",
      row?.lightMimeType && row.lightUpdatedAt ? row.lightUpdatedAt : null,
    ),
    dark: brandLogoUrl(
      "dark",
      row?.darkMimeType && row.darkUpdatedAt ? row.darkUpdatedAt : null,
    ),
  };
}

export async function readBrandLogo(
  variant: BrandLogoVariant,
  tx: DbOrTx = db,
) {
  const column = columns[variant];
  const [row] = await tx
    .select({
      mimeType: column.mimeType,
      size: column.size,
      data: column.data,
      updatedAt: column.updatedAt,
    })
    .from(instanceSettingsTable)
    .where(eq(instanceSettingsTable.id, INSTANCE_SETTINGS_ID))
    .limit(1);
  if (!row?.mimeType || !row.data || !row.size || !row.updatedAt) return null;
  return {
    mimeType: row.mimeType,
    size: row.size,
    data: row.data,
    updatedAt: row.updatedAt,
  };
}

export async function saveBrandLogo(
  variant: BrandLogoVariant,
  input: { mimeType: string; bytes: Buffer },
  tx: DbOrTx = db,
) {
  const { mimeType, bytes } = input;
  const updatedAt = new Date();
  await tx
    .insert(instanceSettingsTable)
    .values({ id: INSTANCE_SETTINGS_ID })
    .onConflictDoNothing();
  await tx
    .update(instanceSettingsTable)
    .set(
      variant === "light"
        ? {
            brandLogoLightMimeType: mimeType,
            brandLogoLightSize: bytes.length,
            brandLogoLightData: bytes,
            brandLogoLightUpdatedAt: updatedAt,
          }
        : {
            brandLogoDarkMimeType: mimeType,
            brandLogoDarkSize: bytes.length,
            brandLogoDarkData: bytes,
            brandLogoDarkUpdatedAt: updatedAt,
          },
    )
    .where(eq(instanceSettingsTable.id, INSTANCE_SETTINGS_ID));
  return updatedAt;
}

export async function clearBrandLogo(
  variant: BrandLogoVariant,
  tx: DbOrTx = db,
) {
  const updatedAt = await readBrandLogoUpdatedAt(variant, tx);
  if (!updatedAt) return false;
  await tx
    .update(instanceSettingsTable)
    .set(
      variant === "light"
        ? {
            brandLogoLightMimeType: null,
            brandLogoLightSize: null,
            brandLogoLightData: null,
            brandLogoLightUpdatedAt: null,
          }
        : {
            brandLogoDarkMimeType: null,
            brandLogoDarkSize: null,
            brandLogoDarkData: null,
            brandLogoDarkUpdatedAt: null,
          },
    )
    .where(eq(instanceSettingsTable.id, INSTANCE_SETTINGS_ID));
  return true;
}
