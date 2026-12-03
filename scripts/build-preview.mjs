import { cp, readFile, writeFile } from 'node:fs/promises';

// Netlify injects /.netlify/scripts/cdp after building the page. Allow only the
// site's script in preview documents, before that script can force layout and
// mount its third-party drawer. Include the immutable deploy URL for permalinks.
const scriptURLs = [...new Set(
  [process.env.DEPLOY_PRIME_URL, process.env.DEPLOY_URL]
    .filter(Boolean)
    .map((url) => new URL('main.min.js', url).href),
)];
if (!scriptURLs.length) throw new Error('A Netlify deploy URL is required for preview headers.');

const output = '.netlify-preview';
await cp('src', output, { recursive: true });
const headers = await readFile('src/_headers', 'utf8');
await writeFile(`${output}/_headers`, `${headers}\n/*\n  Content-Security-Policy: script-src-elem ${scriptURLs.join(' ')};\n`);
