import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function flaskApiDevBridge(): Plugin {
  return {
    name: 'flask-api-dev-bridge',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api', (req, res) => {
        const targetPath = `/api${req.url || ''}`;
        const proxyReq = http.request(
          {
            hostname: '127.0.0.1',
            port: 5000,
            path: targetPath,
            method: req.method || 'GET',
            headers: {
              ...req.headers,
              host: '127.0.0.1:5000',
            },
            timeout: 1500,
          },
          (proxyRes) => {
            res.statusCode = proxyRes.statusCode || 200;
            Object.entries(proxyRes.headers).forEach(([key, val]) => {
              if (val !== undefined) {
                res.setHeader(key, val);
              }
            });
            proxyRes.pipe(res);
          }
        );

        proxyReq.on('error', () => {
          if (res.headersSent) return;
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              offlineDemoMode: true,
              backendConnected: false,
              message:
                'Flask backend is not running on 127.0.0.1:5000; using offline sample/demo data.',
            })
          );
        });

        req.pipe(proxyReq);
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      flaskApiDevBridge(),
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
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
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
