import { NextResponse } from "next/server";

import { getSiteUrl } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";

const ALLOWED_INTENTS = new Set(["say-hi", "ask-a-question", "spill-the-tea"]);
const MAX_BODY_BYTES = 52 * 1024 * 1024;
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 320;
const MAX_MESSAGE_LENGTH = 5_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const MIN_FORM_FILL_TIME_MS = 1500;
const MAX_FORM_AGE_MS = 2 * 60 * 60 * 1000;
const CONTACT_ATTACHMENTS_BUCKET = "contact-attachments";
const MAX_ATTACHMENT_BYTES = 50 * 1024 * 1024;
const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.oasis.opendocument.text",
  "application/rtf",
]);
const IS_DEVELOPMENT = process.env.NODE_ENV !== "production";

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
let bucketInitialized = false;

function cleanupExpiredRateLimitEntries(now: number) {
  for (const [key, value] of rateLimitStore.entries()) {
    if (value.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
}

function getClientIp(req: Request) {
  const forwardedFor = req.headers.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() ?? "unknown";
}

function rateLimitKey(req: Request) {
  const userAgent = req.headers.get("user-agent") ?? "unknown";
  return `${getClientIp(req)}:${userAgent}`;
}

function isRateLimited(req: Request) {
  const now = Date.now();
  cleanupExpiredRateLimitEntries(now);

  const key = rateLimitKey(req);
  const existing = rateLimitStore.get(key);

  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return false;
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  existing.count += 1;
  rateLimitStore.set(key, existing);
  return false;
}

function isSameOriginUrl(value: string | null, siteUrl: string) {
  if (!value) {
    return false;
  }

  try {
    return new URL(value).origin === siteUrl;
  } catch {
    return false;
  }
}

function getSourceValidation(req: Request) {
  const siteUrl = getSiteUrl();
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");

  return {
    siteUrl,
    origin,
    referer,
    originAllowed: isSameOriginUrl(origin, siteUrl),
    refererAllowed: isSameOriginUrl(referer, siteUrl),
  };
}

function hasValidSubmissionTiming(startedAt: number) {
  const now = Date.now();

  if (!Number.isFinite(startedAt)) {
    return false;
  }

  if (startedAt > now) {
    return false;
  }

  const elapsed = now - startedAt;
  return elapsed >= MIN_FORM_FILL_TIME_MS && elapsed <= MAX_FORM_AGE_MS;
}

function jsonResponse(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function internalErrorResponse(message: string, error: unknown, status = 500) {
  if (!IS_DEVELOPMENT) {
    return jsonResponse({ error: message }, status);
  }

  const detail = error instanceof Error ? error.message : String(error);
  return jsonResponse({ error: message, detail }, status);
}

function cleanFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

function isUploadedFile(value: FormDataEntryValue | null): value is File {
  if (!value || typeof value === "string") {
    return false;
  }

  return (
    typeof value === "object" &&
    "size" in value &&
    typeof value.size === "number" &&
    "name" in value &&
    typeof value.name === "string"
  );
}

function isAllowedAttachmentType(type: string) {
  if (!type) {
    return false;
  }

  return (
    type.startsWith("image/") ||
    type.startsWith("audio/") ||
    type.startsWith("video/") ||
    ALLOWED_DOCUMENT_MIME_TYPES.has(type)
  );
}

async function ensureAttachmentsBucket(
  supabase: ReturnType<typeof createAdminClient>,
) {
  if (bucketInitialized) {
    return;
  }

  const { data: buckets, error: listError } = await supabase.storage.listBuckets();

  if (listError) {
    throw listError;
  }

  const exists = buckets.some((bucket) => bucket.name === CONTACT_ATTACHMENTS_BUCKET);

  if (!exists) {
    const { error: createError } = await supabase.storage.createBucket(
      CONTACT_ATTACHMENTS_BUCKET,
      {
        public: false,
        fileSizeLimit: MAX_ATTACHMENT_BYTES,
      },
    );

    if (createError) {
      throw createError;
    }
  }

  bucketInitialized = true;
}

export async function POST(req: Request) {
  try {
    if (req.headers.get("content-type")?.startsWith("multipart/form-data") !== true) {
      return jsonResponse(
        { error: "Content-Type must be multipart/form-data." },
        415
      );
    }

    const sourceValidation = getSourceValidation(req);

    if (!sourceValidation.originAllowed && !sourceValidation.refererAllowed) {
      return jsonResponse(
        IS_DEVELOPMENT
          ? {
              error: "Invalid request source.",
              siteUrl: sourceValidation.siteUrl,
              origin: sourceValidation.origin,
              referer: sourceValidation.referer,
            }
          : { error: "Invalid request source." },
        403
      );
    }

    if (isRateLimited(req)) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Retry-After": String(Math.ceil(RATE_LIMIT_WINDOW_MS / 1000)),
          },
        }
      );
    }

    const contentLength = Number(req.headers.get("content-length") ?? 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return jsonResponse(
        { error: "Request body is too large." },
        413
      );
    }

    const formData = await req.formData();

    const intent = String(formData.get("intent") ?? "say-hi").trim();
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const message = String(formData.get("message") ?? "").trim();
    const website = String(formData.get("website") ?? "").trim();
    const startedAt = Number(formData.get("startedAt"));
    const attachmentField = formData.get("attachment");
    const attachment = isUploadedFile(attachmentField) && attachmentField.size > 0
      ? attachmentField
      : null;

    if (website.length > 0) {
      return jsonResponse(
        { error: "Invalid request." },
        400
      );
    }

    if (!hasValidSubmissionTiming(startedAt)) {
      return jsonResponse(
        { error: "Please complete the form and try again." },
        400
      );
    }

    if (!ALLOWED_INTENTS.has(intent)) {
      return jsonResponse(
        { error: "Invalid intent." },
        400
      );
    }

    if (!name || !email || !message) {
      return jsonResponse(
        { error: "Name, email, and message are required." },
        400
      );
    }

    if (name.length > MAX_NAME_LENGTH) {
      return jsonResponse(
        { error: "Name is too long." },
        400
      );
    }

    if (email.length > MAX_EMAIL_LENGTH) {
      return jsonResponse(
        { error: "Email is too long." },
        400
      );
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      return jsonResponse(
        { error: "Message is too long." },
        400
      );
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      return jsonResponse(
        { error: "Please provide a valid email address." },
        400
      );
    }

    const supabase = createAdminClient();
    const userAgent = req.headers.get("user-agent");
    const ipAddress = getClientIp(req);
    let attachmentBucket: string | null = null;
    let attachmentStoragePath: string | null = null;
    let attachmentName: string | null = null;
    let attachmentMime: string | null = null;
    let attachmentSizeBytes: number | null = null;

    if (attachment) {
      if (attachment.size > MAX_ATTACHMENT_BYTES) {
        return jsonResponse(
          { error: "Attachment is too large. Maximum size is 50MB." },
          400
        );
      }

      if (!isAllowedAttachmentType(attachment.type)) {
        return jsonResponse(
          { error: "Unsupported attachment type. Allowed: images, music/audio, video, documents." },
          400
        );
      }

      await ensureAttachmentsBucket(supabase);

      const safeName = cleanFileName(attachment.name || "attachment");
      const datePrefix = new Date().toISOString().slice(0, 10);
      const uploadedAttachmentPath = `${datePrefix}/${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from(CONTACT_ATTACHMENTS_BUCKET)
        .upload(uploadedAttachmentPath, attachment, {
          contentType: attachment.type,
          upsert: false,
        });

      if (uploadError) {
        console.error("Failed to upload contact attachment", uploadError);
        return internalErrorResponse("Unable to upload attachment right now.", uploadError);
      }

      attachmentBucket = CONTACT_ATTACHMENTS_BUCKET;
      attachmentStoragePath = uploadedAttachmentPath;
      attachmentName = safeName;
      attachmentMime = attachment.type;
      attachmentSizeBytes = attachment.size;
    }

    const { error } = await supabase.from("contact_submissions").insert({
      intent,
      name,
      email,
      message,
      ip_address: ipAddress,
      user_agent: userAgent,
      attachment_bucket: attachmentBucket,
      attachment_path: attachmentStoragePath,
      attachment_name: attachmentName,
      attachment_mime: attachmentMime,
      attachment_size_bytes: attachmentSizeBytes,
    });

    if (error) {
      console.error("Failed to create contact submission", error);
      return internalErrorResponse("Unable to save your message right now.", error);
    }

    return jsonResponse({ ok: true }, 200);
  } catch (error) {
    console.error("Unexpected contact request failure", error);
    return internalErrorResponse("Unable to process your message right now.", error);
  }
}
