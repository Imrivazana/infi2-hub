import { describe, expect, it } from "vitest";
import { connectionFromUrl } from "@/db/url";

describe("connectionFromUrl", () => {
  it("drops Supabase's extra query parameters and keeps TLS on", () => {
    const c = connectionFromUrl("postgres://u:p@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?sslmode=require&supa=base-pooler.x");
    expect(c.url).toBe("postgres://u:p@aws-0-eu-central-1.pooler.supabase.com:6543/postgres");
    expect(c.ssl).toBe("require");
  });
  it("uses plain connections for localhost", () => {
    expect(connectionFromUrl("postgres://postgres@localhost:5432/infi2").ssl).toBe(false);
  });
});
