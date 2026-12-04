import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import integrations from '../config/integrations.config.json' with { type: 'json' };

// Local stand-in for the studio's /api/integrations/<name> proxy, so Ask Me stays same-origin.
function askMeProxy() {
  // The studio's integration serves a different chatflow server, so the local stand-in maps the studio path to devPath.
  const { integration, path: allowedPath, devTarget, devPath } = integrations.askMe;
  const route = '/api/integrations/' + integration;
  const handler = async (req, res, next) => {
    if (req.url.split('?')[0] !== route) return next();
    if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
    try {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const { path, method, json_body } = JSON.parse(Buffer.concat(chunks).toString() || '{}');
      if (path !== allowedPath) { res.statusCode = 400; return res.end('Bad path'); }
      const upstream = await fetch(devTarget.replace(/\/$/, '') + devPath, {
        method: method || 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(json_body ?? {}),
      });
      res.statusCode = upstream.status;
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'text/plain');
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch (e) {
      res.statusCode = 502;
      res.end('Ask Me proxy error: ' + e.message);
    }
  };
  return {
    name: 'ask-me-proxy',
    configureServer: (server) => { server.middlewares.use(handler); },
    configurePreviewServer: (server) => { server.middlewares.use(handler); },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), askMeProxy()],
    server: { host: true, port: 5173, fs: { allow: ['..'] }, allowedHosts: ['aziro.ngrok.app'] },
    preview: { host: true, port: 4173, allowedHosts: ['aziro.ngrok.app'] },
    build: { outDir: 'dist', sourcemap: true },
    test: { environment: 'node', include: ['tests/**/*.test.{js,jsx}'], env: { VITE_EMACHINE_TOKEN: '', VITE_EMACHINE_WRITES: 'false', VITE_FORMA_TOKEN_URL: 'https://token.test/token' } },
  };
});
