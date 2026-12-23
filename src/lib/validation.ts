import { z } from "zod";

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_DATA_PDF_RE = /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i;

/**
 * Validates that a URL uses an allowed scheme (http, https, or relative path).
 * Blocks javascript:, vbscript:, and HTML/SVG data URIs.
 */
export function isSafeHttpOrRelativeUrl(value: string, allowEmpty = true): boolean {
  const trimmed = value.trim();
  if (!trimmed) return allowEmpty;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(value: string, allowPdf = false): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) return true;
  if (allowPdf && SAFE_DATA_PDF_RE.test(trimmed)) return true;
  return isSafeHttpOrRelativeUrl(trimmed, true);
}

/**
 * Returns a safe href or undefined if the URL fails protocol validation.
 */
export function sanitizeHref(url?: string | null): string | undefined {
  if (!url) return undefined;
  return isSafeHttpOrRelativeUrl(url, false) ? url.trim() : undefined;
}

export function sanitizeMediaUrl(url?: string | null, allowPdf = false): string | undefined {
  if (!url) return undefined;
  return isSafeMediaUrl(url, allowPdf) ? url.trim() : undefined;
}

export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please enter your name.")
    .max(120, "Name must be 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254, "Email must be 254 characters or fewer."),
  subject: z
    .string()
    .trim()
    .max(180, "Subject must be 180 characters or fewer.")
    .optional()
    .default(""),
  message: z
    .string()
    .trim()
    .min(5, "Message must be at least 5 characters.")
    .max(4000, "Message must be 4000 characters or fewer."),
  website: z.string().max(200).optional().default(""),
});

export const adminLoginSchema = z.object({
  password: z.string().min(1, "Please enter the admin password.").max(256),
});

export const adminPasswordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required.").max(256),
    newPassword: z
      .string()
      .min(10, "New password must be at least 10 characters long.")
      .max(256),
    confirmPassword: z.string().min(1, "Please confirm the new password.").max(256),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "New passwords do not match.",
    path: ["confirmPassword"],
  });

export type ContactFormInput = z.infer<typeof contactFormSchema>;
