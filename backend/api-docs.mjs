import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import swaggerUi from 'swagger-ui-dist';

const spec = await readFile(new URL('./openapi.json', import.meta.url));
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AquaRefresh API | Swagger</title><link rel="stylesheet" href="/api/docs/swagger-ui.css"></head>
<body><div id="swagger-ui"></div><script src="/api/docs/swagger-ui-bundle.js"></script>
<script src="/api/docs/init.js"></script></body></html>`;
const init = `window.onload = function () {
  SwaggerUIBundle({
    url: '/api/openapi.json',
    dom_id: '#swagger-ui',
    deepLinking: true,
    validatorUrl: null,
    supportedSubmitMethods: ['get']
  });
};`;
const assets = new Map([
  ['/api/docs/swagger-ui.css', ['swagger-ui.css', 'text/css; charset=utf-8']],
  ['/api/docs/swagger-ui-bundle.js', ['swagger-ui-bundle.js', 'text/javascript; charset=utf-8']],
]);

export async function serveApiDocs(request, response, path) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  let body;
  let type;
  if (['/api/docs', '/api/docs/', '/api-docs', '/api-docs/'].includes(path)) {
    body = html;
    type = 'text/html; charset=utf-8';
  } else if (path === '/api/openapi.json') {
    body = spec;
    type = 'application/json; charset=utf-8';
  } else if (path === '/api/docs/init.js') {
    body = init;
    type = 'text/javascript; charset=utf-8';
  } else if (assets.has(path)) {
    const [file, contentType] = assets.get(path);
    body = await readFile(join(swaggerUi.absolutePath(), file));
    type = contentType;
  } else {
    return false;
  }
  response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  response.end(request.method === 'HEAD' ? undefined : body);
  return true;
}
