import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../../', import.meta.url));
const publicRoot = path.join(root, 'public');
const failures = [];
let checkedLinks = 0;
const walk = dir => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]) : [];
const report = (file, message) => failures.push(`${path.relative(root, file)}: ${message}`);
function checkLink(file, value, base = path.dirname(file)) {
  if (!value || /^(?:[a-z][a-z\d+.-]*:|\/\/|#|\?)/i.test(value) || /\$\{|\{\{|<\?/.test(value)) return;
  value = value.replaceAll('&amp;', '&');
  let local;
  try { local = decodeURIComponent(value.split(/[?#]/)[0]); } catch { report(file, `URL invalide : ${value}`); return; }
  if (!local) return;
  let target = path.resolve(local.startsWith('/') ? publicRoot : base, local.replace(/^\//, ''));
  if (local.endsWith('/')) target = path.join(target, 'index.html');
  checkedLinks++;
  if (!target.startsWith(publicRoot + path.sep) || !fs.existsSync(target)) { report(file, `Cible absente : ${value}`); return; }
  // Windows ignores case; hosting on Linux does not.
  let directory = publicRoot;
  for (const part of path.relative(publicRoot, target).split(path.sep)) {
    if (!fs.readdirSync(directory).includes(part)) { report(file, `Casse incorrecte : ${value}`); return; }
    directory = path.join(directory, part);
  }
}
const publicFiles = walk(publicRoot);
for (const file of publicFiles) {
  const extension = path.extname(file);
  if (!['.html', '.css', '.json'].includes(extension)) continue;
  const source = fs.readFileSync(file, 'utf8');
  if (extension === '.html') {
    for (const match of source.matchAll(/\b(?:src|href|poster|action)\s*=\s*(["'])(.*?)\1/gs)) checkLink(file, match[2]);
    for (const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/\bsrc=|application\/ld\+json|type=["']module/.test(match[1])) continue;
      try { new vm.Script(match[2], { filename: file }); } catch (error) { report(file, error.message); }
    }
  }
  if (extension === '.css' || extension === '.html') {
    const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const match of withoutComments.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/g)) checkLink(file, match[2]);
  }
  if (extension === '.json') {
    try {
      const inspect = value => {
        if (!value || typeof value !== 'object') return;
        for (const [key, item] of Object.entries(value)) {
          if (['url', 'image'].includes(key) && typeof item === 'string') checkLink(file, item, publicRoot);
          else inspect(item);
        }
      };
      inspect(JSON.parse(source));
    } catch (error) { report(file, error.message); }
  }
}
const codeFiles = [...publicFiles, ...walk(path.join(root, 'tools')), ...walk(path.join(root, 'server')), ...walk(path.join(root, 'experiments/vue'))];
for (const file of codeFiles.filter(file => /\.(?:m?js)$/.test(file))) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) report(file, result.stderr || 'JavaScript invalide');
}
const phpCandidates = [process.env.PHP_BINARY, 'php', ...(process.platform === 'win32' ? ['C:/xampp/php/php.exe'] : [])].filter(Boolean);
const php = phpCandidates.find(binary => spawnSync(binary, ['--version'], { stdio: 'ignore' }).status === 0);
if (php) {
  for (const file of codeFiles.filter(file => file.endsWith('.php'))) {
    const result = spawnSync(php, ['-l', file], { encoding: 'utf8' });
    if (result.status !== 0) report(file, result.stdout + result.stderr);
  }
} else console.warn('PHP indisponible : validation PHP ignorée.');
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else console.log(`Vérification réussie : ${checkedLinks} références locales, JSON, syntaxe JavaScript${php ? ' et PHP' : ''}.`);
