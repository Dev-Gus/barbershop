import { readFile, writeFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import { transform } from 'esbuild';

async function build() {
  const source = await readFile('src/main.js', 'utf8');
  const { code } = await transform(source, { minify: true, target: 'es2020' });
  await writeFile('src/main.min.js', code);
}

await build();
if (process.argv.includes('--watch')) {
  let timer;
  watch('src/main.js', () => {
    clearTimeout(timer);
    timer = setTimeout(() => build().catch(console.error), 50);
  });
}
