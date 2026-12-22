// Builds the 2 files people install, into ../site: openrate.mcpb (Claude Desktop) and openrate.tgz (every other app).
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const kit = path.dirname(import.meta.dirname), out = path.join(kit, '../site'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pack-'));
const v = f => JSON.parse(fs.readFileSync(path.join(kit, f), 'utf8')).version;
if (v('package.json') !== v('manifest.json') || !fs.readFileSync(path.join(kit, 'server.js'), 'utf8').includes(`VERSION = '${v('package.json')}'`)) throw new Error('The version differs between package.json, manifest.json and server.js');
run('npm', ['pack', '--pack-destination', tmp], { cwd: kit, stdio: 'inherit' });
fs.copyFileSync(path.join(tmp, `openrate-${v('package.json')}.tgz`), path.join(out, 'openrate.tgz'));
const app = path.join(tmp, 'app');
for (const f of ['server.js', 'lib', 'rules', 'LICENSE', 'package.json', 'manifest.json']) fs.cpSync(path.join(kit, f), path.join(app, f), { recursive: true });
fs.copyFileSync(path.join(kit, '../site/favicon.png'), path.join(app, 'icon.png'));
run('npx', ['-y', '@anthropic-ai/mcpb@2.1.2', 'validate', path.join(app, 'manifest.json')], { stdio: 'inherit' });
run('npx', ['-y', '@anthropic-ai/mcpb@2.1.2', 'pack', app, path.join(out, 'openrate.mcpb')], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true });
