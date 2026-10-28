# Homepage SEO

## What is implemented

- A descriptive homepage title and meta description, canonical URL, Open Graph and Twitter large-image metadata, SVG favicon, and a 1200 × 630 PNG share card.
- `WebSite` and `WebPage` JSON-LD with consistent names and production URLs. No invented reviews, awards, ratings, organizations, or unsupported rich-result promises.
- Build-time rendering of the real React homepage, including its navigation, heading, descriptions, featured cards, and complete topic directory. This content is available in the initial HTML without JavaScript. The client hydrates that same markup, then enables search, theme controls and simulations.
- A compact topic directory below the primary algorithm cards and above the footer, linking all 37 available visualizations plus the usage guide. Native expandable topic rows show icons and accurate counts without a long wall of links. All anchors remain in the initial HTML, and disclosures work without JavaScript. The original filtering and Show More interaction are retained. The unsupported award label was replaced with a truthful graph topic label.
- Generated `robots.txt` and a sitemap containing the homepage, guide and canonical algorithm URLs. Aliases, the design playground, fake modification dates and unsupported priority claims are excluded.
- Route-specific metadata HTML for algorithm and guide entry requests, plus metadata updates on client navigation. These route pages remain client-rendered simulations; only the homepage body is prerendered. The neutral SPA fallback never declares an algorithm URL to be the homepage.
- Local builds without a public URL and Vercel preview deployments use `noindex, follow`. Crawling remains allowed so robots can read the noindex instruction. Preview deployments do not advertise a sitemap in robots.txt.

## Production URL and future domain change

By default the build reads Vercel's stable `VERCEL_PROJECT_PRODUCTION_URL` (or the framework-prefixed equivalent), not the temporary deployment URL. Enable **Automatically expose System Environment Variables** in the Vercel project settings. A production Vercel build fails with a clear message if neither a production URL nor an override is available.

To switch to a custom domain, add this environment variable in Vercel and redeploy:

```env
VITE_SITE_URL=https://your-domain.com
```

Use an HTTPS origin only, without a path, query, credentials, or port. The canonical URLs, schema, social image URLs, sitemap, and robots sitemap reference all derive from this setting. Set `VITE_NOINDEX=true` only if that deployment should stay out of search results. Do not enable it on the public production site.

After a real domain migration, configure permanent redirects from the old domain, verify the new property in Search Console, and submit the new `/sitemap.xml`. These are external account/deployment tasks, not actions this local change performs.

## Build and verification

```sh
npm run check
npm run test:seo
npm run seo:assets # Regenerate the PNG after editing public/social-preview.svg
```

The build creates the client bundle, renders the homepage with a build-only server bundle under `.cache/seo-ssr`, and generates static SEO files in `dist`. No server runtime or new production dependency is required. Vercel deploys only `dist`; its rewrites serve the homepage and the route metadata files separately from the neutral SPA fallback.

The SEO browser suite builds a production fixture using `https://seo-check.vercel.app` **only as test data** and serves it locally. It checks raw HTML, JavaScript-disabled content, hydration without console errors, persisted dark mode, search, route metadata restoration, XML/plain-text/image content types, share image dimensions, and layouts at 1440/768/390px. Unit tests cover URL selection and validation, preview noindex, canonical separation, JSON-LD escaping and sitemap/directory coverage. The local development server intentionally does not prerender the homepage; inspect `npm run build` + `npm run preview` for the crawler-ready HTML.

No deployment, Search Console submission, indexing result, field Core Web Vitals score, or search ranking is claimed. Those require the public deployment and external measurement; metadata and a sitemap do not guarantee indexing or rankings.

## References

- [Google: JavaScript SEO and prerendering](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- [Google: homepage WebSite structured data](https://developers.google.com/search/docs/appearance/site-names)
- [Google: descriptive titles](https://developers.google.com/search/docs/appearance/title-link)
- [Google: writing meta descriptions](https://developers.google.com/search/docs/appearance/snippet)
- [Google: sitemap construction](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Vercel: stable production-domain environment variable](https://vercel.com/docs/environment-variables/system-environment-variables)
