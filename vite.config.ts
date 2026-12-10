import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {generateRobotsTxt, ROBOTS_CONFIG} from './robots.config';
import {crawlAppRoutes, generateSitemapXml} from './sitemap.config';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRssFeedXml,
  renderSeoHtmlDocument,
} from './src/utils/serverSeo';
import {INDEXNOW_DEFAULT_KEY} from './src/utils/backlinkSeo';
import {getCachedLiveSiteConfig} from './src/utils/liveSiteConfig';

function robotsTxtPlugin(configuredSiteUrl?: string): Plugin {
  const resolveOriginFromRequest = (req: {headers?: Record<string, string | string[] | undefined>}): string | undefined => {
    if (configuredSiteUrl) return configuredSiteUrl;
    const rawHost = req.headers?.['x-forwarded-host'] || req.headers?.host;
    const host = Array.isArray(rawHost) ? rawHost[0] : rawHost;
    if (!host) return undefined;
    const rawProto = req.headers?.['x-forwarded-proto'];
    const proto = (Array.isArray(rawProto) ? rawProto[0] : rawProto) || (host.includes('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
    return `${proto}://${host}`;
  };

  const attachRobotsMiddleware = (middlewares: {
    use: (
      handler: (
        req: {url?: string; method?: string; headers?: Record<string, string | string[] | undefined>},
        res: {
          statusCode: number;
          setHeader: (name: string, value: string) => void;
          end: (body?: string) => void;
        },
        next: () => void
      ) => void
    ) => void;
  }) => {
    middlewares.use((req, res, next) => {
      const reqPath = (req.url || '').split('?')[0];
      if (reqPath !== '/robots.txt' || (req.method !== 'GET' && req.method !== 'HEAD')) {
        next();
        return;
      }
      const siteUrl = resolveOriginFromRequest(req);
      const body = generateRobotsTxt(ROBOTS_CONFIG, {siteUrl});
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end(req.method === 'HEAD' ? undefined : body);
    });
  };

  return {
    name: 'robots-txt-generator',
    configureServer(server) {
      attachRobotsMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachRobotsMiddleware(server.middlewares);
    },
    closeBundle(error?: Error): void {
      if (error) {
        return;
      }
      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        const content = generateRobotsTxt(ROBOTS_CONFIG, {
          siteUrl: configuredSiteUrl,
        });
        fs.writeFileSync(path.join(distDir, 'robots.txt'), content, 'utf-8');
      }
    },
  };
}

function sitemapXmlPlugin(configuredSiteUrl?: string): Plugin {
  const resolveOriginFromRequest = (req: {headers?: Record<string, string | string[] | undefined>}): string | undefined => {
    if (configuredSiteUrl) return configuredSiteUrl;
    const rawHost = req.headers?.['x-forwarded-host'] || req.headers?.host;
    const host = Array.isArray(rawHost) ? rawHost[0] : rawHost;
    if (!host) return undefined;
    const rawProto = req.headers?.['x-forwarded-proto'];
    const proto =
      (Array.isArray(rawProto) ? rawProto[0] : rawProto) ||
      (host.includes('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
    return `${proto}://${host}`;
  };

  const attachSitemapMiddleware = (middlewares: {
    use: (
      handler: (
        req: {url?: string; method?: string; headers?: Record<string, string | string[] | undefined>},
        res: {
          statusCode: number;
          setHeader: (name: string, value: string) => void;
          end: (body?: string) => void;
        },
        next: () => void
      ) => void
    ) => void;
  }) => {
    middlewares.use((req, res, next) => {
      const reqPath = (req.url || '').split('?')[0];
      if (reqPath !== '/sitemap.xml' || (req.method !== 'GET' && req.method !== 'HEAD')) {
        next();
        return;
      }
      const siteUrl = resolveOriginFromRequest(req);
      const body = generateSitemapXml({
        siteUrl,
        rootDir: __dirname,
      });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end(req.method === 'HEAD' ? undefined : body);
    });
  };

  return {
    name: 'sitemap-xml-generator',
    configureServer(server) {
      attachSitemapMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachSitemapMiddleware(server.middlewares);
    },
    closeBundle(error?: Error): void {
      if (error) {
        return;
      }
      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        const xml = generateSitemapXml({
          siteUrl: configuredSiteUrl,
          rootDir: __dirname,
        });
        fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf-8');
      }
    },
  };
}

function llmsTxtPlugin(configuredSiteUrl?: string): Plugin {
  return {
    name: 'llms-txt-generator',
    apply: 'build',
    async closeBundle(error?: Error): Promise<void> {
      if (error) return;
      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        const liveSiteConfig = await getCachedLiveSiteConfig({rootDir: __dirname});
        fs.writeFileSync(
          path.join(distDir, 'llms.txt'),
          buildLlmsTxt(configuredSiteUrl, liveSiteConfig),
          'utf-8'
        );
        fs.writeFileSync(
          path.join(distDir, 'llms-full.txt'),
          buildLlmsFullTxt(configuredSiteUrl, liveSiteConfig),
          'utf-8'
        );
        fs.writeFileSync(
          path.join(distDir, 'rss.xml'),
          buildRssFeedXml(configuredSiteUrl, liveSiteConfig),
          'utf-8'
        );
        fs.writeFileSync(
          path.join(distDir, `${INDEXNOW_DEFAULT_KEY}.txt`),
          `${INDEXNOW_DEFAULT_KEY}\n`,
          'utf-8'
        );
        fs.writeFileSync(
          path.join(distDir, 'indexnow-key.txt'),
          `${INDEXNOW_DEFAULT_KEY}\n`,
          'utf-8'
        );
      }
    },
  };
}

function staticSeoPrerenderPlugin(configuredSiteUrl?: string): Plugin {
  return {
    name: 'static-seo-prerender',
    apply: 'build',
    async closeBundle(error?: Error): Promise<void> {
      if (error) return;
      const distDir = path.resolve(__dirname, 'dist');
      const indexFile = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) return;

      const liveSiteConfig = await getCachedLiveSiteConfig({rootDir: __dirname});
      const templateHtml = fs.readFileSync(indexFile, 'utf-8');
      const routes = crawlAppRoutes(__dirname);

      for (const entry of routes) {
        const rendered = renderSeoHtmlDocument(templateHtml, entry.path, {
          siteUrl: configuredSiteUrl,
          siteConfig: liveSiteConfig,
        });
        if (entry.path === '/') {
          fs.writeFileSync(indexFile, rendered.html, 'utf-8');
        } else {
          const cleanRel = entry.path.replace(/^\/+/, '').replace(/\/+$/, '');
          const routeDir = path.join(distDir, cleanRel);
          fs.mkdirSync(routeDir, {recursive: true});
          fs.writeFileSync(path.join(routeDir, 'index.html'), rendered.html, 'utf-8');
        }
      }
    },
  };
}

function criticalCssPreloadPlugin(): Plugin {
  return {
    name: 'critical-css-preload',
    apply: 'build',
    transformIndexHtml(html) {
      // Inject a high-priority <link rel="preload" as="style"> right before Vite's
      // emitted main stylesheet so the browser fetches CSS in parallel with the LCP hero image.
      return html.replace(
        /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/g,
        '<link rel="preload" as="style" crossorigin href="$1" fetchpriority="high">\n    <link rel="stylesheet" crossorigin href="$1">'
      );
    },
  };
}

function gtmNoScriptPlugin(configuredGtmId?: string): Plugin {
  const validGtmId =
    configuredGtmId && /^GTM-[A-Z0-9]{4,12}$/i.test(configuredGtmId)
      ? configuredGtmId
      : '';
  return {
    name: 'gtm-noscript-injector',
    transformIndexHtml(html) {
      if (!validGtmId) return html;
      const noscriptTag = `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(validGtmId)}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;
      return html.replace(
        /<!-- Google Tag Manager \(noscript\) -->[\s\S]*?<!-- End Google Tag Manager \(noscript\) -->/,
        `<!-- Google Tag Manager (noscript) -->\n    ${noscriptTag}\n    <!-- End Google Tag Manager (noscript) -->`
      );
    },
  };
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const configuredSiteUrl = (env.VITE_SITE_URL || process.env.VITE_SITE_URL || '').trim() || undefined;
  const configuredGtmId = (env.VITE_GTM_ID || process.env.VITE_GTM_ID || '').trim() || undefined;

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'favicon-48x48.png',
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'TiyaSo Advisory Consultation',
          short_name: 'TiyaSo',
          description:
            'Business Growth, Play School Setup, Election Campaign, and NGO CSR & Grant consulting across India.',
          theme_color: '#0B2559',
          background_color: '#081021',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/robots\.txt$/,
            /^\/sitemap\.xml$/,
            /^\/rss\.xml$/,
            /^\/feed\.xml$/,
            /^\/llms(?:-full)?\.txt$/,
            /\.txt$/,
          ],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: ({url}) =>
                url.origin === self.location.origin &&
                (url.pathname.startsWith('/src/assets/images/') ||
                  url.pathname.startsWith('/assets/')),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'tiyaso-static-media-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
      robotsTxtPlugin(configuredSiteUrl),
      sitemapXmlPlugin(configuredSiteUrl),
      llmsTxtPlugin(configuredSiteUrl),
      staticSeoPrerenderPlugin(configuredSiteUrl),
      criticalCssPreloadPlugin(),
      gtmNoScriptPlugin(configuredGtmId),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      cssCodeSplit: true,
      cssMinify: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/firebase') ||
              id.includes('node_modules/@firebase')
            ) {
              return 'vendor-firebase';
            }
            if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) {
              return 'vendor-motion';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('/src/components/admin/AdminPackagesPanel')) {
              return 'chunk-admin-packages';
            }
            if (id.includes('/src/components/admin/AdminCmsPanels')) {
              return 'chunk-admin-cms';
            }
            if (id.includes('/src/components/admin/AdminGovernancePanels')) {
              return 'chunk-admin-governance';
            }
            if (
              id.includes('/src/pages/AdminDashboardPage') ||
              id.includes('/src/components/admin/AdminAuthGate') ||
              id.includes('/src/utils/exporters') ||
              id.includes('/src/utils/rbac')
            ) {
              return 'chunk-admin-dashboard';
            }
          },
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-dom',
        'react-dom/client',
        'lucide-react',
        'framer-motion',
        'd3',
        'zod',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
