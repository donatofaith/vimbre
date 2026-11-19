import { readFileSync } from "node:fs";
import {
  validateConfiguration,
  renderMarketing,
  publicPath,
} from "../server/marketing-snippets.mjs";
import { validateMarketingRedirects } from "../server/marketing-redirects.mjs";
import { purgeCloudflarePages } from "../server/marketing-cloudflare.mjs";
import { publishedPosts } from "../server/website-blog.mjs";
import { verifyMarketingSection } from "../server/marketing-live-check.mjs";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  const origin = req.headers.origin;
  if (origin === "https://admin.vimbre.com") {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Authorization, Content-Type",
    );
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  if (req.method === "OPTIONS") {
    res.statusCode = origin === "https://admin.vimbre.com" ? 204 : 403;
    return res.end();
  }
  if (req.method !== "POST") {
    res.statusCode = 405;
    return res.end();
  }
  const token = req.headers.authorization;
  if (!/^Bearer [\w.-]+$/.test(token || "")) {
    res.statusCode = 401;
    return res.end(JSON.stringify({ ok: false, code: "sign_in" }));
  }
  const base = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    key =
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  async function rpc(name, body) {
    const r = await fetch(base + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok)
      throw Error(
        "Your request could not be completed. Sign in again or retry.",
      );
    return r.json();
  }
  const send = (x) => res.end(JSON.stringify(x));
  try {
    const guard = await rpc("console_marketing_draft", { p_action: "get" });
    if (!guard.ok) {
      res.statusCode = 403;
      return send(guard);
    }
    const b =
      typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    if (b.action === "get")
      return send({
        ok: true,
        data: guard.data,
        history: await rpc("console_marketing_release", {
          p_action: "history",
        }),
      });
    if (b.action === "verify_live") {
      const live = await rpc("website_marketing_release", {});
      const configuration = live && typeof live === "object" && !Array.isArray(live) ? live : {};
      const fallback = readFileSync(new URL("./generated/llms-base.txt", import.meta.url), "utf8");
      return send({ok:true,data:await verifyMarketingSection({section:b.section,path:b.path||"/",configuration,fallbackLlms:fallback})});
    }
    if (b.action === "save") {
      validateConfiguration(b.configuration);
      validateMarketingRedirects(b.configuration.redirects ?? []);
      return send(
        await rpc("console_marketing_draft", {
          p_action: "save",
          p_revision: b.revision,
          p_configuration: b.configuration,
        }),
      );
    }
    if (b.action === "preview") {
      const c = validateConfiguration(b.configuration);
      validateMarketingRedirects(c.redirects ?? []);
      const pages = JSON.parse(
        readFileSync(
          new URL("./generated/public-pages.json", import.meta.url),
          "utf8",
        ),
      );
      if (!Object.hasOwn(pages, b.path))
        throw Error("Choose a public page for preview.");
      return send({
        ok: true,
        html: renderMarketing(pages[b.path], b.path, c),
      });
    }
    if (b.action === "check") {
      if (
        typeof b.path !== "string" ||
        !/^\/[a-z0-9_/-]*$/i.test(b.path) ||
        !publicPath(b.path) ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(b.id)
      )
        throw Error("Enter a public page path.");
      const r = await fetch("https://vimbre.com" + b.path, {
        redirect: "manual",
        signal: AbortSignal.timeout(10000),
      });
      const html = await r.text();
      return send({
        ok: true,
        present: html.includes("<!--vimbre-snippet:" + b.id + "-->"),
        status: r.status,
      });
    }
    if (["publish", "publish_section", "rollback", "kill", "purge"].includes(b.action)) {
      if (b.action === "publish" || b.action === "publish_section") {
        validateConfiguration(guard.data.configuration);
        validateMarketingRedirects(guard.data.configuration.redirects ?? []);
      }
      if (b.action === "publish_section" && !["Tracking", "SEO", "Verification", "Crawlers", "Redirects"].includes(b.section)) {
        throw Error("Choose a valid Marketing and SEO section.");
      }
      let release = { ok: true };
      if (b.action === "publish_section") {
        release = await rpc("console_marketing_release_section", {
          p_section: b.section,
          p_revision: b.revision,
          p_expected_release: b.expectedRelease,
        });
        if (!release.ok) return send(release);
      } else if (b.action !== "purge") {
        release = await rpc("console_marketing_release", {
          p_action: b.action,
          p_revision: b.revision,
          p_expected_release: b.expectedRelease,
          p_snippet: b.id,
        });
        if (!release.ok) return send(release);
      }
      try {
        const pages = JSON.parse(
            readFileSync(
              new URL("./generated/public-pages.json", import.meta.url),
              "utf8",
            ),
          ),
          posts = await publishedPosts();
        const sectionPaths = b.action === "publish_section" ? ({
          Tracking: [...Object.keys(pages), ...Object.keys(guard.data.configuration.pages ?? {})],
          SEO: [...Object.keys(pages), ...Object.keys(guard.data.configuration.pages ?? {})],
          Verification: Object.keys(pages),
          Crawlers: ["/robots.txt", "/sitemap.xml", "/llms.txt"],
          Redirects: (guard.data.configuration.redirects ?? []).map((r) => r.from),
        })[b.section] : null;
        await purgeCloudflarePages(
          sectionPaths ?? [
            ...Object.keys(pages),
            "/blog",
            "/robots.txt",
            "/sitemap.xml",
            "/llms.txt",
            ...posts.map((p) => "/blog/" + p.slug),
            ...Object.keys(guard.data.configuration.pages ?? {}),
            ...(guard.data.configuration.redirects ?? []).map((r) => r.from),
          ],
          {
            zoneId: process.env.CLOUDFLARE_ZONE_ID,
            token: process.env.CLOUDFLARE_CACHE_PURGE_TOKEN,
          },
        );
        return send({ ...release, cache: "purged" });
      } catch {
        return send({
          ...release,
          cache: "pending",
          warning: "Published. Cache refresh failed. Retry cache refresh.",
        });
      }
    }
    throw Error("Choose a valid action.");
  } catch (e) {
    res.statusCode = 400;
    return send({ ok: false, message: e.message });
  }
}
