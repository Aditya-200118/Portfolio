import { mkdir, writeFile } from 'node:fs/promises';

// Licensed contemporary companions to the reference, not counterfeit vintage faces.
const families = [
  ['unifraktur', 'UnifrakturMaguntia', 'unifrakturmaguntia'],
  ['rye', 'Rye', 'rye'],
  ['grenze', 'Grenze Gotisch', 'grenzegotisch'],
  ['pirata', 'Pirata One', 'pirataone'],
  ['metal', 'Metal Mania', 'metalmania'],
  ['amarante', 'Amarante', 'amarante'],
  ['germania', 'Germania One', 'germaniaone'],
  ['almendra', 'Almendra', 'almendra'],
];
const root = new URL('../', import.meta.url);
await mkdir(new URL('src/assets/fonts/vintage/', root), { recursive: true });
await mkdir(new URL('public/licenses/typefaces/', root), { recursive: true });
const manifest = [];
for (const [id, family, directory] of families) {
  const cssURL = `https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}:wght@400&display=swap`;
  const response = await fetch(cssURL, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' } });
  if (!response.ok) throw new Error(`${family}: ${response.status}`);
  const css = await response.text();
  const blocks = [...css.matchAll(/\/\* latin \*\/([\s\S]*?)(?=\/\*|$)/g)];
  const url = (blocks.at(-1)?.[1] ?? css).match(/url\((https:\/\/[^)]+)\)/)?.[1];
  if (!url) throw new Error(`Missing Latin font for ${family}`);
  const font = await fetch(url);
  const licenseURL = `https://raw.githubusercontent.com/google/fonts/main/ofl/${directory}/OFL.txt`;
  const license = await fetch(licenseURL);
  if (!font.ok || !license.ok) throw new Error(`Missing font or license for ${family}`);
  const bytes = Buffer.from(await font.arrayBuffer());
  if (bytes.toString('ascii', 0, 4) !== 'wOF2') throw new Error(`Not WOFF2: ${family}`);
  await writeFile(new URL(`src/assets/fonts/vintage/${id}.woff2`, root), bytes);
  await writeFile(new URL(`public/licenses/typefaces/${id}-OFL.txt`, root), await license.text());
  manifest.push({ id, family, source: cssURL, file: url, license: licenseURL, bytes: bytes.length });
  console.log(`${family}: ${bytes.length} bytes, OFL included`);
}
await writeFile(new URL('public/licenses/typefaces/sources.json', root), JSON.stringify(manifest, null, 2));
