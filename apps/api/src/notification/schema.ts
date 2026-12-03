import { z } from "../openapi";

export const notificationWorkspaceQuery = z.object({
  workspaceId: z.string().min(1).optional().openapi({
    description:
      "Limit notifications to resources currently in this workspace, plus user-wide notifications with no resource. Omit to include all workspaces.",
  }),
});

export const notificationParam = z.object({ id: z.string() });

export const browserPushConfigSchema = z
  .object({
    publicKey: z.string().nullable().openapi({
      description:
        "VAPID public key for this browser, or null when the operator has not turned browser alerts on.",
    }),
  })
  .openapi("BrowserPushConfig");

export const browserPushSubscriptionBody = z.object({
  endpoint: z.string().min(1),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export const browserPushEndpointBody = z.object({
  endpoint: z.string().min(1),
});

export const createNotificationBody = z.object({
  title: z.string().nullable().optional(),
  message: z.string().nullable().optional().openapi({
    description: "Stored as the notification's content.",
  }),
  type: z.string(),
  eventData: z.record(z.string(), z.unknown()).nullable().optional(),
  relatedEntityId: z.string().optional().openapi({
    description:
      "Stored as resourceId: the task or workspace being pointed at.",
  }),
  relatedEntityType: z.string().optional().openapi({
    description: "Stored as resourceType: `task` or `workspace`.",
  }),
});
