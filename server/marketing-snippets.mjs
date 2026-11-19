import { Script } from "node:vm";
import { renderSeoHead } from "./marketing-seo.mjs";
export const publicPath = (path) =>
  typeof path === "string" &&
  path.startsWith("/") &&
  !/^\/(app|api|auth|login|signup|forgot|reset-password|join|handover-share|role-guide|demo|walkthrough)(\/|$)/i.test(
    path,
  );
export function matches(path, pattern) {
  return new RegExp(
    "^" +
      pattern
        .split("*")
        .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join(".*") +
      "$",
  ).test(path);
}
export function selected(s, path) {
  return (
    publicPath(path) &&
    s.enabled === true &&
    (s.scope === "all" ||
      (s.scope === "include"
        ? s.paths.some((p) => matches(path, p))
        : !s.paths.some((p) => matches(path, p))))
  );
}
const script = (code) => "<script>" + code + "</script>";
export function templateCode(kind, id) {
  const patterns = {
    google: /^(G|AW)-[A-Z0-9]+$/,
    gtm: /^GTM-[A-Z0-9]+$/,
    meta: /^\d{5,25}$/,
    clarity: /^[a-z0-9]{5,30}$/i,
    linkedin: /^\d{3,25}$/,
    tiktok: /^[A-Z0-9]{5,40}$/i,
  };
  if (!patterns[kind]?.test(id)) throw Error("Check the tracking ID.");
  const q = JSON.stringify(id);
  if (kind === "google")
    return (
      '<script async src="https://www.googletagmanager.com/gtag/js?id=' +
      id +
      '"></script>' +
      script(
        'window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config",' +
          q +
          ",{page_location:location.href});",
      )
    );
  if (kind === "gtm")
    return (
      script(
        'window.dataLayer=window.dataLayer||[];dataLayer.push({"gtm.start":Date.now(),event:"gtm.js",page_location:location.href});',
      ) +
      '<script async src="https://www.googletagmanager.com/gtm.js?id=' +
      id +
      '"></script>'
    );
  if (kind === "clarity")
    return (
      script(
        "window.clarity=window.clarity||function(){(clarity.q=clarity.q||[]).push(arguments)};",
      ) +
      '<script async src="https://www.clarity.ms/tag/' +
      id +
      '"></script>'
    );
  if (kind === "meta")
    return (
      script(
        'if(!window.fbq){var n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};n.queue=[];n.loaded=true;n.version="2.0"}fbq("consent","grant");fbq("set","autoConfig",false,' +
          q +
          ');fbq("init",' +
          q +
          ');fbq("track","PageView",{page_location:location.href});',
      ) +
      '<script async src="https://connect.facebook.net/en_US/fbevents.js"></script>'
    );
  if (kind === "linkedin")
    return (
      script(
        "window._linkedin_partner_id=" +
          q +
          ";window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push(" +
          q +
          ");window.lintrk=window.lintrk||function(a,b){(lintrk.q=lintrk.q||[]).push([a,b])};",
      ) +
      '<script async src="https://snap.licdn.com/li.lms-analytics/insight.min.js"></script>'
    );
  return script(
    '!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var s=d.createElement("script");s.async=true;s.src="https://analytics.tiktok.com/i18n/pixel/events.js?sdkid="+e+"&lib="+t;d.head.appendChild(s)};ttq.load(' +
      q +
      ');ttq.page({url:location.href})}(window,document,"ttq");',
  );
}
const pathPattern = /^\/[a-z0-9_/*.-]*$/i;
const record = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value, limit) =>
  typeof value === "string" && value.length <= limit;
const urls = (value) => {
  if (value === undefined || value === "") return true;
  if (!text(value, 2048)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
};
function customCode(code) {
  if (
    !text(code, 30000) ||
    !code.trim() ||
    /<\/?(?:html|head|body|base|template)\b/i.test(code)
  ) {
    throw Error("Enter script or HTML without page container tags.");
  }
  if (!code.trimStart().startsWith("<")) {
    if (/<\/script/i.test(code))
      throw Error("Remove closing script tags from raw JavaScript.");
    try {
      new Script(code);
    } catch {
      throw Error("The JavaScript has a syntax error.");
    }
    return script(code);
  }
  const blocks = [
    ...code.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi),
  ];
  if (
    blocks.length !== (code.match(/<script\b/gi) ?? []).length ||
    blocks.length !== (code.match(/<\/script\s*>/gi) ?? []).length
  ) {
    throw Error("Each script tag needs a matching closing tag.");
  }
  for (const [, attributes, source] of blocks) {
    if (source.trim() && !/\btype\s*=/i.test(attributes)) {
      try {
        new Script(source);
      } catch {
        throw Error("A script tag has a JavaScript syntax error.");
      }
    }
  }
  return code;
}
export function validateConfiguration(c) {
  if (!record(c) || Buffer.byteLength(JSON.stringify(c)) > 250000)
    throw Error("Settings are too large.");
  const snippets = c.snippets ?? [];
  if (!Array.isArray(snippets) || snippets.length > 50)
    throw Error("Use up to 50 snippets.");
  const ids = new Set();
  for (const s of snippets) {
    if (
      !record(s) ||
      !text(s.id, 80) ||
      !/^[a-zA-Z0-9_-]+$/.test(s.id) ||
      ids.has(s.id)
    )
      throw Error("Each snippet needs a unique ID.");
    ids.add(s.id);
    if (!text(s.name, 120) || !s.name.trim() || !text(s.notes ?? "", 2000))
      throw Error("Check the snippet name and notes.");
    if (
      typeof s.enabled !== "boolean" ||
      !["head", "body_start", "body_end"].includes(s.placement) ||
      !["necessary", "analytics", "marketing"].includes(s.category) ||
      !["all", "include", "exclude"].includes(s.scope)
    )
      throw Error("Check snippet placement, consent and page scope.");
    if (
      !Array.isArray(s.paths) ||
      s.paths.length > 100 ||
      s.paths.some((p) => !text(p, 200) || !pathPattern.test(p)) ||
      (s.scope === "include" && !s.paths.length)
    )
      throw Error("Enter valid page paths for the snippet.");
    if (s.kind === "custom") customCode(s.code);
    else {
      templateCode(s.kind, s.vendorId);
      if (s.category === "necessary")
        throw Error("Tracking templates require optional consent.");
      if (
        (["gtm", "meta", "linkedin", "tiktok"].includes(s.kind) ||
          s.vendorId.startsWith("AW-")) &&
        s.category !== "marketing"
      )
        throw Error("Choose Marketing consent for this provider.");
    }
  }
  const defaults = c.defaults ?? {};
  if (
    !record(defaults) ||
    !urls(defaults.favicon) ||
    !urls(defaults.socialImage)
  )
    throw Error("Use HTTPS URLs for the favicon and social image.");
  if (
    defaults.titleTemplate &&
    (!text(defaults.titleTemplate, 250) ||
      !defaults.titleTemplate.includes("{title}"))
  )
    throw Error("Include {title} in the title template.");
  if (!text(defaults.description ?? "", 500))
    throw Error("The default description is too long.");
  if (c.pages !== undefined && !record(c.pages))
    throw Error("Check page settings.");
  for (const [path, p] of Object.entries(c.pages ?? {})) {
    if (!publicPath(path) || !/^\/[a-z0-9_/-]*$/i.test(path) || !record(p))
      throw Error("SEO settings require a public page path.");
    for (const key of ["title", "description", "ogTitle", "ogDescription"])
      if (!text(p[key] ?? "", 500))
        throw Error(
          "Page titles and descriptions must be 500 characters or fewer.",
        );
    if (p.robots && !/^(index|noindex),\s*(follow|nofollow)$/.test(p.robots))
      throw Error("Choose valid robots instructions.");
    if (!urls(p.canonical) || !urls(p.ogImage))
      throw Error("Use HTTPS URLs for canonical and social URLs.");
    if (
      p.structuredData &&
      !record(p.structuredData) &&
      !Array.isArray(p.structuredData)
    )
      throw Error("JSON LD must be an object or a list of objects.");
  }
  if (!text(c.llms ?? "", 24000))
    throw Error("llms.txt is too long (24,000 characters maximum).");
  if (!text(c.robots ?? "", 16000))
    throw Error("Robots instructions are too long.");
  const excludes = c.sitemapExcludes ?? [];
  if (
    !Array.isArray(excludes) ||
    excludes.some((p) => !text(p, 200) || !pathPattern.test(p))
  )
    throw Error("Check the sitemap exclude paths.");
  const verification = c.verification ?? [];
  if (
    !Array.isArray(verification) ||
    verification.some(
      (v) =>
        !record(v) ||
        !text(v.name, 80) ||
        !/^[a-z][a-z0-9:_-]+$/i.test(v.name) ||
        /^(description|robots|referrer|viewport|twitter:|og:)/i.test(v.name) ||
        !text(v.content, 500) ||
        !v.content.trim(),
    )
  )
    throw Error("Enter a valid verification tag name and value.");
  return c;
}
export function renderMarketing(html, path, c) {
  if (!c || !publicPath(path)) return html;
  html = renderSeoHead(html, path, c);
  if (!Array.isArray(c.snippets)) return html;
  // Replace legacy loaders only when a published configuration explicitly manages snippets.
  html = html.replace(
    /<script\b[^>]*src=["']\/vimbre-(meta|clarity)\.js["'][^>]*>\s*<\/script>/gi,
    "",
  );
  const chunks = { head: "", body_start: "", body_end: "" };
  for (const s of c.snippets.filter((s) => selected(s, path))) {
    let code;
    try {
      code =
        s.kind === "custom"
          ? customCode(s.code)
          : templateCode(s.kind, s.vendorId);
    } catch {
      continue;
    }
    chunks[s.placement] +=
      "\n<!--vimbre-snippet:" +
      s.id +
      "-->" +
      (s.category === "necessary"
        ? code
        : '<template data-vimbre-snippet="' +
          s.id +
          '" data-consent="' +
          s.category +
          '">' +
          code +
          "</template>");
  }
  const bootstrap = '<script src="/vimbre-managed-marketing.js"></script>';
  html = html
    .replace(/<head([^>]*)>/i, (match) => match + bootstrap + chunks.head)
    .replace(/<body([^>]*)>/i, (match) => match + chunks.body_start)
    .replace(/<\/body>/i, () => chunks.body_end + "</body>");
  return html;
}
