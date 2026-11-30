/**
 * Measurement harness only. Production serves FinSight behind Caddy with `encode zstd gzip`
 * (deploy/Caddyfile); locally Express and `vite preview` send files uncompressed, which Lighthouse
 * then penalises (uses-text-compression). This proxy adds gzip in front of the production build
 * on :5070 so the Lighthouse run sees what a visitor would get. It does not change the app.
 *   node evaluation/performance/gzip_proxy.js     -> http://localhost:5080
 */
const http = require('http');
const zlib = require('zlib');

const TARGET = { host: 'localhost', port: 5070 };
const PORT = Number(process.env.PROXY_PORT || 5080);
const TEXT = /^(text\/|application\/(javascript|json|xml)|image\/svg)/;

http
  .createServer((req, res) => {
    const headers = { ...req.headers, host: `${TARGET.host}:${TARGET.port}` };
    if (headers.origin) headers.origin = `http://${TARGET.host}:${TARGET.port}`;
    delete headers['accept-encoding'];
    const up = http.request({ ...TARGET, method: req.method, path: req.url, headers }, (r) => {
      const out = { ...r.headers };
      const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '') && TEXT.test(r.headers['content-type'] || '');
      if (!gzip) {
        res.writeHead(r.statusCode, out);
        return r.pipe(res);
      }
      delete out['content-length'];
      out['content-encoding'] = 'gzip';
      out.vary = 'Accept-Encoding';
      res.writeHead(r.statusCode, out);
      r.pipe(zlib.createGzip()).pipe(res);
    });
    up.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(up);
  })
  .listen(PORT, () => console.log(`gzip proxy on http://localhost:${PORT} -> :${TARGET.port}`));
