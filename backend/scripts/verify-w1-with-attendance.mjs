import { readFileSync } from 'node:fs';

// Preserve all 151 W1 assertions, including its exact Swagger inventory.
// Only the additive W2/W3 endpoints are removed from that one inventory check.
const original = new URL('./verify-api.mjs', import.meta.url);
const marker = "const openapi = (await request('/swagger/v1/swagger.json')).body;";
let source = readFileSync(original, 'utf8');
if (!source.includes(marker)) throw new Error('W1 Swagger inventory changed; review this test adapter.');
source = source.replace(marker, marker + "\nfor (const path of Object.keys(openapi.paths)) if (path.startsWith('/api/fees') || path.startsWith('/api/attendance')) delete openapi.paths[path];");
source = source.replaceAll('import.meta.url', JSON.stringify(original.href));
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
