import { readFileSync } from 'node:fs';

// Keep all 151 W1 HTTP assertions, excluding only additive routes from its fixed Swagger inventory.
const original = new URL('./verify-api.mjs', import.meta.url);
const marker = "const openapi = (await request('/swagger/v1/swagger.json')).body;";
let source = readFileSync(original, 'utf8');
if (!source.includes(marker)) throw new Error('W1 Swagger inventory changed; review this adapter.');
source = source.replace(marker, marker + "\nfor (const path of Object.keys(openapi.paths)) if (['/api/fees', '/api/attendance', '/api/exams', '/api/finance', '/api/homework', '/api/announcements', '/api/parents', '/api/portal'].some(prefix => path.startsWith(prefix))) delete openapi.paths[path];");
source = source.replaceAll('import.meta.url', JSON.stringify(original.href));
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
