import assert from 'node:assert/strict';

const base = process.env.API_BASE_URL ?? 'http://127.0.0.1:5081';
for (const path of ['/swagger', '/swagger/index.html', '/swagger/v1/swagger.json']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 404, `${path} must be hidden in Production`);
}
const preflight = origin => fetch(base + '/api/classes', { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
const allowed = await preflight('https://school.example.test');
assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://school.example.test');
assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');
for (const origin of ['http://localhost:3000', 'https://untrusted.example']) {
    const denied = await preflight(origin);
    assert.equal(denied.headers.get('access-control-allow-origin'), null);
}
assert.equal((await fetch(base + '/api/classes')).status, 401);
console.log('PASS: Production hides Swagger, enforces authentication, and allows only the configured HTTPS frontend origin.');
