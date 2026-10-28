import { algorithms } from "../data/algorithms.js";

export const SITE_NAME = "DSA Visualizer";
export const HOME_TITLE = "DSA Visualizer | Learn Data Structures & Algorithms";
export const HOME_DESCRIPTION =
  "Learn data structures and algorithms with interactive visualizations. Explore sorting, searching, linked lists, trees, and graphs step by step with C++ code.";

export function resolveSeoEnvironment(env = {}) {
  const configured =
    env.VITE_SITE_URL ||
    env.VERCEL_PROJECT_PRODUCTION_URL ||
    env.VITE_VERCEL_PROJECT_PRODUCTION_URL;
  let siteUrl = "";
  if (configured) {
    const url = new URL(
      configured.includes("://") ? configured : `https://${configured}`,
    );
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      url.pathname !== "/" ||
      /^(localhost|127\.|0\.|\[::1\])/.test(url.hostname)
    ) {
      throw new Error(
        "SEO site URL must be a public HTTPS origin, without a path, query, or credentials.",
      );
    }
    siteUrl = url.origin;
  }
  if (env.VERCEL_ENV === "production" && !siteUrl)
    throw new Error(
      "Enable Vercel system environment variables or set VITE_SITE_URL before deploying production.",
    );
  return {
    siteUrl,
    noindex:
      !siteUrl ||
      env.VITE_NOINDEX === "true" ||
      Boolean(env.VERCEL_ENV && env.VERCEL_ENV !== "production"),
  };
}

export function pageSeo(pathname, siteUrl = "", noindex = false) {
  const home = pathname === "/";
  const algorithm = algorithms.find(
    (item) => pathname === `/algorithm/${item.slug}` && !item.comingSoon,
  );
  const guide = pathname === "/guide";
  const known = home || algorithm || guide;
  const title = home
    ? HOME_TITLE
    : algorithm
      ? `${algorithm.title} Visualizer | ${SITE_NAME}`
      : guide
        ? `How to Use the Algorithm Visualizer | ${SITE_NAME}`
        : SITE_NAME;
  const description = home
    ? HOME_DESCRIPTION
    : algorithm
      ? `${algorithm.description} Explore the interactive ${algorithm.title.toLowerCase()} visualization, execution steps, and C++ source code.`
      : guide
        ? "Learn how to use DSA Visualizer: customize inputs, play or pause animations, inspect execution history, and follow the source code step by step."
        : "Explore interactive data structure and algorithm visualizations with step-by-step playback and source code.";
  const url = siteUrl && known ? `${siteUrl}${pathname}` : "";
  return {
    title,
    description,
    url,
    home,
    noindex: noindex || !known,
    image: siteUrl ? `${siteUrl}/social-preview.png` : "/social-preview.png",
  };
}

export function homeStructuredData(siteUrl) {
  if (!siteUrl) return null;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: SITE_NAME,
        url: `${siteUrl}/`,
        inLanguage: "en",
      },
      {
        "@type": "WebPage",
        "@id": `${siteUrl}/#webpage`,
        name: HOME_TITLE,
        description: HOME_DESCRIPTION,
        url: `${siteUrl}/`,
        inLanguage: "en",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@type": "Thing", name: "Data structures and algorithms" },
      },
    ],
  };
}

export const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
export const safeJsonLd = (value) =>
  JSON.stringify(value).replace(/</g, "\\u003c");

export function seoHead(pathname, siteUrl, noindex) {
  const page = pageSeo(pathname, siteUrl, noindex);
  const meta = (name, content, property = false) =>
    `<meta ${property ? "property" : "name"}="${name}" content="${escapeHtml(content)}" data-seo />`;
  const schema = page.home ? homeStructuredData(siteUrl) : null;
  return [
    `<title>${escapeHtml(page.title)}</title>`,
    meta("description", page.description),
    meta(
      "robots",
      page.noindex
        ? "noindex, follow"
        : "index, follow, max-image-preview:large",
    ),
    meta("og:type", "website", true),
    meta("og:site_name", SITE_NAME, true),
    meta("og:locale", "en_US", true),
    meta("og:title", page.title, true),
    meta("og:description", page.description, true),
    meta("og:image", page.image, true),
    meta("og:image:type", "image/png", true),
    meta("og:image:width", "1200", true),
    meta("og:image:height", "630", true),
    meta(
      "og:image:alt",
      "DSA Visualizer — interactive data structures and algorithms, step by step",
      true,
    ),
    meta("twitter:card", "summary_large_image"),
    meta("twitter:title", page.title),
    meta("twitter:description", page.description),
    meta("twitter:image", page.image),
    meta(
      "twitter:image:alt",
      "DSA Visualizer — interactive data structures and algorithms, step by step",
    ),
    ...(page.url
      ? [
          `<link rel="canonical" href="${escapeHtml(page.url)}" data-seo />`,
          meta("og:url", page.url, true),
        ]
      : []),
    ...(schema
      ? [
          `<script type="application/ld+json" id="site-schema" data-seo>${safeJsonLd(schema)}</script>`,
        ]
      : []),
  ].join("\n    ");
}

export function sitemapXml(siteUrl) {
  if (!siteUrl) return null;
  const paths = [
    "/",
    "/guide",
    ...algorithms
      .filter((item) => !item.comingSoon)
      .map((item) => `/algorithm/${item.slug}`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((path) => `  <url><loc>${escapeHtml(siteUrl + path)}</loc></url>`).join("\n")}\n</urlset>\n`;
}

export function robotsTxt(siteUrl, noindex) {
  return `User-agent: *\nAllow: /\n${siteUrl && !noindex ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ""}`;
}
