import { describe, expect, it } from "vitest";
import { parsePublicEnv, publicEnvSchema } from "./env";

describe("parsePublicEnv (Zod schema)", () => {
  it("accepts valid Supabase public env variables", () => {
    const parsed = parsePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-value",
    });
    expect(parsed.NEXT_PUBLIC_SUPABASE_URL).toBe("https://example.supabase.co");
    expect(parsed.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe("anon-key-value");
  });

  it("rejects invalid URL or empty anon key", () => {
    const invalid = publicEnvSchema.safeParse({
      NEXT_PUBLIC_SUPABASE_URL: "not-a-url",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
    });
    expect(invalid.success).toBe(false);
  });
});
