import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

type BrandLogoVariant = "light" | "dark";

export async function setInstanceLogo(
  variant: BrandLogoVariant,
  json: { contentType: string; data: string },
) {
  const response = await client.admin.settings.logo[":variant"].$put({
    param: { variant },
    json,
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export async function deleteInstanceLogo(variant: BrandLogoVariant) {
  const response = await client.admin.settings.logo[":variant"].$delete({
    param: { variant },
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}
