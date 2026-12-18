import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const publicRoot = path.join(root, 'public');
const port = Number(process.env.PORT || 8000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT invalide');

if (!process.argv.includes('--static')) {
  const candidates = [process.env.PHP_BINARY, 'php', ...(process.platform === 'win32' ? ['C:/xampp/php/php.exe'] : [])].filter(Boolean);
  const php = candidates.find(binary => spawnSync(binary, ['--version'], { stdio: 'ignore' }).status === 0);
  if (!php) {
    console.error('PHP introuvable. Installez PHP, définissez PHP_BINARY ou utilisez npm run dev:static (sans formulaires).');
    process.exit(1);
  }
  console.log(`Site : http://localhost:${port} — Ctrl+C pour arrêter`);
  const uploadDirectory = path.join(root, 'storage/admin/uploads-temp');
  mkdirSync(uploadDirectory, {recursive: true});
  const child = spawn(php, ['-d', `upload_tmp_dir=${uploadDirectory}`, '-S', `localhost:${port}`, '-t', publicRoot, path.join(root, 'tools/dev/router.php')], { cwd: root, stdio: 'inherit' });
  process.on('SIGINT', () => child.kill());
  process.on('SIGTERM', () => child.kill());
  child.on('error', error => { console.error(error.message); process.exitCode = 1; });
  child.on('exit', code => { process.exitCode = code || 0; });
} else {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
  createServer((request, response) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
    catch { response.writeHead(400).end(); return; }
    if (pathname.split('/').some(part => part.startsWith('.')) || pathname.endsWith('.php')) {
      response.writeHead(404).end(); return;
    }
    const file = path.resolve(publicRoot, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    if (!file.startsWith(publicRoot + path.sep) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end(); return;
    }
    const type = types[path.extname(file).toLowerCase()];
    if (!type) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'Content-Type': type });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).pipe(response);
  }).listen(port, 'localhost', () => console.log(`Aperçu statique : http://localhost:${port} (formulaires PHP désactivés)`));
}
