import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const assetsDir = path.resolve('assets');
const publicDir = path.resolve('public');
const publicIconsDir = path.join(publicDir, 'icons');
const publicSplashDir = path.join(publicDir, 'splash');
const rootIconsDir = path.resolve('icons');

await Promise.all([
  fs.mkdir(assetsDir, { recursive: true }),
  fs.mkdir(publicIconsDir, { recursive: true }),
  fs.mkdir(publicSplashDir, { recursive: true }),
  fs.mkdir(rootIconsDir, { recursive: true })
]);

// Reusable signature DepoMetre TIDE fuel-pump mark (36x36 coordinate space, optically centered at 18.5, 18)
const pumpMarkInner = (gradId = 'dmBrandGold') => `
  <path d="M8.5 29.5V9.5C8.5 7.84315 9.84315 6.5 11.5 6.5H18.5C20.1569 6.5 21.5 7.84315 21.5 9.5V29.5"
        fill="#F0B87F" fill-opacity="0.15" stroke="url(#${gradId})" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="6" y1="29.5" x2="24" y2="29.5" stroke="url(#${gradId})" stroke-width="2.25" stroke-linecap="round"/>
  <rect x="11.5" y="10" width="7" height="4.8" rx="1.4" fill="#9DB8D4" fill-opacity="0.94"/>
  <path d="M21.5 16.5H23.5C24.88 16.5 26 17.62 26 19V24.5C26 25.88 27.12 27 28.5 27C29.88 27 31 25.88 31 24.5V14.2C31 13.3 30.65 12.45 30 11.8L26.5 8.5"
        stroke="url(#${gradId})" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
`;

// Full-bleed square app icon (for iOS / Android / PWA manifest — OS applies squircle mask)
function buildFullBleedIconSvg(size = 1024, roundedRadius = 0) {
  const clip = roundedRadius > 0
    ? `<clipPath id="rclip"><rect width="512" height="512" rx="${roundedRadius}"/></clipPath>`
    : '';
  const groupOpen = roundedRadius > 0 ? '<g clip-path="url(#rclip)">' : '<g>';
  const border = roundedRadius > 0
    ? `<rect x="4" y="4" width="504" height="504" rx="${Math.max(0, roundedRadius - 4)}" fill="none" stroke="#F0B87F" stroke-opacity="0.28" stroke-width="8"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2C4258"/>
      <stop offset="58%" stop-color="#1C2B3C"/>
      <stop offset="100%" stop-color="#141F2C"/>
    </linearGradient>
    <linearGradient id="dmBrandGold" x1="7" y1="6" x2="31" y2="30" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F7D7B2"/>
      <stop offset="100%" stop-color="#DEA063"/>
    </linearGradient>
    ${clip}
  </defs>
  ${groupOpen}
    <rect width="512" height="512" fill="url(#bg)"/>
    <g transform="translate(256 256) scale(11.6) translate(-18.5 -18)">
      ${pumpMarkInner('dmBrandGold')}
    </g>
    ${border}
  </g>
</svg>`;
}

// Android Adaptive Icon Foreground (safe zone centered ~62%)
const iconForegroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="dmBrandGold" x1="7" y1="6" x2="31" y2="30" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F7D7B2"/>
      <stop offset="100%" stop-color="#DEA063"/>
    </linearGradient>
  </defs>
  <g transform="translate(256 256) scale(7.6) translate(-18.5 -18)">
    ${pumpMarkInner('dmBrandGold')}
  </g>
</svg>`;

// Android Adaptive Icon Background
const iconBackgroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2C4258"/>
      <stop offset="58%" stop-color="#1C2B3C"/>
      <stop offset="100%" stop-color="#141F2C"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
</svg>`;

// Splash screen generator (supports any width x height and light/dark TIDE mist)
function buildSplashSvg(width, height, dark = false) {
  const minDim = Math.min(width, height);
  const badgeSize = Math.round(minDim * 0.21);
  const badgeRx = Math.round(badgeSize * 0.305);
  const cx = Math.round(width / 2);
  const cy = Math.round(height * 0.48);
  const bx = Math.round(cx - badgeSize / 2);
  const by = Math.round(cy - badgeSize / 2);
  const markScale = (badgeSize * 0.62) / 36;
  const bgStops = dark
    ? `<stop offset="0%" stop-color="#1E2732"/><stop offset="48%" stop-color="#171D25"/><stop offset="100%" stop-color="#12151A"/>`
    : `<stop offset="0%" stop-color="#C7D5E2"/><stop offset="48%" stop-color="#DAE4EE"/><stop offset="100%" stop-color="#EAEEF4"/>`;
  const haloColor = dark ? '#9DB8D4' : '#475D75';
  const haloOpacity = dark ? '0.12' : '0.14';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="sbg" x1="0" y1="0" x2="0" y2="1">
      ${bgStops}
    </linearGradient>
    <radialGradient id="shalo" cx="50%" cy="48%" r="22%">
      <stop offset="0%" stop-color="${haloColor}" stop-opacity="${haloOpacity}"/>
      <stop offset="100%" stop-color="${haloColor}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ebg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2C4258"/>
      <stop offset="58%" stop-color="#1C2B3C"/>
      <stop offset="100%" stop-color="#141F2C"/>
    </linearGradient>
    <linearGradient id="dmBrandGold" x1="7" y1="6" x2="31" y2="30" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F7D7B2"/>
      <stop offset="100%" stop-color="#DEA063"/>
    </linearGradient>
    <clipPath id="eclip">
      <rect x="${bx}" y="${by}" width="${badgeSize}" height="${badgeSize}" rx="${badgeRx}"/>
    </clipPath>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#sbg)"/>
  <rect width="${width}" height="${height}" fill="url(#shalo)"/>
  <g clip-path="url(#eclip)">
    <rect x="${bx}" y="${by}" width="${badgeSize}" height="${badgeSize}" fill="url(#ebg)"/>
  </g>
  <rect x="${bx}" y="${by}" width="${badgeSize}" height="${badgeSize}" rx="${badgeRx}" fill="none" stroke="#F0B87F" stroke-opacity="0.26" stroke-width="${Math.max(2, Math.round(badgeSize * 0.015))}"/>
  <g transform="translate(${cx} ${cy}) scale(${markScale.toFixed(4)}) translate(-18.5 -18)">
    ${pumpMarkInner('dmBrandGold')}
  </g>
</svg>`;
}

const fullBleedBuf = Buffer.from(buildFullBleedIconSvg(1024, 0));
const roundedFaviconBuf = Buffer.from(buildFullBleedIconSvg(512, 118));

const iosSplashSizes = [
  [750, 1334],
  [828, 1792],
  [1125, 2436],
  [1170, 2532],
  [1179, 2556],
  [1206, 2622],
  [1242, 2688],
  [1260, 2736],
  [1284, 2778],
  [1290, 2796],
  [1320, 2868]
];

const webpSizes = [48, 72, 96, 128, 192, 256, 512];

await Promise.all([
  // Capacitor source assets
  sharp(fullBleedBuf).resize(1024, 1024).png().toFile(path.join(assetsDir, 'icon-only.png')),
  sharp(Buffer.from(iconForegroundSvg)).resize(1024, 1024).png().toFile(path.join(assetsDir, 'icon-foreground.png')),
  sharp(Buffer.from(iconBackgroundSvg)).resize(1024, 1024).png().toFile(path.join(assetsDir, 'icon-background.png')),
  sharp(Buffer.from(buildSplashSvg(2732, 2732, false))).png().toFile(path.join(assetsDir, 'splash.png')),
  sharp(Buffer.from(buildSplashSvg(2732, 2732, true))).png().toFile(path.join(assetsDir, 'splash-dark.png')),

  // PWA / Web icons
  sharp(roundedFaviconBuf).resize(64, 64).png().toFile(path.join(publicDir, 'favicon.png')),
  sharp(fullBleedBuf).resize(180, 180).png().toFile(path.join(publicDir, 'apple-touch-icon.png')),
  sharp(fullBleedBuf).resize(180, 180).png().toFile(path.join(publicIconsDir, 'apple-touch-icon.png')),
  sharp(fullBleedBuf).resize(192, 192).png().toFile(path.join(publicIconsDir, 'icon-192.png')),
  sharp(fullBleedBuf).resize(512, 512).png().toFile(path.join(publicIconsDir, 'icon-512.png')),

  // Root webp icons
  ...webpSizes.map((s) =>
    sharp(fullBleedBuf).resize(s, s).webp({ quality: 95 }).toFile(path.join(rootIconsDir, `icon-${s}.webp`))
  ),

  // iOS PWA startup splash images
  ...iosSplashSizes.map(([w, h]) =>
    sharp(Buffer.from(buildSplashSvg(w, h, false)))
      .png({ compressionLevel: 9 })
      .toFile(path.join(publicSplashDir, `apple-splash-${w}-${h}.png`))
  )
]);

console.log('Generated all DepoMetre TIDE brand icons & splash assets successfully.');
