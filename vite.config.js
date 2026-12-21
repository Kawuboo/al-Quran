// The published site carries a Content Security Policy: only its own code runs, and the only outside
// address it may reach is the recitation audio. GitHub Pages cannot send headers, so it goes in a <meta>.
// The dev server is left without it (Vite injects inline scripts there); the single-file copy removes it.
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "font-src 'self' data:", "img-src 'self' data: blob:",
  'media-src https://cdn.islamic.network https://*.islamic.network', "connect-src 'self'",
  "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-src 'none'", "worker-src 'none'",
].join('; ');

export default {
  server: { host: true },
  base: './',
  build: { assetsInlineLimit: 1e8, cssCodeSplit: false },
  plugins: [{
    name: 'csp',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n  <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n  <meta name="referrer" content="no-referrer" />`),
  }],
};
