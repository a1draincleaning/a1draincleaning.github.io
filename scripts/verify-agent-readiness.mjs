import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
const requiredFiles = ['404.html', 'agent-index.md', 'llms.txt', 'llms.md', 'robots.txt', 'CNAME', 'sitemap-0.xml', 'sitemap-index.xml'];
for (const file of requiredFiles) {
  if (!existsSync(join(dist, file))) throw new Error(`Agent-readiness output is missing dist/${file}`);
}
if (readFileSync(join(dist, 'CNAME'), 'utf8').trim() !== 'a-1drain.com') {
  throw new Error('Built CNAME file does not name a-1drain.com.');
}
const robots = readFileSync(join(dist, 'robots.txt'), 'utf8');
const robotLines = robots.split(/\r?\n/);
const requiredRobotRules = [
  ['OAI-SearchBot', 'Allow: /'],
  ['ChatGPT-User', 'Allow: /'],
  ['Claude-SearchBot', 'Allow: /'],
  ['Claude-User', 'Allow: /'],
  ['PerplexityBot', 'Allow: /'],
  ['Perplexity-User', 'Allow: /'],
  ['Google-Extended', 'Allow: /'],
  ['GPTBot', 'Disallow: /'],
  ['ClaudeBot', 'Disallow: /'],
  ['Applebot-Extended', 'Disallow: /'],
  ['CCBot', 'Disallow: /'],
];
for (const [agent, rule] of requiredRobotRules) {
  const agentIndex = robotLines.indexOf('User-agent: ' + agent);
  if (agentIndex < 0 || robotLines[agentIndex + 1] !== rule) {
    throw new Error('robots.txt has an incorrect crawler rule for ' + agent + '.');
  }
}
if (!robots.includes('Sitemap: https://a-1drain.com/sitemap-index.xml')) {
  throw new Error('robots.txt does not point to the canonical sitemap index.');
}
if (existsSync(join(dist, 'sitemap.xml'))) throw new Error('Stale static sitemap.xml must not be published beside Astro sitemap-index.xml.');

const notFound = readFileSync(join(dist, '404.html'), 'utf8');
for (const href of ['/sitemap-index.xml', '/llms.txt', '/agent-index.md', '/services/', '/contact/']) {
  if (!notFound.includes(href)) throw new Error(`Custom 404 is missing navigation link ${href}`);
}
if (!/<meta name="robots" content="noindex,follow">/i.test(notFound)) {
  throw new Error('Custom 404 must remain noindex,follow.');
}
if (!notFound.includes("window.location.pathname === '/drain-diagnosis'")) {
  throw new Error('Custom 404 lost the existing /drain-diagnosis slash redirect.');
}

const agentIndex = readFileSync(join(dist, 'agent-index.md'), 'utf8');
for (const required of [
  'A-1 Drain Cleaning',
  '641-530-2728',
  'https://a-1drain.com/sitemap-index.xml',
  'https://a-1drain.com/llms.txt',
  'Emergency Drain Cleaning',
  'Sewer Backup Emergency Service',
  'Albert Lea, Minnesota',
]) {
  if (!agentIndex.includes(required)) throw new Error(`Markdown agent index is missing required fact: ${required}`);
}

const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
if (llms !== readFileSync(join(dist, 'llms.md'), 'utf8')) throw new Error('llms.md must match llms.txt exactly.');
if (!llms.includes('https://a-1drain.com/agent-index.md')) {
  throw new Error('llms.txt does not link to the Markdown agent index.');
}
// Match the exact published labels in llms.txt so the index cannot drift.
for (const required of [
  'Emergency Drain Cleaning',
  'Sewer Backup Emergency Service',
  'Drain & Sewer Camera Inspections',
  'Sewer Line Locating',
]) {
  if (!llms.includes(required)) throw new Error(`llms.txt is missing a core service: ${required}`);
}

const homepage = readFileSync(join(dist, 'index.html'), 'utf8');
function extractJsonLd(html) {
  const opening = '<script type="application/ld+json">';
  const closing = '</script>';
  const values = [];
  let cursor = 0;
  while (true) {
    const start = html.indexOf(opening, cursor);
    if (start === -1) break;
    const contentStart = start + opening.length;
    const end = html.indexOf(closing, contentStart);
    if (end === -1) throw new Error('Unclosed JSON-LD script element.');
    values.push(JSON.parse(html.slice(contentStart, end)));
    cursor = end + closing.length;
  }
  return values;
}
const homepageGraphs = extractJsonLd(homepage);
if (!homepageGraphs.length) throw new Error('Homepage has no JSON-LD script.');
const graphNodes = homepageGraphs.flatMap((value) => Array.isArray(value['@graph']) ? value['@graph'] : [value]);
const hasType = (node, type) => (Array.isArray(node['@type']) ? node['@type'] : [node['@type']]).includes(type);
const allEntityIds = graphNodes.map((node) => node['@id']).filter(Boolean);
if (new Set(allEntityIds).size !== allEntityIds.length) throw new Error('Homepage JSON-LD contains duplicate entity IDs.');
const organization = graphNodes.find((node) => hasType(node, 'Organization'));
if (!organization) throw new Error('Homepage JSON-LD has no Organization identity.');
const serviceAreaNode = graphNodes.find((node) => node['@id'] === 'https://a-1drain.com/#service-area');
if (!serviceAreaNode || !hasType(serviceAreaNode, 'Place') || !Array.isArray(serviceAreaNode.containsPlace) || serviceAreaNode.containsPlace.length !== 66) {
  throw new Error('JSON-LD service-area directory must contain the 65 listed Iowa communities and Albert Lea, Minnesota.');
}
if (organization.areaServed?.['@id'] !== serviceAreaNode['@id']) throw new Error('Business areaServed does not reference the complete service-area directory.');

const expectedServices = [
  'Emergency Drain Cleaning',
  'Main Drain Cleaning',
  'Drain & Sewer Camera Inspections',
  'Sewer Line Locating',
  'Sewer Line Cleaning',
  'Tree Root Removal and Cutting',
  'Hydro Jetting',
  'Floor Drain Cleaning',
  'Basement Drain Cleaning',
  'Garage Drain Cleaning',
  'Utility Sink Drain Cleaning',
  'Kitchen Drain Cleaning',
  'Bathroom Drain Cleaning',
  'Roof Drain Cleaning',
  'Yard Drain Cleaning',
  'Smoke Testing',
  'Toilet Unclogging',
  'Laundry/Washing Machine Drain Cleaning',
  'Septic Line Cleaning',
  'Sewer Backup Emergency Service',
  'Dishwasher Drain Service',
  'Garbage Disposal Repair and Installation',
  'Sump Pump Repair',
];
const homepageServiceNodes = graphNodes.filter((node) => hasType(node, 'Service'));
const serviceIds = homepageServiceNodes.map((node) => node['@id']);
if (new Set(serviceIds).size !== serviceIds.length) {
  throw new Error('Homepage JSON-LD contains duplicate Service entity IDs.');
}
if (homepageServiceNodes.length !== expectedServices.length) {
  throw new Error(`Homepage JSON-LD has ${homepageServiceNodes.length} Service entities; expected ${expectedServices.length}.`);
}
for (const required of expectedServices) {
  if (!llms.includes(required) || !agentIndex.includes(required)) throw new Error(`AI reference files are missing the published service label: ${required}`);
  const matches = homepageServiceNodes.filter((node) => node.name === required);
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one JSON-LD Service entity named "${required}", found ${matches.length}.`);
  }
  const node = matches[0];
  if (node.provider?.['@id'] !== organization['@id']) {
    throw new Error(`Service "${required}" does not reference the canonical A-1 Drain Cleaning provider.`);
  }
  if (node.areaServed?.['@id'] !== serviceAreaNode['@id']) {
    throw new Error(`Service "${required}" does not reference the complete service-area directory.`);
  }
  if (!node.url?.startsWith('https://a-1drain.com/services/') || !node.url.endsWith('/')) {
    throw new Error(`Service "${required}" has a non-canonical service URL.`);
  }
}
const servicePageTitles = new Set();
const servicePageDescriptions = new Set();
for (const node of homepageServiceNodes) {
  const slug = new URL(node.url).pathname.replace(/^\/services\//, '').replace(/\/$/, '');
  const htmlPath = join(dist, 'services', slug, 'index.html');
  if (!existsSync(htmlPath)) throw new Error('Published service page is missing generated HTML: ' + node.url);
  const html = readFileSync(htmlPath, 'utf8');
  if ([...html.matchAll(/<h1\b/gi)].length !== 1) throw new Error('Service page must have exactly one H1: ' + node.url);
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim();
  const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)].map((match) => match[0]).find((tag) => /\brel="canonical"/i.test(tag));
  const canonical = canonicalTag?.match(/\bhref="([^"]+)"/i)?.[1];
  if (!title || !description || !canonical) throw new Error('Service page is missing title, description, or canonical metadata: ' + node.url);
  if (canonical !== node.url) throw new Error('Service page canonical does not match its Service URL: ' + node.url);
  if (servicePageTitles.has(title) || servicePageDescriptions.has(description)) {
    throw new Error('Duplicate service-page title or meta description: ' + node.url);
  }
  servicePageTitles.add(title);
  servicePageDescriptions.add(description);
  const pageNodes = extractJsonLd(html).flatMap((value) => Array.isArray(value['@graph']) ? value['@graph'] : [value]);
  const pageIds = pageNodes.map((item) => item['@id']).filter(Boolean);
  if (new Set(pageIds).size !== pageIds.length) throw new Error('Duplicate JSON-LD entity IDs on service page: ' + node.url);
  const pageService = pageNodes.find((item) => item['@id'] === node['@id']);
  if (!pageService || pageService.provider?.['@id'] !== organization['@id']) {
    throw new Error('Service page JSON-LD is missing its canonical provider-linked Service entity: ' + node.url);
  }
  const webpage = pageNodes.find((item) => hasType(item, 'WebPage'));
  if (!webpage?.about?.some((item) => item['@id'] === node['@id'])) {
    throw new Error('Service WebPage does not reference its Service entity: ' + node.url);
  }
}
const catalogItems = organization.hasOfferCatalog?.itemListElement ?? [];
const catalogServiceIds = catalogItems.map((offer) => offer.itemOffered?.['@id']);
if (catalogServiceIds.length !== homepageServiceNodes.length || new Set(catalogServiceIds).size !== catalogServiceIds.length) {
  throw new Error('OfferCatalog does not reference every Service entity exactly once.');
}
for (const id of serviceIds) {
  if (!catalogServiceIds.includes(id)) throw new Error(`Service entity is missing from OfferCatalog: ${id}`);
}
for (const field of ['name', 'url', 'logo', 'description', 'sameAs', 'address', 'contactPoint']) {
  if (!organization[field]) throw new Error(`Organization JSON-LD is missing ${field}.`);
}
if (!organization.contactPoint.telephone) throw new Error('Organization contactPoint has no telephone.');
if (organization.name !== 'A-1 Drain Cleaning' || organization.url !== 'https://a-1drain.com/') {
  throw new Error('Organization JSON-LD has the wrong business name or canonical website URL.');
}
if (organization.telephone !== '+16415302728' || organization.contactPoint.telephone !== '+16415302728') {
  throw new Error('Organization JSON-LD has the wrong business telephone number.');
}
if (!hasType(organization, 'Plumber')) throw new Error('Business JSON-LD is missing the specific Plumber type.');
const postalAddress = organization.address;
if (postalAddress.streetAddress !== '206 29th St SW' || postalAddress.addressLocality !== 'Mason City' || postalAddress.addressRegion !== 'IA' || postalAddress.postalCode !== '50401' || postalAddress.addressCountry !== 'US') {
  throw new Error('Organization JSON-LD address does not match the verified business address.');
}
if (!graphNodes.some((node) => hasType(node, 'WebSite') && node.name && node.url && node.description && node.publisher)) {
  throw new Error('Homepage JSON-LD WebSite node is incomplete.');
}
const servicePage = readFileSync(join(dist, 'services', 'main-drain-cleaning', 'index.html'), 'utf8');
const serviceJsonLd = extractJsonLd(servicePage);
const serviceNodes = serviceJsonLd.flatMap((value) => Array.isArray(value['@graph']) ? value['@graph'] : [value]);
for (const type of ['Service', 'FAQPage', 'BreadcrumbList']) {
  if (!serviceNodes.some((node) => hasType(node, type))) throw new Error(`Main drain page JSON-LD is missing ${type}.`);
}
if (!homepage.includes('type="text/markdown"') || !homepage.includes('href="/agent-index.md"')) {
  throw new Error('Homepage HTML does not link to the Markdown agent index.');
}

const bathroomServiceUrl = 'https://a-1drain.com/services/bathroom-drain-cleaning/';
const retiredBathroomRoutes = ['/services/shower-drain-cleaning/', '/services/bathtub-drain-cleaning/'];
for (const route of retiredBathroomRoutes) {
  const redirectPath = join(dist, route.slice(1, -1), 'index.html');
  if (!existsSync(redirectPath)) throw new Error('Retired bathroom URL is missing its redirect page: ' + route);
  const redirectHtml = readFileSync(redirectPath, 'utf8');
  if (!redirectHtml.includes('<meta http-equiv="refresh" content="0;url=' + bathroomServiceUrl + '">') ||
      !redirectHtml.includes('<link rel="canonical" href="' + bathroomServiceUrl + '">') ||
      !redirectHtml.includes('<meta name="robots" content="noindex,follow">') ||
      !redirectHtml.includes('href="/services/bathroom-drain-cleaning/"')) {
    throw new Error('Retired bathroom URL does not redirect to the canonical Bathroom Drain Cleaning page: ' + route);
  }
}
for (const { from, to } of [
  { from: '/services/drain-cleaning/', to: 'https://a-1drain.com/services/' },
]) {
  const redirectPath = join(dist, from.slice(1, -1), 'index.html');
  if (!existsSync(redirectPath)) throw new Error('Retired route is missing its redirect page: ' + from);
  const redirectHtml = readFileSync(redirectPath, 'utf8');
  if (!redirectHtml.includes('<meta http-equiv="refresh" content="0;url=' + to + '">') ||
      !redirectHtml.includes('<link rel="canonical" href="' + to + '">') ||
      !redirectHtml.includes('<meta name="robots" content="noindex,follow">')) {
    throw new Error('Retired route does not redirect to its intended destination: ' + from);
  }
}

const iowaAreaPage = readFileSync(join(dist, 'iowa-drain-cleaning', 'index.html'), 'utf8');
if (!iowaAreaPage.includes('<link rel="canonical" href="https://a-1drain.com/iowa-drain-cleaning/"') || !iowaAreaPage.includes('<h1') || !iowaAreaPage.includes('Iowa Drain Cleaning Service Area')) {
  throw new Error('Iowa Drain Cleaning service-area page is missing its canonical URL or intended page content.');
}

const sitemap = readFileSync(join(dist, 'sitemap-0.xml'), 'utf8');
if (!sitemap.includes('<urlset')) throw new Error('sitemap-0.xml is not a URL-set child sitemap.');
const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]);
for (const retiredUrl of [
  'https://a-1drain.com/services/shower-drain-cleaning/',
  'https://a-1drain.com/services/bathtub-drain-cleaning/',
  'https://a-1drain.com/services/drain-cleaning/',
]) {
  if (sitemap.includes(retiredUrl)) throw new Error('Retired bathroom URL remains in the canonical sitemap: ' + retiredUrl);
}
const bathroomUrlCount = sitemap.split('<loc>' + bathroomServiceUrl + '</loc>').length - 1;
if (bathroomUrlCount !== 1) throw new Error('Bathroom Drain Cleaning must appear exactly once in the sitemap.');
const bathroomPagePath = join(dist, 'services', 'bathroom-drain-cleaning', 'index.html');
if (!existsSync(bathroomPagePath)) throw new Error('Bathroom Drain Cleaning page was not generated.');
const bathroomHtml = readFileSync(bathroomPagePath, 'utf8');
for (const phrase of ['Bathroom Drain Cleaning', 'bathroom sink', 'shower drain', 'bathtub drain', 'hair', 'soap residue', 'standing water', 'Professional bathroom drain cleaning']) {
  if (!bathroomHtml.toLowerCase().includes(phrase.toLowerCase())) throw new Error('Bathroom Drain Cleaning page is missing required coverage: ' + phrase);
}

if (!entries.length) throw new Error('sitemap-0.xml contains no URL entries.');

const seen = new Set();
for (const [index, entry] of entries.entries()) {
  const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
  const lastmod = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
  if (!loc) throw new Error(`Sitemap entry ${index + 1} has no loc.`);
  if (seen.has(loc)) throw new Error(`Duplicate sitemap URL: ${loc}`);
  seen.add(loc);
  const parsed = new URL(loc);
  if (parsed.origin !== 'https://a-1drain.com' || !parsed.pathname.endsWith('/')) {
    throw new Error(`Non-canonical sitemap URL: ${loc}`);
  }
  if (!lastmod || Number.isNaN(Date.parse(lastmod))) {
    throw new Error(`Sitemap URL is missing a valid lastmod: ${loc}`);
  }
  if (Date.parse(lastmod) > Date.now() + 5 * 60 * 1000) {
    throw new Error(`Sitemap lastmod is in the future: ${loc}`);
  }
}

const sitemapUrlSet = new Set([...seen]);
for (const node of homepageServiceNodes) {
  if (!sitemapUrlSet.has(node.url)) throw new Error(`Service URL is missing from the canonical sitemap: ${node.url}`);
}

const walkHtml = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const entryPath = join(directory, entry.name);
  return entry.isDirectory() ? walkHtml(entryPath) : entry.isFile() && entry.name.endsWith('.html') ? [entryPath] : [];
});
const localHosts = new Set(['a-1drain.com']);
let checkedInternalLinks = 0;
for (const htmlPath of walkHtml(dist)) {
  const html = readFileSync(htmlPath, 'utf8');
  const relativePagePath = htmlPath.slice(dist.length).replace(/index\.html$/, '');
  const pageBase = new URL(relativePagePath || '/', 'https://a-1drain.com/');
  const references = [...html.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)].map((match) => match[1]);
  for (const reference of references) {
    if (!reference || /^(?:#|mailto:|tel:|javascript:|data:)/i.test(reference)) continue;
    if (reference.includes('/services/shower-drain-cleaning/') || reference.includes('/services/bathtub-drain-cleaning/') || reference.includes('/iowa-drain-cleaning/') || reference.includes('/services/drain-cleaning/')) {
      throw new Error('Generated HTML still links to a retired bathroom service URL: ' + reference);
    }
    let parsed;
    try {
      parsed = new URL(reference, pageBase);
    } catch {
      continue;
    }
    if (!localHosts.has(parsed.hostname)) continue;
    const pathname = decodeURIComponent(parsed.pathname);
    const candidates = pathname.endsWith('/')
      ? [join(dist, pathname, 'index.html')]
      : [join(dist, pathname), join(dist, pathname, 'index.html'), join(dist, pathname + '.html')];
    if (!candidates.some((candidate) => {
      try { return statSync(candidate).isFile(); } catch { return false; }
    })) {
      throw new Error('Broken internal link in ' + htmlPath.replace(dist, '') + ': ' + reference);
    }
    checkedInternalLinks += 1;
  }
}
console.log('Validated ' + checkedInternalLinks + ' internal links across ' + walkHtml(dist).length + ' generated HTML files.');

const indexXml = readFileSync(join(dist, 'sitemap-index.xml'), 'utf8');
if (!indexXml.includes('https://a-1drain.com/sitemap-0.xml')) {
  throw new Error('Sitemap index does not point to Astro\'s generated child sitemap.');
}
if (!/<lastmod>[^<]+<\/lastmod>/.test(indexXml)) {
  throw new Error('Sitemap index is missing its sitemap-file lastmod timestamp.');
}

console.log(`Agent-readiness checks passed: custom 404, Markdown agent index, llms.txt discovery, HTML Markdown description link, and ${entries.length} unique sitemap URLs with valid lastmod values.`);
