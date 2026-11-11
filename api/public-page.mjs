import { readFileSync } from "node:fs";
import { readMarketingRelease } from "../server/marketing-release.mjs";
import {
  renderMarketing,
  publicPath,
  matches,
} from "../server/marketing-snippets.mjs";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
  if (!["GET", "HEAD"].includes(req.method)) {
    res.statusCode = 405;
    return res.end();
  }
  const url = new URL(req.url, "https://vimbre.com"),
    path = url.searchParams.get("__public_path") || url.pathname;
  if (!publicPath(path)) {
    res.statusCode = 404;
    return res.end("Not found");
  }
  try {
    const c = await readMarketingRelease(),
      pages = JSON.parse(
        readFileSync(
          new URL("./generated/public-pages.json", import.meta.url),
          "utf8",
        ),
      );
    const redirect = c?.redirects?.find((r) => r.from === path);
    if (redirect) {
      res.statusCode = redirect.status;
      url.searchParams.delete("__public_path");
      res.setHeader("Location", redirect.to + (url.search || ""));
      return res.end();
    }
    if (path === "/robots.txt") {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.end(
        c?.robots ||
          readFileSync(
            new URL("./generated/robots-base.txt", import.meta.url),
            "utf8",
          ),
      );
    }
    if (path === "/sitemap.xml") {
      const { publishedPosts } = await import("../server/website-blog.mjs");
      let posts = [];
      try { posts = await publishedPosts(); } catch { /* Keep the static public sitemap available if blog storage is unavailable. */ }
      const paths = [
        ...Object.keys(pages),
        "/blog",
        ...posts.map((p) => "/blog/" + p.slug),
      ].filter(
        (p) =>
          !(c?.sitemapExcludes ?? []).some((x) => matches(p, x)) &&
          !c?.pages?.[p]?.robots?.startsWith("noindex"),
      );
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      return res.end(
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          paths
            .map((p) => "<url><loc>https://vimbre.com" + p + "</loc></url>")
            .join("") +
          "</urlset>",
      );
    }
    if (!Object.hasOwn(pages, path)) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end(req.method === "HEAD" ? "" : pages["/"]);
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.end(
      req.method === "HEAD" ? "" : renderMarketing(pages[path], path, c),
    );
  } catch {
    res.statusCode = 503;
    return res.end("This page is temporarily unavailable. Please try again.");
  }
}
