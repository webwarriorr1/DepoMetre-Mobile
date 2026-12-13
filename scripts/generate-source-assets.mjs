import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const assetsDir = path.resolve('assets');
await fs.mkdir(assetsDir, { recursive: true });

// Full 1024x1024 app icon (matches DepoMetre cockpit + emerald fuel emblem)
const iconOnlySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1426"/>
      <stop offset="100%" stop-color="#070b14"/>
    </linearGradient>
    <radialGradient id="glow" cx="75%" cy="22%" r="65%">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="badge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#0d9488"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <rect width="512" height="512" fill="url(#glow)"/>
  <rect x="96" y="96" width="320" height="320" rx="76" fill="url(#badge)"/>
  <rect x="172" y="162" width="116" height="184" rx="20" fill="#070b14"/>
  <rect x="194" y="186" width="72" height="48" rx="10" fill="#34d399"/>
  <path d="M288 224h30c10 0 16 8 16 20v72c0 14-8 22-20 22s-18-8-18-20v-36M318 192l24 22M156 348h148"
        stroke="#070b14" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
</svg>`;

// Adaptive icon foreground (centered inside Android safe zone ~62% of canvas)
const iconForegroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="badge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#0d9488"/>
    </linearGradient>
  </defs>
  <g transform="translate(256 256) scale(0.68) translate(-256 -256)">
    <rect x="96" y="96" width="320" height="320" rx="76" fill="url(#badge)"/>
    <rect x="172" y="162" width="116" height="184" rx="20" fill="#070b14"/>
    <rect x="194" y="186" width="72" height="48" rx="10" fill="#34d399"/>
    <path d="M288 224h30c10 0 16 8 16 20v72c0 14-8 22-20 22s-18-8-18-20v-36M318 192l24 22M156 348h148"
          stroke="#070b14" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </g>
</svg>`;

// Adaptive icon background
const iconBackgroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1426"/>
      <stop offset="100%" stop-color="#070b14"/>
    </linearGradient>
    <radialGradient id="glow" cx="75%" cy="22%" r="65%">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <rect width="512" height="512" fill="url(#glow)"/>
</svg>`;

// 2732x2732 Splash screen (safe centered mark)
const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1426"/>
      <stop offset="100%" stop-color="#070b14"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="46%" r="32%">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="badge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#0d9488"/>
    </linearGradient>
  </defs>
  <rect width="2732" height="2732" fill="url(#bg)"/>
  <rect width="2732" height="2732" fill="url(#glow)"/>
  <g transform="translate(1366 1310) scale(1.15) translate(-256 -256)">
    <rect x="96" y="96" width="320" height="320" rx="76" fill="url(#badge)"/>
    <rect x="172" y="162" width="116" height="184" rx="20" fill="#070b14"/>
    <rect x="194" y="186" width="72" height="48" rx="10" fill="#34d399"/>
    <path d="M288 224h30c10 0 16 8 16 20v72c0 14-8 22-20 22s-18-8-18-20v-36M318 192l24 22M156 348h148"
          stroke="#070b14" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </g>
</svg>`;

await Promise.all([
  sharp(Buffer.from(iconOnlySvg)).png().toFile(path.join(assetsDir, 'icon-only.png')),
  sharp(Buffer.from(iconForegroundSvg)).png().toFile(path.join(assetsDir, 'icon-foreground.png')),
  sharp(Buffer.from(iconBackgroundSvg)).png().toFile(path.join(assetsDir, 'icon-background.png')),
  sharp(Buffer.from(splashSvg)).png().toFile(path.join(assetsDir, 'splash.png')),
  sharp(Buffer.from(splashSvg)).png().toFile(path.join(assetsDir, 'splash-dark.png'))
]);

console.log('Generated DepoMetre source PNG assets in ./assets');
