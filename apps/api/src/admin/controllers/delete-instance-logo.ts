import db from "../../database";
import {
  type BrandLogoVariant,
  clearBrandLogo,
} from "../../instance-settings/brand-logo";
import type { AdminAuditRequest } from "../audit/admin-audit-request";
import { recordAdminAction } from "../audit/record-admin-action";
import { readAdminSettings } from "../settings/read-admin-settings";

async function deleteInstanceLogo(
  variant: BrandLogoVariant,
  audit: AdminAuditRequest,
) {
  await db.transaction(async (tx) => {
    const removed = await clearBrandLogo(variant, tx);
    if (!removed) return;
    await recordAdminAction(
      {
        ...audit,
        action: "instance.brand_logo_removed",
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

export default deleteInstanceLogo;
