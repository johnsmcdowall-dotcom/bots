import { describe, expect, it } from "vitest";
import { toE164UK } from "./sms";

describe("toE164UK", () => {
  it("converts a UK local number (leading 0) to E.164", () => {
    expect(toE164UK("07123 456789")).toBe("+447123456789");
  });

  it("passes through a number already in E.164", () => {
    expect(toE164UK("+447123456789")).toBe("+447123456789");
  });

  it("adds the missing + to a bare 44-prefixed number", () => {
    expect(toE164UK("447123456789")).toBe("+447123456789");
  });

  it("strips spaces, dashes and parentheses before normalising", () => {
    expect(toE164UK("(07123) 456-789")).toBe("+447123456789");
  });

  it("throws for a number it can't confidently normalise", () => {
    expect(() => toE164UK("123")).toThrow();
  });
});
