// Rasterize the shared header/favicon vector into legacy and installation icons.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const publicDir = new URL('../public/', import.meta.url);
const favicon = await readFile(new URL('favicon.svg', publicDir));
const rasterize = (size) => sharp(favicon, { density: 72 * size / 16 }).resize(size, size).png().toBuffer();

const faviconSizes = [16, 32, 48];
const frames = await Promise.all(faviconSizes.map(rasterize));
const directory = Buffer.alloc(6 + 16 * frames.length);
directory.writeUInt16LE(1, 2); // ICO, rather than cursor.
directory.writeUInt16LE(frames.length, 4);
let offset = directory.length;
for (const [i, frame] of frames.entries()) {
  const entry = 6 + i * 16;
  directory[entry] = directory[entry + 1] = faviconSizes[i];
  directory.writeUInt16LE(1, entry + 4); // Color planes.
  directory.writeUInt16LE(32, entry + 6); // RGBA.
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
}
await writeFile(new URL('favicon.ico', publicDir), Buffer.concat([directory, ...frames]));

for (const [name, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  const mark = await rasterize(Math.round(size * 0.74));
  await sharp({ create: { width: size, height: size, channels: 3, background: '#1c1812' } })
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toFile(new URL(name, publicDir).pathname);
}
