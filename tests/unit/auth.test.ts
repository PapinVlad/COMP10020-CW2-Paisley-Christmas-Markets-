// @vitest-environment node
import { describe, expect, it } from "vitest";
import demoAccounts from "@/lib/auth/demo-accounts.json";
import { isDemoAccount } from "@/lib/auth/demo";
import { authErrorMessage } from "@/lib/auth/errors";
import { applyTarget, homeForRole, loginPath, safeNextPath } from "@/lib/auth/redirect";
import { fieldErrorsOf, newPasswordSchema, resetRequestSchema, signInSchema, signUpSchema } from "@/lib/auth/schemas";

describe("signInSchema", () => {
  it("accepts an email and a password, trimming and lower-casing the email", () => {
    expect(signInSchema.parse({ email: "  Trader@Example.COM ", password: "x" })).toEqual({
      email: "trader@example.com",
      password: "x",
    });
  });

  it.each([
    [{ email: "", password: "x" }, "email", "Enter your email address"],
    [{ email: "not-an-email", password: "x" }, "email", "Enter an email address like name@example.com"],
    [{ email: "a@b.co", password: "" }, "password", "Enter your password"],
    [{}, "email", "Enter your email address"],
  ])("%j → %s: %s", (input, field, message) => {
    const result = signInSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(fieldErrorsOf(result.error!)[field]).toBe(message);
  });
});

describe("signUpSchema", () => {
  const valid = { email: "new@example.com", password: "12345678", privacy: "on" };

  it("accepts a ticked privacy box; marketing is optional and off unless ticked", () => {
    expect(signUpSchema.parse(valid)).toEqual({ email: "new@example.com", password: "12345678", privacy: true, marketing: false });
    expect(signUpSchema.parse({ ...valid, marketing: "on" }).marketing).toBe(true);
  });

  it("requires the privacy policy", () => {
    const result = signUpSchema.safeParse({ ...valid, privacy: undefined });
    expect(fieldErrorsOf(result.error!).privacy).toBe("Accept the privacy policy to create an account");
  });

  it("password length: 7 is too short, 8 and 72 bytes pass, 73 bytes fail", () => {
    expect(fieldErrorsOf(signUpSchema.safeParse({ ...valid, password: "1234567" }).error!).password).toBe(
      "Use at least 8 characters",
    );
    expect(signUpSchema.safeParse({ ...valid, password: "x".repeat(72) }).success).toBe(true);
    expect(signUpSchema.safeParse({ ...valid, password: "x".repeat(73) }).success).toBe(false);
    // 36 two-byte characters = 72 bytes; 37 = 74 bytes
    expect(signUpSchema.safeParse({ ...valid, password: "ü".repeat(36) }).success).toBe(true);
    expect(signUpSchema.safeParse({ ...valid, password: "ü".repeat(37) }).success).toBe(false);
  });

  it("keeps only the first error per field", () => {
    const errors = fieldErrorsOf(signUpSchema.safeParse({ email: "", password: "", privacy: undefined }).error!);
    expect(errors).toEqual({
      email: "Enter your email address",
      password: "Enter a password",
      privacy: "Accept the privacy policy to create an account",
    });
  });
});

describe("resetRequestSchema and newPasswordSchema", () => {
  it("reset needs a valid email", () => {
    expect(resetRequestSchema.safeParse({ email: "x" }).success).toBe(false);
    expect(resetRequestSchema.parse({ email: "A@B.co" })).toEqual({ email: "a@b.co" });
  });

  it("the two new passwords must match", () => {
    const result = newPasswordSchema.safeParse({ password: "long-enough", confirm: "long-enougH" });
    expect(fieldErrorsOf(result.error!)).toEqual({ confirm: "The two passwords do not match" });
    expect(newPasswordSchema.safeParse({ password: "long-enough", confirm: "long-enough" }).success).toBe(true);
  });
});

describe("safeNextPath", () => {
  it.each(["/trader", "/paisley/apply/A3", "/admin/applications?status=pending#top"])("keeps the site path %s", (p) => {
    expect(safeNextPath(p)).toBe(p);
  });

  it.each([
    null,
    "",
    "trader",
    "https://evil.example/",
    "//evil.example/path",
    "/\\evil.example",
    "/ok\nevil",
    "javascript:alert(1)",
    "/login",
    "/login?next=/admin",
    "/auth/callback?code=x",
    `/${"a".repeat(600)}`,
  ])("rejects %j", (p) => {
    expect(safeNextPath(p)).toBeNull();
  });

  it("keeps percent-encoded line breaks encoded, so they cannot split a header", () => {
    expect(safeNextPath("/%0d%0aSet-Cookie:x")).toBe("/%0d%0aSet-Cookie:x");
    expect(safeNextPath("/%0d%0aSet-Cookie:x")).not.toMatch(/[\r\n]/);
  });

  it("normalises dot segments so they cannot climb out", () => {
    expect(safeNextPath("/paisley/../trader")).toBe("/trader");
  });
});

describe("applyTarget", () => {
  it("reads market and plot from an application path", () => {
    expect(applyTarget("/paisley/apply/A3")).toEqual({ marketSlug: "paisley", plotCode: "A3" });
    expect(applyTarget("/winter-lights/apply/B12?x=1")).toEqual({ marketSlug: "winter-lights", plotCode: "B12" });
  });

  it.each([null, "/paisley", "/paisley/apply/", "/paisley/apply/a3", "/admin/apply/A3", "/paisley/apply/A3/extra"])(
    "ignores %j",
    (p) => {
      expect(applyTarget(p)).toBeNull();
    },
  );
});

describe("homeForRole and loginPath", () => {
  it("sends organisers to admin and traders to their applications", () => {
    expect(homeForRole("admin")).toBe("/admin");
    expect(homeForRole("trader")).toBe("/trader");
  });

  it("builds sign-in links that keep a safe next and drop an unsafe one", () => {
    expect(loginPath()).toBe("/login");
    expect(loginPath("/paisley/apply/A3", "signup")).toBe("/login?mode=signup&next=%2Fpaisley%2Fapply%2FA3");
    expect(loginPath("https://evil.example")).toBe("/login");
  });
});

describe("authErrorMessage", () => {
  it.each([
    [{ code: "invalid_credentials" }, /email or password is incorrect/],
    [{ code: "email_exists" }, /already an account/],
    [{ code: "over_email_send_rate_limit" }, /Too many attempts/],
    [{ status: 429 }, /Too many attempts/],
    [{ code: "something_new", message: "internal detail" }, /Something went wrong/],
    [null, /Something went wrong/],
  ])("%j", (error, message) => {
    expect(authErrorMessage(error)).toMatch(message);
  });

  it("never shows the raw server message", () => {
    expect(authErrorMessage({ code: "x", message: "duplicate key value violates" })).not.toContain("duplicate");
  });
});

describe("demo accounts", () => {
  it("has one organiser and one trader on the reserved example.com domain", () => {
    expect(demoAccounts.map((a) => a.role).sort()).toEqual(["admin", "trader"]);
    for (const a of demoAccounts) {
      expect(a.email).toMatch(/@example\.com$/);
      expect(signUpSchema.safeParse({ email: a.email, password: a.password, privacy: "on" }).success).toBe(true);
    }
  });

  it("recognises the demo e-mails, whatever the case or spaces, and nothing else", () => {
    for (const a of demoAccounts) {
      expect(isDemoAccount(a.email)).toBe(true);
      expect(isDemoAccount(` ${a.email.toUpperCase()} `)).toBe(true);
    }
    expect(isDemoAccount("someone@example.com")).toBe(false);
    expect(isDemoAccount("")).toBe(false);
    expect(isDemoAccount(null)).toBe(false);
    expect(isDemoAccount(undefined)).toBe(false);
  });
});
