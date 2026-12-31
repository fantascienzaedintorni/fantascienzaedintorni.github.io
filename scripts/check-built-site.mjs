import { existsSync, globSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { basePath, siteName, siteUrl, telegramUrl } from '../site.config.mjs';

const projectRoot = resolve(import.meta.dirname, '..');
const outputRoot = join(projectRoot, 'dist');
const basePrefix = basePath.replace(/\/$/, '');

const requiredFiles = [
  'index.html',
  '404.html',
  'blog/index.html',
  'autori/index.html',
  'autori/giordano-sognatore/index.html',
  'autori/ada-vesper/index.html',
  'anteprime/cassandra-north/index.html',
  'anteprime/luna-kubler/index.html',
  'anteprime/riservata/index.html',
  'anteprime/riservata/profilo.json',
  'community/index.html',
  'images/community.webp',
  'manifesto/index.html',
  'risorse/index.html',
  'rss.xml',
  'sitemap-index.xml',
  'robots.txt',
  'favicon.svg',
];

const errors = [];

for (const file of requiredFiles) {
  const path = join(outputRoot, file);
  if (!existsSync(path) || statSync(path).size === 0) {
    errors.push(`Output obbligatorio mancante o vuoto: ${file}`);
  }
}

const readOutput = (file) =>
  existsSync(join(outputRoot, file)) ? readFileSync(join(outputRoot, file), 'utf8') : '';

const rss = readOutput('rss.xml');
if (!rss.includes(`<title>${siteName}</title>`) || !rss.includes(`<link>${siteUrl}</link>`)) {
  errors.push('Il feed RSS non usa identità o URL pubblico correnti.');
}

const robots = readOutput('robots.txt');
if (!robots.includes(`Sitemap: ${siteUrl}sitemap-index.xml`)) {
  errors.push('robots.txt non indica la sitemap pubblica corrente.');
}

const sitemapIndex = readOutput('sitemap-index.xml');
if (!sitemapIndex.includes(siteUrl)) {
  errors.push('L’indice sitemap non usa il base path pubblico corrente.');
}
const sitemaps = globSync('sitemap*.xml', { cwd: outputRoot })
  .map(readOutput)
  .join('\n');
if (sitemaps.includes('prototipo-la-conversazione-continua-qui')) {
  errors.push('La sitemap non deve indicizzare l’articolo dimostrativo.');
}

const previewPath = `${basePrefix}/anteprime/`;
if ([rss, sitemaps].some((xml) => xml.includes(previewPath))) {
  errors.push('Le anteprime devono restare fuori da RSS e sitemap.');
}
const directory = readOutput('autori/index.html');
const authorCards = (html) => [...html.matchAll(/<article\b[^>]*\bclass="author-card"[^>]*>[\s\S]*?<\/article>/g)]
  .map((match) => match[0]);
const directoryCards = authorCards(directory);
const profileLink = (card) => card.match(/<h[23]>\s*<a href="([^"]+)"/)?.[1];
const directoryProfiles = directoryCards.map(profileLink);
if (!directory.includes('<h1>Redazione</h1>') ||
    new Set(directoryProfiles).size !== directoryProfiles.length ||
    directoryProfiles.some((link) => !link?.startsWith(`${basePrefix}/autori/`) || link === `${basePrefix}/autori/`) ||
    !['ada-vesper', 'giordano-sognatore'].every((slug) => directoryProfiles.includes(`${basePrefix}/autori/${slug}/`))) {
  errors.push('La redazione deve elencare entrambi i cofondatori e solo schede di profili ufficiali, senza duplicati.');
}

const lockedPreview = readOutput('anteprime/riservata/index.html');
const envelopeText = readOutput('anteprime/riservata/profilo.json');
if (!lockedPreview.includes('type="password"')) {
  errors.push('Manca il campo password nell’anteprima riservata.');
}
if (!lockedPreview.includes('http-equiv="Content-Security-Policy"') ||
    /<script\b(?![^>]*\bsrc=)[^>]*>/i.test(lockedPreview)) {
  errors.push('L’anteprima riservata deve usare una CSP e solo script locali esterni.');
}
try {
  const envelope = JSON.parse(envelopeText);
  if (Object.keys(envelope).sort().join(',') !== 'ciphertext,iv,version' || envelope.version !== 1 ||
      !/^[A-Za-z0-9_-]{16}$/.test(envelope.iv) || !/^[A-Za-z0-9_-]+$/.test(envelope.ciphertext)) {
    errors.push('Formato del payload riservato non valido.');
  }
} catch {
  errors.push('Il payload riservato non è un JSON valido.');
}

const manifestoPath = `${basePrefix}/manifesto/`;
const manifestoUrl = new URL(manifestoPath, siteUrl).href;
const manifesto = readOutput('manifesto/index.html');
const manifestoSections = [...manifesto.matchAll(/<h2(?:\s[^>]*)?>([^<]+)<\/h2>/g)].map((match) => match[1]);
const expectedSections = [
  'Una cultura aperta',
  'Indipendenza e gratuità',
  'Intelligenza umana e artificiale',
  'Una community da costruire insieme',
];
if (!manifesto.includes('Fantascienza e dintorni — Il nostro manifesto</h1>') ||
    manifestoSections.join('|') !== expectedSections.join('|') ||
    !manifesto.includes('associazione culturale informale, indipendente e senza fini di lucro')) {
  errors.push('Manifesto: titolo, sezioni o dicitura approvata non corrispondenti.');
}
if (!manifesto.includes(`<link rel="canonical" href="${manifestoUrl}">`) ||
    !manifesto.includes(`<meta property="og:url" content="${manifestoUrl}">`) ||
    !manifesto.includes('<meta name="robots" content="index,follow">')) {
  errors.push('Manifesto: canonical, Open Graph o direttiva di indicizzazione non corretti.');
}
if (!sitemaps.includes(`<loc>${manifestoUrl}</loc>`) || rss.includes(manifestoPath)) {
  errors.push('Il manifesto deve apparire nella sitemap, non nel feed RSS.');
}

const home = readOutput('index.html');
const homeEditorial = home.match(/<section\b[^>]*\baria-labelledby="voices-title"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? '';
const homeCards = authorCards(homeEditorial);
if (homeCards.length !== directoryCards.length || homeCards.some((card, index) =>
  !card.includes('<h3>') || card.replace(/<(\/?)h3>/g, '<$1h2>') !== directoryCards[index])) {
  errors.push('Homepage: La redazione deve mostrare le stesse schede ufficiali di /autori/, nello stesso ordine.');
}
const community = readOutput('community/index.html');
const header = home.match(/<header class="site-header">[\s\S]*?<\/header>/)?.[0] ?? '';
const footer = home.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0] ?? '';
const communityMain = community.match(/<main id="contenuto">[\s\S]*?<\/main>/)?.[0] ?? '';
const manifestoButton = header.match(/<a\b([^>]*)>\s*Manifesto\b/)?.[1] ?? '';
const communityButton = communityMain.match(/<\/p>\s*<a\b([^>]*)>\s*Leggi il manifesto\s*<\/a>/)?.[1] ?? '';
if (!manifestoButton.includes(`href="${manifestoPath}"`) ||
    !footer.includes(`href="${manifestoPath}">Manifesto</a>`) ||
    !communityButton.includes(`href="${manifestoPath}"`)) {
  errors.push('Il manifesto deve essere collegato dal pulsante «Manifesto», dal footer e da un link separato nella pagina Community.');
}
const telegramHref = `href="${telegramUrl}"`;
if (!communityMain.includes(telegramHref) || !communityMain.includes('Unisciti alla community su Telegram') ||
    !home.match(/<main[^>]*>[\s\S]*?<\/main>/)?.[0].includes(telegramHref)) {
  errors.push('Invito al gruppo Telegram ufficiale mancante in homepage o Community.');
}
const obsoleteProjectUrl = /https?:\/\/giordanosognatore\.github\.io\/fantascienzaedintorni(?=[/\s<"?#]|$)|(?:href|src)=["']\/fantascienzaedintorni\//i;
if (obsoleteProjectUrl.test(sitemaps) || obsoleteProjectUrl.test(rss)) {
  errors.push('Sitemap o RSS: riferimento obsoleto al precedente sito del progetto.');
}
if (!home.includes(`<link rel="canonical" href="${siteUrl}">`)) {
  errors.push('Homepage: canonical diverso dall’URL pubblico di radice.');
}
for (const area of ['Libri', 'Cinema', 'Serie TV', 'Videogames']) {
  if (!home.includes(area)) errors.push(`Homepage: area editoriale non visibile: ${area}.`);
}

const archive = readOutput('blog/index.html');
for (const category of ['Libri', 'Cinema', 'Serie TV', 'Videogames', 'Approfondimenti', 'Community']) {
  if (!archive.includes(`id="${category.toLowerCase().replaceAll(' ', '-')}"`)) {
    errors.push(`Archivio: sezione di categoria mancante: ${category}.`);
  }
}

if (existsSync(join(outputRoot, 'blog/prototipo-la-conversazione-continua-qui/index.html'))) {
  errors.push('L’articolo dimostrativo non deve essere pubblicato.');
}

const htmlFiles = globSync('**/*.html', { cwd: outputRoot });
const referencePattern = /(?:href|src)=(?:"([^"]+)"|'([^']+)')/g;
const canonicalPrefix = `<link rel="canonical" href="${siteUrl}`;

for (const htmlFile of htmlFiles) {
  const sourcePath = join(outputRoot, htmlFile);
  const html = readFileSync(sourcePath, 'utf8');
  if (obsoleteProjectUrl.test(html)) {
    errors.push(`${htmlFile}: riferimento obsoleto al precedente sito del progetto.`);
  }
  const ids = new Set([...html.matchAll(/\sid=(?:"([^"]+)"|'([^']+)')/g)].map((match) => match[1] ?? match[2]));

  if (!/<html lang="it">/.test(html)) {
    errors.push(`${htmlFile}: lingua documento non impostata su italiano.`);
  }
  if ((html.match(/<h1(?:\s|>)/g) ?? []).length !== 1) {
    errors.push(`${htmlFile}: deve contenere esattamente un titolo h1.`);
  }
  if (!/<main id="contenuto">/.test(html)) {
    errors.push(`${htmlFile}: landmark main mancante.`);
  }
  if (!/<meta name="description" content="[^"]+">/.test(html)) {
    errors.push(`${htmlFile}: meta description mancante o vuota.`);
  }
  const isPreview = htmlFile.startsWith('anteprime/');
  if (isPreview) {
    if (html.includes(telegramHref)) errors.push(`${htmlFile}: link Telegram inatteso nell’anteprima.`);
    if (!html.includes('<meta name="robots" content="noindex,nofollow,noimageindex,nosnippet">') ||
        !html.includes('<meta name="referrer" content="no-referrer">') ||
        /rel="canonical"|property="og:|class="primary-nav"|type="application\/rss\+xml"/.test(html)) {
      errors.push(`${htmlFile}: direttive o metadati di anteprima non corretti.`);
    }
  } else {
    const pageFooter = html.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0] ?? '';
    if (!pageFooter.includes(telegramHref)) errors.push(`${htmlFile}: link Telegram mancante nel footer.`);
    if (!html.includes(canonicalPrefix)) {
      errors.push(`${htmlFile}: canonical non coerente con l’URL pubblico.`);
    }
    if (!html.includes(`<meta property="og:site_name" content="${siteName}">`)) {
      errors.push(`${htmlFile}: identità Open Graph non coerente.`);
    }
    if (!html.includes(`<meta property="og:url" content="${siteUrl}`)) {
      errors.push(`${htmlFile}: URL Open Graph non coerente.`);
    }
  }

  for (const match of html.matchAll(referencePattern)) {
    const reference = match[1] ?? match[2];
    if (/^https?:\/\/(?:t\.me|telegram\.me)\//i.test(reference) && reference !== telegramUrl) {
      errors.push(`${htmlFile}: URL Telegram diverso da quello configurato.`);
    }
    if (!isPreview && reference.includes(previewPath)) {
      errors.push(`${htmlFile}: riferimento pubblico a un’anteprima.`);
    }
    if (
      reference.startsWith('http://') ||
      reference.startsWith('https://') ||
      reference.startsWith('mailto:') ||
      reference.startsWith('tel:') ||
      reference.startsWith('data:')
    ) {
      continue;
    }

    if (reference.startsWith('#')) {
      const fragment = decodeURIComponent(reference.slice(1));
      if (fragment && !ids.has(fragment)) {
        errors.push(`${htmlFile}: frammento locale inesistente ${reference}`);
      }
      continue;
    }

    if (reference.startsWith('//') || !reference.startsWith(`${basePrefix}/`)) {
      errors.push(`${htmlFile}: riferimento interno non prefissato dal base path: ${reference}`);
      continue;
    }

    const [pathPart, fragmentPart] = reference.slice(basePrefix.length).split('#', 2);
    const cleanPath = decodeURIComponent(pathPart.split('?', 1)[0]);
    const relativeTarget = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\//, '');
    const candidate = join(outputRoot, relativeTarget);
    const target = relativeTarget.endsWith('/') ? join(candidate, 'index.html') : candidate;

    if (!existsSync(target)) {
      errors.push(`${htmlFile}: destinazione inesistente ${reference}`);
      continue;
    }

    if (fragmentPart && target.endsWith('.html')) {
      const targetHtml = readFileSync(target, 'utf8');
      const fragment = decodeURIComponent(fragmentPart);
      const escapedFragment = fragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const fragmentPattern = new RegExp(`\\sid=["']${escapedFragment}["']`);
      if (!fragmentPattern.test(targetHtml)) {
        errors.push(`${htmlFile}: frammento inesistente nella destinazione ${reference}`);
      }
    }
  }
}

for (const root of [join(projectRoot, 'public'), outputRoot]) {
  if (!existsSync(root)) continue;

  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isDirectory() && /\.(?:pdf|docx)$/i.test(entry.name)) {
      const path = relative(projectRoot, join(entry.parentPath, entry.name));
      errors.push(`Documento non consentito nell’area pubblica: ${path}`);
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`Output verificato: ${requiredFiles.length} file obbligatori e ${htmlFiles.length} pagine HTML.`);
console.log(`Link, asset e metadata coerenti con il base path ${basePath}.`);
