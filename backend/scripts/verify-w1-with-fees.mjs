import { readFileSync } from 'node:fs';

// Retain every W1 assertion. Its fixed Swagger inventory predates Fees, so
// restrict that inventory assertion to W1 paths; Fees has its own test suite.
const original = new URL('./verify-api.mjs', import.meta.url);
const marker = "const openapi = (await request('/swagger/v1/swagger.json')).body;";
let source = readFileSync(original, 'utf8');
if (!source.includes(marker)) throw new Error('W1 Swagger inventory changed; review this test adapter.');
source = source.replace(marker, marker + "\nfor (const path of Object.keys(openapi.paths)) if (path.startsWith('/api/fees')) delete openapi.paths[path];");
source = source.replaceAll('import.meta.url', JSON.stringify(original.href));
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
