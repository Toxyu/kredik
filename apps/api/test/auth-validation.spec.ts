import { normalizeKenyanPhone } from "../src/modules/auth/auth.dto";

describe("Kenyan phone normalization", () => {
  it.each([
    ["0712345678", "+254712345678"],
    ["0112345678", "+254112345678"],
    ["254712345678", "+254712345678"],
    ["+254712345678", "+254712345678"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeKenyanPhone(input)).toBe(expected);
  });

  it("rejects unsupported formats", () => {
    expect(normalizeKenyanPhone("12345")).toBe("12345");
  });
});
