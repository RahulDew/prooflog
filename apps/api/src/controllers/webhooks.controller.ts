import { logEvent } from "../log-event";
import type { Context } from "hono";
import { Webhook } from "svix";
import { eq } from "drizzle-orm";
import { organisations, users } from "@prooflog/db";
import type { AppEnv } from "../config/env";
import { getDb } from "../connections/db";
import { HttpStatus } from "../config/http-status";

const sessionMessages = new Map([
  ["session.created", "Clerk created a session."],
  ["session.ended", "Clerk ended a session."],
  ["session.revoked", "Clerk revoked a session."],
  ["session.removed", "Clerk removed a session."],
]);

interface ClerkEmailAddress {
  id: string;
  email_address: string;
}

interface ClerkUserPayload {
  id: string;
  email_addresses?: ClerkEmailAddress[];
  primary_email_address_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  image_url?: string | null;
}

interface ClerkOrgPayload {
  id: string;
  name?: string | null;
  slug?: string | null;
}

interface ClerkWebhookEvent {
  type: string;
  data: Record<string, unknown>;
}

function getPrimaryEmail(user: ClerkUserPayload): string | null {
  const list = user.email_addresses ?? [];
  if (list.length === 0) {
    return null;
  }

  if (user.primary_email_address_id) {
    const primary = list.find((e) => e.id === user.primary_email_address_id);
    if (primary) {
      return primary.email_address;
    }
  }

  return list[0].email_address ?? null;
}

/**
 * Handles Svix-signed Clerk webhooks to sync users and organisations into Postgres.
 *
 * Immutable `audit_logs` are never cascade-deleted on `organization.deleted`.
 */
export async function clerkWebhookHandler(context: Context<AppEnv>) {
  const webhookSecret = context.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return context.json(
      { success: false, error: "CLERK_WEBHOOK_SECRET is not configured" },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }

  const svixId = context.req.header("svix-id");
  const svixTimestamp = context.req.header("svix-timestamp");
  const svixSignature = context.req.header("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return context.json(
      { success: false, error: "Missing Svix webhook signature headers" },
      HttpStatus.BAD_REQUEST,
    );
  }

  const rawBody = await context.req.text();

  try {
    const wh = new Webhook(webhookSecret);
    wh.verify(rawBody, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
  } catch {
    return context.json(
      { success: false, error: "Invalid webhook signature" },
      HttpStatus.BAD_REQUEST,
    );
  }

  let event: ClerkWebhookEvent;
  try {
    event = JSON.parse(rawBody) as ClerkWebhookEvent;
  } catch {
    return context.json(
      { success: false, error: "Invalid webhook JSON payload" },
      HttpStatus.BAD_REQUEST,
    );
  }

  const message = sessionMessages.get(event.type);
  if (message) {
    const id = event.data.id;
    const details = {
      status: 200,
      userId:
        typeof event.data.user_id === "string" ? event.data.user_id : null,
      sessionId:
        typeof id === "string" && id.length > 6 ? "…" + id.slice(-4) : null,
    };
    logEvent(context, "AUTH", message, details);
    return context.json({
      success: true,
      data: { received: true, type: event.type },
    });
  }

  const db = getDb(context.env.DATABASE_URL);
  const now = new Date();

  switch (event.type) {
    case "user.created":
    case "user.updated": {
      const data = event.data as unknown as ClerkUserPayload;
      if (!data.id) {
        break;
      }

      const email = getPrimaryEmail(data);
      const values = {
        clerkUserId: data.id,
        email,
        firstName: data.first_name ?? null,
        lastName: data.last_name ?? null,
        avatarUrl: data.image_url ?? null,
        updatedAt: now,
      };

      await db
        .insert(users)
        .values(values)
        .onConflictDoUpdate({
          target: users.clerkUserId,
          set: {
            email: values.email,
            firstName: values.firstName,
            lastName: values.lastName,
            avatarUrl: values.avatarUrl,
            updatedAt: now,
          },
        });
      if (event.type === "user.created") {
        const details = { status: 200, userId: data.id };
        logEvent(
          context,
          "AUTH",
          "The API synced a new Clerk account.",
          details,
        );
      }
      break;
    }

    case "user.deleted": {
      const id = typeof event.data.id === "string" ? event.data.id : undefined;
      if (id) {
        await db.delete(users).where(eq(users.clerkUserId, id));
      }

      break;
    }

    case "organization.created":
    case "organization.updated": {
      const data = event.data as unknown as ClerkOrgPayload;
      if (!data.id) {
        break;
      }

      const name = data.name?.trim() || data.slug?.trim() || data.id;
      const slug = data.slug ?? null;

      await db
        .insert(organisations)
        .values({
          clerkOrgId: data.id,
          name,
          slug,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: organisations.clerkOrgId,
          set: {
            name,
            slug,
            updatedAt: now,
          },
        });
      break;
    }

    case "organization.deleted": {
      // Preserve immutable audit trail; log event without deleting historical records
      console.info(
        JSON.stringify({
          level: "info",
          event: "clerk_organization_deleted",
          clerkOrgId: typeof event.data.id === "string" ? event.data.id : null,
          timestamp: now.toISOString(),
        }),
      );
      break;
    }

    default:
      break;
  }

  return context.json({
    success: true,
    data: {
      received: true,
      type: event.type,
    },
  });
}
