import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');

// Retired URLs remain explicit redirects for old external references, while
// source generation prevents them from becoming current canonical pages.
const retiredRoutes = [
  { from: '/service-area/mason-city/', to: '/mason-city-drain-cleaning/' },
  { from: '/pipe-repair/', to: '/services/' },
  { from: '/services/drain-repair/', to: '/services/' },
  { from: '/services/washing-machine-basement-flooding/', to: '/services/laundry-drains/' },
  { from: '/services/kitchen-bathroom-drains/', to: '/services/' },
  { from: '/services/shower-drain-cleaning/', to: '/services/bathroom-drain-cleaning/' },
  { from: '/services/bathtub-drain-cleaning/', to: '/services/bathroom-drain-cleaning/' },
  { from: '/services/bathroom-shower-drains/', to: '/services/' },
  { from: '/services/roof-vent-drains/', to: '/services/roof-drains/' },
  { from: '/iowa-drain-cleaning/', to: '/services/' },
  { from: '/services/drain-cleaning/', to: '/services/' }
];

function routeDir(route) {
  return join(dist, route.replace(/^\//, '').replace(/\/$/, ''));
}

function redirectHtml(to) {
  const destination = `https://a-1drain.com${to}`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,follow">
  <meta http-equiv="refresh" content="0;url=${destination}">
  <link rel="canonical" href="${destination}">
  <title>Page Moved | A-1 Drain Cleaning</title>
</head>
<body>
  <main>
    <p>This page has moved. <a href="${to}">Go to the current A-1 Drain Cleaning page.</a></p>
  </main>
</body>
</html>
`;
}

for (const { from, to } of retiredRoutes) {
  const directory = routeDir(from);
  if (existsSync(directory)) rmSync(directory, { recursive: true, force: true });
  mkdirSync(directory, { recursive: true });
  const redirectPath = join(directory, 'index.html');
  writeFileSync(redirectPath, redirectHtml(to));

  // Confirm retired service URLs are emitted as noindex redirects, never as
  // stale service pages. This specifically protects the removed Pipe Repair URL.
  const generatedRedirect = readFileSync(redirectPath, 'utf8');
  const destination = `https://a1draincleaning.github.io${to}`;
  if (
    !generatedRedirect.includes('<meta name="robots" content="noindex,follow">') ||
    !generatedRedirect.includes(`<link rel="canonical" href="${destination}">`) ||
    !generatedRedirect.includes(`<meta http-equiv="refresh" content="0;url=${destination}">`) ||
    generatedRedirect.includes('<h1>Pipe Repair</h1>')
  ) {
    throw new Error(`Retired route was not emitted as the expected noindex redirect: ${from}`);
  }
}

function filesUnder(dir, predicate) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) results.push(...filesUnder(path, predicate));
    else if (predicate(entry.name)) results.push(path);
  }
  return results;
}

// Replace links to retired routes in generated HTML so live pages point directly
// to the current canonical destinations instead of making visitors and crawlers
// follow an unnecessary redirect.
for (const file of filesUnder(dist, (name) => name.endsWith('.html'))) {
  let html = readFileSync(file, 'utf8');
  for (const { from, to } of retiredRoutes) {
    html = html.split(from).join(to);
  }
  writeFileSync(file, html);
}

for (const file of filesUnder(dist, (name) => name.endsWith('.xml'))) {
  let xml = readFileSync(file, 'utf8');
  for (const { from } of retiredRoutes) {
    const url = `https://a-1drain.com${from}`;
    const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    xml = xml.replace(new RegExp(`\\s*<url>\\s*<loc>${escaped}</loc>[\\s\\S]*?</url>`, 'g'), '');
  }
  // Fail the build if a retired canonical URL survives sitemap pruning.
  for (const { from } of retiredRoutes) {
    const url = `https://a-1drain.com${from}`;
    if (xml.includes(url)) {
      throw new Error(`Retired URL remained in generated XML sitemap: ${url}`);
    }
  }
  writeFileSync(file, xml);
}

// Validate Astro's generated child sitemap after retired-route pruning.
const generatedSitemap = join(dist, 'sitemap-0.xml');
if (!existsSync(generatedSitemap)) {
  throw new Error('Astro did not generate dist/sitemap-0.xml; refusing to deploy without its child sitemap.');
}

const generatedXml = readFileSync(generatedSitemap, 'utf8');
if (!generatedXml.includes('<urlset')) {
  throw new Error('Generated sitemap-0.xml is not a valid URL-set sitemap.');
}

const sitemapUrls = [...generatedXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (sitemapUrls.length === 0) {
  throw new Error('Generated sitemap-0.xml contains no URLs.');
}

for (const sitemapUrl of sitemapUrls) {
  const parsed = new URL(sitemapUrl);
  if (parsed.origin !== 'https://a-1drain.com' || !parsed.pathname.endsWith('/')) {
    throw new Error('Non-canonical URL found in sitemap: ' + sitemapUrl);
  }
  const relativePath = decodeURIComponent(parsed.pathname).replace(/^\/+|\/+$/g, '');
  const htmlPath = relativePath ? join(dist, relativePath, 'index.html') : join(dist, 'index.html');
  if (!existsSync(htmlPath)) {
    throw new Error('Sitemap URL has no generated HTML page: ' + sitemapUrl + ' (expected ' + htmlPath + ')');
  }
}

// Publish an explicit Markdown URL for agents. GitHub Pages cannot negotiate
// representations from the Accept header or set Vary: Accept, so this is a
// directly addressable static Markdown resource rather than HTTP negotiation.
const llmsText = join(dist, 'llms.txt');
const llmsMarkdown = join(dist, 'llms.md');
if (!existsSync(llmsText)) {
  throw new Error('public/llms.txt was not copied into dist; refusing to omit agent-readable site information.');
}
copyFileSync(llmsText, llmsMarkdown);
if (readFileSync(llmsText, 'utf8') !== readFileSync(llmsMarkdown, 'utf8')) {
  throw new Error('The published llms.md does not match llms.txt.');
}

// Add accurate source-history timestamps, then assert all agent-facing build outputs.
execFileSync(process.execPath, [join(process.cwd(), 'scripts/add-sitemap-lastmod.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [join(process.cwd(), 'scripts/verify-agent-readiness.mjs')], { stdio: 'inherit' });

console.log(`Pruned ${retiredRoutes.length} retired routes, validated ${sitemapUrls.length} canonical sitemap URLs against generated HTML pages, kept Astro's sitemap-index.xml and sitemap-0.xml, and copied llms.txt to llms.md.`);
