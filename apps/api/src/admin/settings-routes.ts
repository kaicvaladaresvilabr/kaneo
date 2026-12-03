import {
  apiRouter,
  createRoute,
  errorResponse,
  jsonResponse,
  z,
} from "../openapi";
import { requireUserSession } from "../utils/require-user-session";
import { adminAuditRequest } from "./audit/admin-audit-request";
import deleteInstanceLogo from "./controllers/delete-instance-logo";
import getAdminSettings from "./controllers/get-admin-settings";
import setInstanceLogo from "./controllers/set-instance-logo";
import updateAdminSettings from "./controllers/update-admin-settings";
import { requireInstancePermission } from "./roles/require-instance-permission";
import {
  instanceSettingsSchema,
  updateInstanceSettingsBody,
} from "./settings/schema";
import { uploadAvatarBody } from "../user/schema";

const forbidden = errorResponse(
  "The caller lacks the instance permission or used an API key",
);

const getSettingsRoute = createRoute({
  method: "get",
  operationId: "getInstanceSettings",
  path: "/",
  tags: ["Admin"],
  summary: "Get instance settings",
  description:
    "Read the instance-wide settings, which ones an environment variable locks, and the choices for the default role and integrations. Requires the `instance:settings` instance permission; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("instance:settings"),
  ] as const,
  responses: {
    200: jsonResponse("Instance settings", instanceSettingsSchema),
    403: forbidden,
  },
});

const updateSettingsRoute = createRoute({
  method: "patch",
  operationId: "updateInstanceSettings",
  path: "/",
  tags: ["Admin"],
  summary: "Update instance settings",
  description:
    "Change one or more instance-wide settings. Other API instances apply a change within a few seconds. Requires the `instance:settings` instance permission; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("instance:settings"),
  ] as const,
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: updateInstanceSettingsBody } },
    },
  },
  responses: {
    200: jsonResponse("The saved settings", instanceSettingsSchema),
    400: errorResponse(
      "Invalid value, `admin` as the default role, an unknown role or integration, or email verification without SMTP",
    ),
    403: errorResponse(
      "The caller lacks the instance permission, used an API key, or chose a default role with permissions they lack",
    ),
    409: errorResponse(
      "An environment variable locks the setting (code SETTING_LOCKED_BY_ENV)",
    ),
  },
});

const brandLogoVariantParam = z.object({
  variant: z.enum(["light", "dark"]).openapi({
    description: "light for the light theme, dark for the dark theme.",
  }),
});

const uploadLogoRoute = createRoute({
  method: "put",
  operationId: "setInstanceLogo",
  path: "/logo/{variant}",
  tags: ["Admin"],
  summary: "Set a company logo",
  description:
    "Replace the logo shown above the workspace for the light or dark theme. PNG, JPEG, or WebP, up to 512 KB after the client prepares it. Requires the `instance:settings` instance permission; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("instance:settings"),
  ] as const,
  request: {
    params: brandLogoVariantParam,
    body: {
      required: true,
      content: { "application/json": { schema: uploadAvatarBody } },
    },
  },
  responses: {
    200: jsonResponse("The saved settings", instanceSettingsSchema),
    400: errorResponse(
      "The image is empty, too large, or not a PNG, JPEG, or WebP",
    ),
    403: forbidden,
  },
});

const deleteLogoRoute = createRoute({
  method: "delete",
  operationId: "deleteInstanceLogo",
  path: "/logo/{variant}",
  tags: ["Admin"],
  summary: "Remove a company logo",
  description:
    "Remove the logo shown above the workspace for the light or dark theme. Requires the `instance:settings` instance permission; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("instance:settings"),
  ] as const,
  request: { params: brandLogoVariantParam },
  responses: {
    200: jsonResponse("The saved settings", instanceSettingsSchema),
    403: forbidden,
  },
});

const adminSettingsRoutes = apiRouter()
  .openapi(getSettingsRoute, async (c) => c.json(await getAdminSettings(), 200))
  .openapi(updateSettingsRoute, async (c) =>
    c.json(
      await updateAdminSettings(c.req.valid("json"), adminAuditRequest(c)),
      200,
    ),
  )
  .openapi(uploadLogoRoute, async (c) =>
    c.json(
      await setInstanceLogo(
        c.req.valid("param").variant,
        c.req.valid("json"),
        adminAuditRequest(c),
      ),
      200,
    ),
  )
  .openapi(deleteLogoRoute, async (c) =>
    c.json(
      await deleteInstanceLogo(
        c.req.valid("param").variant,
        adminAuditRequest(c),
      ),
      200,
    ),
  );

export default adminSettingsRoutes;
