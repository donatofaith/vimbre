import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  renderMarketing,
  validateConfiguration,
  templateCode,
} from "../server/marketing-snippets.mjs";
import { validateMarketingRedirects } from "../server/marketing-redirects.mjs";
import { purgeCloudflarePages } from "../server/marketing-cloudflare.mjs";
const shell = await readFile(new URL('../index.html', import.meta.url), 'utf8')
assert.match(shell, /gtag\('consent', 'default'/)
assert.match(shell, /analytics_storage:'denied'/)
assert.match(shell, /https:\/\/www\.googletagmanager\.com\/gtag\/js/)
assert.match(shell, /G-E599PM5PBE/)
const vercel = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
assert.ok(vercel.rewrites.some(route => route.source === '/assets/:asset.css' && route.destination === '/vimbre-replay.css'))
const html =
  '<!doctype html><html><head><title>Original</title><meta name="description" content="Original"></head><body><main>Content</main></body></html>';
const tag = {
  id: "example",
  name: "Example",
  enabled: true,
  scope: "include",
  paths: ["/blog/*"],
  kind: "google",
  vendorId: "G-FIXTURE",
  category: "analytics",
  placement: "head",
};
const config = {
  pages: {
    "/blog/article": {
      description: "Fresh & safe",
      structuredData: { text: "</script><script>" },
    },
  },
  snippets: [tag],
};
assert.doesNotThrow(() => validateConfiguration(config));
const article = renderMarketing(html, "/blog/article", config);
assert.match(
  article,
  /<template data-vimbre-snippet="example" data-consent="analytics"><script async src="https:\/\/www.googletagmanager.com\/gtag\/js\?id=G-FIXTURE"/,
);
const managed = renderMarketing('<html><head><script src="/vimbre-analytics.js"></script><script src="/vimbre-meta.js"></script></head><body></body></html>', '/', config)
assert.match(managed, /src="\/vimbre-analytics\.js"/)
assert.doesNotMatch(managed, /src="\/vimbre-meta\.js"/)
assert.match(article, /page_location:location.href/);
assert.match(article, /Fresh &amp; safe/);
assert.equal((article.match(/name="description"/g) || []).length, 1);
assert.match(article, /\\u003c\/script>\\u003cscript>/);
for (const path of ["/", "/pricing", "/app/tasks"])
  assert(!renderMarketing(html, path, config).includes("G-FIXTURE"));
assert(
  !renderMarketing(html, "/blog/article", {
    ...config,
    snippets: [{ ...tag, enabled: false }],
  }).includes("G-FIXTURE"),
);
assert(
  renderMarketing(html, "/pricing", {
    snippets: [
      {
        ...tag,
        kind: "custom",
        code: "<span>$&</span>",
        scope: "exclude",
        placement: "body_end",
        category: "necessary",
      },
    ],
  }).includes("<span>$&</span></body>"),
);
assert.throws(() =>
  validateConfiguration({ snippets: [{ ...tag, vendorId: 'G-"><script>' }] }),
);
assert.throws(() =>
  validateMarketingRedirects([
    { from: "/a", to: "/b", status: 301 },
    { from: "/b", to: "/a", status: 302 },
  ]),
);
assert.throws(() =>
  validateMarketingRedirects([
    { from: "/a", to: "//example.org", status: 302 },
  ]),
);
for (const [kind, id] of [
  ["google", "AW-12345"],
  ["gtm", "GTM-12345"],
  ["meta", "12345"],
  ["clarity", "abcde"],
  ["linkedin", "12345"],
  ["tiktok", "ABCDE"],
])
  assert(templateCode(kind, id).includes(id));
let sent;
await purgeCloudflarePages(["/", "/pricing", "/pricing"], {
  zoneId: "a".repeat(32),
  token: "fixture",
  request: async (_url, options) => {
    sent = JSON.parse(options.body);
    return Response.json({ success: true });
  },
});
assert.deepEqual(sent, {
  files: ["https://vimbre.com/", "https://vimbre.com/pricing"],
});
await assert.rejects(
  purgeCloudflarePages(["/app"], {
    zoneId: "a".repeat(32),
    token: "fixture",
    request: async () => {
      throw Error("Should not call Cloudflare");
    },
  }),
  /public Vimbre path/,
);
console.log(
  "PASS: raw HTML, path inclusion and exclusion, inactive consent template, disable, safe metadata, six templates, redirect validation, scoped Cloudflare purge.",
);
