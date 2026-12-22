import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

describe("locale proxy boundaries", () => {
  it("keeps localized editorial workspace paths intact", () => {
    const response = proxy(new NextRequest("https://techiadigital.com/en/admin/blog/categories"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("keeps localized writer paths intact", () => {
    const response = proxy(new NextRequest("https://techiadigital.com/fr/writer/posts"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("still canonicalizes ordinary localized public pages", () => {
    const response = proxy(new NextRequest("https://techiadigital.com/en/services"));
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe("https://techiadigital.com/services");
  });

  it("keeps localized public blog pages crawlable", () => {
    const response = proxy(new NextRequest("https://techiadigital.com/en/blog/example"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("keeps localized public team pages crawlable", () => {
    for (const path of ["/en/team", "/fr/team", "/en/team/jane-doe", "/fr/team/jane-doe"]) {
      const response = proxy(new NextRequest(`https://techiadigital.com${path}`));
      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();
    }
  });

  it("redirects neutral team paths to the preferred locale and remembers it", () => {
    const response = proxy(
      new NextRequest("https://techiadigital.com/team", {
        headers: { "accept-language": "fr-FR,fr;q=0.9,en;q=0.8" },
      }),
    );
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe("https://techiadigital.com/fr/team");
    expect(response.cookies.get("techia-locale")?.value).toBe("fr");
  });

  it("uses the saved locale cookie for neutral team profile paths", () => {
    const response = proxy(
      new NextRequest("https://techiadigital.com/team/jane-doe", {
        headers: { cookie: "techia-locale=en", "accept-language": "fr-FR" },
      }),
    );
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe("https://techiadigital.com/en/team/jane-doe");
  });

  it("does not confuse the team path with a legacy route", () => {
    const response = proxy(new NextRequest("https://techiadigital.com/fr/team/"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });
});
