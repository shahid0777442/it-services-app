// Usage: node scripts/verify-live.js https://your-app.onrender.com
const base = (process.argv[2] || '').replace(/\/$/, '');
if (!base) {
  console.error('Usage: node scripts/verify-live.js <url>');
  process.exit(1);
}

const checks = [['/', 200], ['/health', 200], ['/api/info', 200], ['/api/services', 200], ['/api/messages', 401]];

(async () => {
  let failed = 0;
  for (const [path, expected] of checks) {
    const start = Date.now();
    try {
      const res = await fetch(base + path, { signal: AbortSignal.timeout(90_000) });
      await res.arrayBuffer();
      const ok = res.status === expected;
      if (!ok) failed++;
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${path}  status=${res.status}  time=${Date.now() - start}ms`);
    } catch (err) {
      failed++;
      console.log(`FAIL  ${path}  ${err.message}`);
    }
  }
  process.exit(failed ? 1 : 0);
})();
