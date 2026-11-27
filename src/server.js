'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Allow-list of static files: no path traversal is possible.
const STATIC = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
};

const SERVICES = [
  { name: 'Cloud and DevOps', text: 'Cloud setup, Docker containers, CI/CD pipelines and migration.' },
  { name: 'Web and App Development', text: 'Business websites, web portals and mobile-friendly applications.' },
  { name: 'Cyber Security', text: 'Security reviews, hardening, access control and backup planning.' },
  { name: 'Managed IT Support', text: 'Helpdesk, monitoring and maintenance for offices of any size.' },
  { name: 'Networking', text: 'Office network design, Wi-Fi, VPN and firewall configuration.' },
  { name: 'Data and Automation', text: 'Reports, dashboards and automation of repetitive office work.' },
];

// All configuration comes from environment variables. No secrets in source.
function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 3000,
    companyName: env.COMPANY_NAME || 'NexaCore IT Services',
    contactEmail: env.CONTACT_EMAIL || 'info@example.com',
    adminToken: env.ADMIN_TOKEN || '',
    environment: env.NODE_ENV || 'development',
    // Render sets RENDER_GIT_COMMIT automatically.
    version: (env.RENDER_GIT_COMMIT || 'local').slice(0, 7),
  };
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  const data = Buffer.isBuffer(body) || typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(data),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'",
    'Cache-Control': 'no-store',
  });
  res.end(data);
}

function readJson(req, limit = 10_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size <= limit) chunks.push(c);
    });
    req.on('end', () => {
      if (size > limit) return reject(Object.assign(new Error('Request too large'), { status: 413 }));
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function validate(body) {
  const clean = (v, max) => (typeof v === 'string' && v.trim().length <= max ? v.trim() : '');
  const name = clean(body?.name, 80);
  const email = clean(body?.email, 120);
  const message = clean(body?.message, 2000);
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { name, email, message };
}

function tokenMatches(header, token) {
  if (!token) return false; // admin API stays closed when no token is set
  const hash = (s) => crypto.createHash('sha256').update(s).digest();
  return crypto.timingSafeEqual(hash(header || ''), hash(`Bearer ${token}`));
}

function createServer(config = loadConfig()) {
  const messages = []; // in memory only: cleared on every restart
  let windowStart = Date.now();
  let count = 0;

  return http.createServer(async (req, res) => {
    const url = (req.url || '/').split('?')[0];
    try {
      if (req.method === 'GET' && url === '/health') {
        return send(res, 200, { status: 'ok', uptime: Math.round(process.uptime()), version: config.version, environment: config.environment });
      }
      if (req.method === 'GET' && url === '/api/info') {
        // Only public values are exposed. ADMIN_TOKEN is never sent.
        return send(res, 200, { companyName: config.companyName, contactEmail: config.contactEmail });
      }
      if (req.method === 'GET' && url === '/api/services') return send(res, 200, SERVICES);

      if (req.method === 'POST' && url === '/api/contact') {
        // Simple global rate limit: 30 submissions per minute.
        if (Date.now() - windowStart > 60_000) { windowStart = Date.now(); count = 0; }
        if (++count > 30) return send(res, 429, { error: 'Too many requests, try again in a minute.' });
        const entry = validate(await readJson(req));
        if (!entry) return send(res, 400, { error: 'Please enter a name, a valid email and a message.' });
        messages.push({ ...entry, receivedAt: new Date().toISOString() });
        if (messages.length > 200) messages.shift();
        return send(res, 201, { ok: true });
      }
      if (req.method === 'GET' && url === '/api/messages') {
        if (!tokenMatches(req.headers.authorization, config.adminToken)) return send(res, 401, { error: 'Unauthorized' });
        return send(res, 200, messages);
      }
      if ((req.method === 'GET' || req.method === 'HEAD') && Object.hasOwn(STATIC, url)) {
        const [file, type] = STATIC[url];
        return send(res, 200, fs.readFileSync(path.join(PUBLIC_DIR, file)), type);
      }
      return send(res, 404, { error: 'Not found' });
    } catch (err) {
      if (!err.status) console.error(err);
      return send(res, err.status || 500, { error: err.status ? err.message : 'Server error' });
    }
  });
}

if (require.main === module) {
  const config = loadConfig();
  const server = createServer(config);
  server.listen(config.port, '0.0.0.0', () => console.log(`Listening on port ${config.port}`));
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}

module.exports = { createServer, loadConfig };
