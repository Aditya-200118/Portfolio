import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

// Reverse broad relief lighting in the existing photograph, retaining its fibres.
// This is a 2D material approximation, not a recovered physical height map.
for (const paper of ['soft-folds', 'newsprint', 'textured-paper']) {
  for (const mode of ['paper', 'night']) {
    const source = new URL(`../src/assets/paper-materials/${paper}-${mode}.webp`, import.meta.url);
    const base = sharp(source.pathname).removeAlpha();
    const { data, info } = await base.clone().raw().toBuffer({ resolveWithObject: true });
    const broad = await base.clone().blur(70).raw().toBuffer();
    const relief = await base.clone().blur(7).raw().toBuffer();
    for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(255, data[i] - 1.45 * (relief[i] - broad[i])));
    const output = await sharp(data, { raw: info }).webp({ quality: 78 }).toBuffer();
    await writeFile(new URL(`../src/assets/paper-materials/${paper}-${mode}-reverse.webp`, import.meta.url), output);
    console.log(`${paper} ${mode} reverse: ${output.length} bytes`);
  }
}
