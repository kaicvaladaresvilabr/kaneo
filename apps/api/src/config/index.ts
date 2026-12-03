import { HTTPException } from "hono/http-exception";
import {
  isBrandLogoVariant,
  readBrandLogo,
  readBrandLogoUrls,
} from "../instance-settings/brand-logo";
import { getInstanceSettings } from "../instance-settings/get-instance-settings";
import {
  apiRouter,
  createRoute,
  errorResponse,
  jsonResponse,
  z,
} from "../openapi";
import getSettings from "../utils/get-settings";
import { configSchema } from "./response";

// Mounted before the app-wide authenticateApiRequest middleware: the login
// screen reads it to decide which sign-in methods to render.
const getConfigRoute = createRoute({
  method: "get",
  operationId: "getConfig",
  path: "/",
  tags: ["Config"],
  summary: "Get config",
  description:
    "Public instance settings: the instance name, which sign-in methods, registration paths, integrations, and features are enabled.",
  security: [],
  responses: {
    200: jsonResponse("Application settings", configSchema),
  },
});

const brandLogoVariantParam = z.object({
  variant: z.enum(["light", "dark"]).openapi({
    description: "light for the light theme, dark for the dark theme.",
  }),
});

const getBrandLogoRoute = createRoute({
  method: "get",
  operationId: "getBrandLogo",
  path: "/logo/{variant}",
  tags: ["Config"],
  summary: "Get a company logo",
  description:
    "Download the company logo for the light or dark theme. Public, because it is shown above the workspace to everyone who opens the app.",
  security: [],
  request: { params: brandLogoVariantParam },
  responses: {
    200: {
      description: "The company logo",
      content: { "image/*": { schema: { type: "string", format: "binary" } } },
    },
    304: { description: "Not modified" },
    400: errorResponse("The theme must be light or dark"),
    404: errorResponse("No company logo is set for that theme"),
  },
});

const config = apiRouter()
  .openapi(getConfigRoute, async (c) =>
    c.json(
      getSettings(await getInstanceSettings(), await readBrandLogoUrls()),
      200,
    ),
  )
  .openapi(getBrandLogoRoute, async (c) => {
    const { variant } = c.req.valid("param");
    if (!isBrandLogoVariant(variant)) {
      throw new HTTPException(400, {
        message: "The theme must be light or dark",
      });
    }
    const logo = await readBrandLogo(variant);
    if (!logo) {
      throw new HTTPException(404, {
        message: "No company logo is set for that theme",
      });
    }
    const etag = `"${logo.updatedAt.getTime()}"`;
    if (c.req.header("If-None-Match") === etag) {
      return new Response(null, { status: 304, headers: { ETag: etag } });
    }
    return new Response(new Uint8Array(logo.data) as BodyInit, {
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Length": logo.size.toString(),
        "Content-Type": logo.mimeType,
        "X-Content-Type-Options": "nosniff",
        ETag: etag,
        "Last-Modified": logo.updatedAt.toUTCString(),
      },
    });
  });

export default config;
