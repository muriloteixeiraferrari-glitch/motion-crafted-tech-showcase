import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

describe("Public sitemap", () => {
  it("includes public routes and never lets a descendant override a private subtree", () => {
    const root = createRootRoute({ staticData: { sitemap: false } });
    const home = createRoute({ getParentRoute: () => root, path: "/", staticData: { sitemap: true } });
    const catalog = createRoute({ getParentRoute: () => root, path: "produtos", staticData: { sitemap: true } });
    const privateLayout = createRoute({ getParentRoute: () => root, id: "_private", staticData: { sitemap: "exclude-subtree" } });
    const account = createRoute({ getParentRoute: () => privateLayout, path: "conta", staticData: { sitemap: true } });
    const reset = createRoute({ getParentRoute: () => root, path: "redefinir-senha", staticData: { sitemap: false } });
    const router = createRouter({ routeTree: root.addChildren([home, catalog, privateLayout.addChildren([account]), reset]) });
    expect(sitemapStaticPaths(router)).toEqual(["/", "/produtos"]);
  });

  it("uses the public origin and omits fabricated modification dates", () => {
    const xml = sitemapXML("https://unnixa.com.br", [{ path: "/" }, { path: "/produtos/cabo-4-em-1" }, { path: "/" }]);
    expect(xml).toContain("<loc>https://unnixa.com.br/produtos/cabo-4-em-1</loc>");
    expect(xml).not.toContain("lastmod");
    expect(xml.match(/<url>/g)).toHaveLength(2);
    expect(() => sitemapXML("https://unnixa.com.br", [{ path: "//external.example" }])).toThrow("Invalid sitemap path");
  });
});