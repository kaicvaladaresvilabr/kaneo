import { HTTPException } from "hono/http-exception";
import db from "../../database";
import {
  type BrandLogoVariant,
  saveBrandLogo,
} from "../../instance-settings/brand-logo";
import { decodeAvatarUpload } from "../../user/avatar";
import type { AdminAuditRequest } from "../audit/admin-audit-request";
import { recordAdminAction } from "../audit/record-admin-action";
import { readAdminSettings } from "../settings/read-admin-settings";

async function setInstanceLogo(
  variant: BrandLogoVariant,
  input: { contentType: string; data: string },
  audit: AdminAuditRequest,
) {
  let decoded: ReturnType<typeof decodeAvatarUpload>;
  try {
    decoded = decodeAvatarUpload(input);
  } catch (error) {
    throw new HTTPException(400, {
      message: error instanceof Error ? error.message : "Invalid logo upload",
    });
  }

  await db.transaction(async (tx) => {
    await saveBrandLogo(variant, decoded, tx);
    await recordAdminAction(
      {
        ...audit,
        action: "instance.brand_logo_changed",
        targetType: "instance",
        targetId: null,
        targetLabel: variant,
        metadata: { theme: variant },
      },
      tx,
    );
  });
  return readAdminSettings();
}

export default setInstanceLogo;
