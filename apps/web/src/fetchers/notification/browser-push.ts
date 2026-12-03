import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

export async function getBrowserPushConfig() {
  const response = await client.notification.push.$get();
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export async function saveBrowserPushSubscription(json: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}) {
  const response = await client.notification.push.$put({ json });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export async function deleteBrowserPushSubscription(json: {
  endpoint: string;
}) {
  const response = await client.notification.push.$delete({ json });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}
