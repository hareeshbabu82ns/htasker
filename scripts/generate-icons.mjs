// Renders the SVG logo into the PNG sizes used by the manifest and iOS.
import sharp from "sharp";
import { readFile } from "node:fs/promises";

const svg = await readFile(new URL("../public/icons/icon.svg", import.meta.url));
const out = (name) => new URL(`../public/icons/${name}`, import.meta.url).pathname;

for (const size of [192, 512]) {
  await sharp(svg, { density: 1024 }).resize(size, size).png().toFile(out(`icon-${size}.png`));
}

// Full-bleed square for iOS (it applies its own rounding) and maskable icons (safe zone padding).
const square = (size, pad) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b70ff"/><stop offset="1" stop-color="#4a2fd6"/></linearGradient></defs>
      <rect width="${size}" height="${size}" fill="url(#g)"/>
      <g transform="translate(${pad} ${pad}) scale(${(size - pad * 2) / 64})">
        <rect x="14" y="34" width="8" height="16" rx="4" fill="#fff" fill-opacity="0.9"/>
        <rect x="28" y="24" width="8" height="26" rx="4" fill="#fff"/>
        <rect x="42" y="30" width="8" height="20" rx="4" fill="#fff" fill-opacity="0.95"/>
        <circle cx="46" cy="17" r="5" fill="#38d3f2"/>
      </g>
    </svg>`,
  );
await sharp(square(180, 0)).png().toFile(out("apple-touch-icon.png"));
await sharp(square(512, 90)).png().toFile(out("maskable-512.png"));
console.log("icons generated");
