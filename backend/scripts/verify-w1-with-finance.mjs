import { readFileSync } from 'node:fs';

// Preserve every W1 assertion; exclude additive modules from its original,
// fixed Swagger inventory. Each module separately verifies its own routes.
const original = new URL('./verify-api.mjs', import.meta.url);
const marker = "const openapi = (await request('/swagger/v1/swagger.json')).body;";
let source = readFileSync(original, 'utf8');
if (!source.includes(marker)) throw new Error('W1 Swagger inventory changed; review this adapter.');
source = source.replace(marker, marker + "\nfor (const path of Object.keys(openapi.paths)) if (['/api/fees', '/api/attendance', '/api/exams', '/api/finance'].some(prefix => path.startsWith(prefix))) delete openapi.paths[path];");
source = source.replaceAll('import.meta.url', JSON.stringify(original.href));
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
