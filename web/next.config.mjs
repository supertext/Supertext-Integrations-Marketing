const strapiUrl = (process.env.STRAPI_PUBLIC_URL || process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Compression is done by server/compress.js (Brotli and gzip); Next.js itself only does gzip.
  compress: false,
  images: {
    remotePatterns: [new URL(`${strapiUrl}/uploads/**`)],
    // Local development (Strapi on localhost): Next.js won't optimise images from a
    // private address, so serve them as they are.
    unoptimized: /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(strapiUrl),
    // Strapi gives every upload a new file name (hash), so a resized image can be cached for 30 days.
    minimumCacheTTL: 2592000,
    // AVIF for browsers that take it (about 30% smaller than WebP for screenshots), WebP for the rest.
    formats: ['image/avif', 'image/webp'],
    // Widths offered for responsive images. Without 750, 2048 and 3840 (Next's defaults): no image here is
    // shown wider than 1920 pixels on screen, and every width is one more address per image in the page.
    deviceSizes: [640, 828, 1080, 1200, 1920],
  },
  // Google Search Console's HTML-file check (GOOGLE_SITE_VERIFICATION_FILE, e.g. google1a2b3c.html).
  async rewrites() {
    return [
      { source: '/:file(google[0-9a-f]+\\.html)', destination: '/api/google-verification/:file' },
      // CMS uploads under a short path on this site (shortUploadPath() in lib/strapi.js), for next/image.
      // Only a plain image file name (one path segment, no "..", no encoded characters), so nothing but
      // the CMS's uploads folder can be reached through it.
      { source: '/cms/:file([A-Za-z0-9][A-Za-z0-9_-]*(?:\\.[A-Za-z0-9_-]+)*\\.(?:png|jpe?g|webp|avif|gif))', destination: `${strapiUrl}/uploads/:file` },
    ];
  },
  async headers() {
    // Files from public/: fonts never change under the same name (rename the file to replace it),
    // the rest (logo, icons, social images, videos) for a day.
    const cache = (source, value) => ({ source, headers: [{ key: 'Cache-Control', value }] });
    return [
      cache('/fonts/:path*', 'public, max-age=31536000, immutable'),
      // The icon file's name changes with its content (scripts/icon-sprite.mjs).
      cache('/:file(icons-[0-9a-f]+\\.svg)', 'public, max-age=31536000, immutable'),
      cache('/:file(supertext-(?:wordmark|symbol)\\.svg|favicon\\.ico|favicon\\.svg|apple-touch-icon\\.png|icon-512\\.png)', 'public, max-age=86400'),
      cache('/og/:path*', 'public, max-age=86400'),
      cache('/videos/:path*', 'public, max-age=86400'),
      {
        source: '/:path*',
        headers: [
          // Pages get the full Content-Security-Policy with a nonce in src/proxy.js (src/lib/csp.js); everything
          // else (API answers, files) this one: only the Strapi admin may show it in a frame, no plugins.
          { key: 'Content-Security-Policy', value: `frame-ancestors 'self' ${strapiUrl}; object-src 'none'; base-uri 'none'` },
          // HTTPS only, for a year (browsers ignore it over plain HTTP, e.g. locally).
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
