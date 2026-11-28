// @vitest-environment node
import { describe, expect, it } from "vitest";
import { APPLICATION_LIMITS, applicationSchema, splitProducts } from "@/lib/applications/schema";
import { fieldErrorsOf } from "@/lib/auth/schemas";

const valid = {
  business_name: "Morag's Tablet Tin",
  category: "food",
  products: "Tablet\nTablet with whisky\n\n  Macaroon bars  ",
  description: "Scottish tablet made in Paisley.",
  contact_name: "Morag Fraser",
  email: "Morag@Example.com ",
  phone: "+44 141 496 0000",
  privacy: "on",
};

const errorFor = (overrides: Record<string, unknown>, field: string) => {
  const result = applicationSchema.safeParse({ ...valid, ...overrides });
  expect(result.success, JSON.stringify(overrides)).toBe(false);
  return fieldErrorsOf(result.error!)[field];
};

describe("applicationSchema: valid input", () => {
  it("cleans the input into what the database stores", () => {
    expect(applicationSchema.parse(valid)).toEqual({
      business_name: "Morag's Tablet Tin",
      category: "food",
      products: ["Tablet", "Tablet with whisky", "Macaroon bars"],
      description: "Scottish tablet made in Paisley.",
      contact_name: "Morag Fraser",
      email: "morag@example.com",
      phone: "+44 141 496 0000",
      privacy: true,
      marketing: false,
    });
  });

  it("description is optional; marketing only when ticked", () => {
    const parsed = applicationSchema.parse({ ...valid, description: undefined, marketing: "on" });
    expect(parsed.description).toBe("");
    expect(parsed.marketing).toBe(true);
  });

  it.each(["0141 496 0000", "(0141) 496 0000", "+44 7700 900123", "07700-900123", "0141496"])("accepts the phone number %s", (phone) => {
    expect(applicationSchema.safeParse({ ...valid, phone }).success).toBe(true);
  });
});

describe("applicationSchema: each invalid field", () => {
  it.each([
    [{ business_name: "   " }, "business_name", "Enter the name of your business"],
    [{ category: "weapons" }, "category", "Choose what you will sell"],
    [{ category: undefined }, "category", "Choose what you will sell"],
    [{ products: "\n \n" }, "products", "List at least one product"],
    [{ contact_name: "" }, "contact_name", "Enter your name"],
    [{ email: "morag@" }, "email", "Enter an email address like name@example.com"],
    [{ phone: "" }, "phone", "Enter a phone number"],
    [{ phone: "call me" }, "phone", "Enter a phone number like 0141 496 0000 or +44 141 496 0000"],
    [{ phone: "12345" }, "phone", "Enter a phone number like 0141 496 0000 or +44 141 496 0000"],
    [{ privacy: undefined }, "privacy", "Agree to this to send your application"],
  ])("%j → %s", (overrides, field, message) => {
    expect(errorFor(overrides, field)).toBe(message);
  });
});

describe("applicationSchema: boundary lengths", () => {
  it.each(["business_name", "contact_name"])("%s: 80 characters pass, 81 fail", (field) => {
    expect(applicationSchema.safeParse({ ...valid, [field]: "x".repeat(APPLICATION_LIMITS.name) }).success).toBe(true);
    expect(errorFor({ [field]: "x".repeat(APPLICATION_LIMITS.name + 1) }, field)).toBe("Use at most 80 characters");
  });

  it("products: 12 pass, 13 fail; 60 characters each pass, 61 fail", () => {
    const lines = (n: number) => Array.from({ length: n }, (_, i) => `Product ${i + 1}`).join("\n");
    expect(applicationSchema.safeParse({ ...valid, products: lines(12) }).success).toBe(true);
    expect(errorFor({ products: lines(13) }, "products")).toBe("List at most 12 products, one per line");
    expect(applicationSchema.safeParse({ ...valid, products: "x".repeat(60) }).success).toBe(true);
    expect(errorFor({ products: `ok\n${"x".repeat(61)}` }, "products")).toBe("Keep each product to 60 characters");
  });

  it("description: 1000 characters pass, 1001 fail", () => {
    expect(applicationSchema.safeParse({ ...valid, description: "x".repeat(1000) }).success).toBe(true);
    expect(errorFor({ description: "x".repeat(1001) }, "description")).toBe("Use at most 1000 characters");
  });

  it("names are trimmed before counting", () => {
    expect(applicationSchema.parse({ ...valid, business_name: `  ${"x".repeat(80)}  ` }).business_name).toHaveLength(80);
  });
});

describe("splitProducts", () => {
  it("one product per line, Windows or Unix line ends, blanks dropped", () => {
    expect(splitProducts("Stollen\r\n\r\n Lebkuchen \nGlühwein")).toEqual(["Stollen", "Lebkuchen", "Glühwein"]);
  });
});

describe("stallEditSchema (My stall)", () => {
  it("keeps the stall's own limits: 400 characters of description, the products rule of the application", async () => {
    const { stallEditSchema } = await import("@/lib/applications/schema");
    expect(stallEditSchema.parse({ description: "  Hot chestnuts.  ", products: "Chestnuts\n\nCocoa" })).toEqual({
      description: "Hot chestnuts.",
      products: ["Chestnuts", "Cocoa"],
    });
    expect(stallEditSchema.safeParse({ description: "x".repeat(400), products: "a" }).success).toBe(true);
    expect(fieldErrorsOf(stallEditSchema.safeParse({ description: "x".repeat(401), products: "a" }).error!).description).toBe(
      "Use at most 400 characters",
    );
    expect(fieldErrorsOf(stallEditSchema.safeParse({ description: "", products: " \n " }).error!).products).toBe("List at least one product");
  });
});
