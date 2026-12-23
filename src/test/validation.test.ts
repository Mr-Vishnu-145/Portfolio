import { describe, it, expect } from "vitest";
import {
  contactFormSchema,
  isSafeHttpOrRelativeUrl,
  isSafeMediaUrl,
  sanitizeHref,
} from "@/lib/validation";

describe("Frontend validation and URL sanitization", () => {
  it("allows safe http/https/relative URLs and blocks dangerous schemes", () => {
    expect(isSafeHttpOrRelativeUrl("https://github.com/Mr-Vishnu-145/Portfolio")).toBe(true);
    expect(isSafeHttpOrRelativeUrl("http://localhost:8080")).toBe(true);
    expect(isSafeHttpOrRelativeUrl("/Portfolio/resume.pdf")).toBe(true);
    expect(isSafeHttpOrRelativeUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpOrRelativeUrl("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeHttpOrRelativeUrl("//evil.example/script.js")).toBe(false);
    expect(sanitizeHref("javascript:alert(1)")).toBeUndefined();
  });

  it("allows image/PDF data URIs safely and rejects HTML/SVG data URIs", () => {
    expect(isSafeMediaUrl("data:image/jpeg;base64,AAAA", false)).toBe(true);
    expect(isSafeMediaUrl("data:application/pdf;base64,AAAA", true)).toBe(true);
    expect(isSafeMediaUrl("data:application/pdf;base64,AAAA", false)).toBe(false);
    expect(isSafeMediaUrl("data:text/html;base64,PHNjcmlwdD4=", true)).toBe(false);
    expect(isSafeMediaUrl("data:image/svg+xml;base64,AAAA", true)).toBe(false);
  });

  it("validates contact form fields properly", () => {
    expect(
      contactFormSchema.safeParse({
        name: "Vishnu",
        email: "vishnu@example.com",
        subject: "Hi",
        message: "Hello, great portfolio!",
      }).success
    ).toBe(true);

    expect(
      contactFormSchema.safeParse({
        name: "",
        email: "bad",
        message: "hi",
      }).success
    ).toBe(false);
  });
});
