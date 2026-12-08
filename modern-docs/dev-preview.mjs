import { execFile } from 'node:child_process';
import { watch } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const buildFile = fileURLToPath(new URL('./build.mjs', import.meta.url));
const root = path.resolve(path.dirname(buildFile), '..');

export const reloadScript = `
const revision = new URL(document.currentScript.src).searchParams.get('revision');
async function checkRevision() {
  try {
    const response = await fetch('/__dev/revision', { cache: 'no-store' });
    if (response.ok && await response.json() !== revision) {
      location.reload();
      return;
    }
  } catch {}
  setTimeout(checkRevision, 800);
}
setTimeout(checkRevision, 800);
`;

export async function startPreview(loadSite) {
  const config = JSON.parse(await readFile(new URL('./site.config.json', import.meta.url), 'utf8'));
  const contentDirectories = new Set([...Object.keys(config.sections), '_data', '_includes', '_layouts', 'assets']);
  const buildInputs = new Set(['build.mjs', 'theme.mjs', 'landing.mjs', 'publication.json', 'site.config.json']);
  const workspace = await mkdtemp(path.join(tmpdir(), 'kod-docs-preview-'));
  const stop = new AbortController();
  let current, timer, building = false, pending = false;

  async function rebuild() {
    building = true;
    let dir;
    try {
      dir = await mkdtemp(path.join(workspace, 'build-'));
      await run(process.execPath, [buildFile], { env: { ...process.env, DOCS_DEV_OUTPUT: dir }, signal: stop.signal });
      const site = await loadSite(dir);
      const previous = current;
      current = { ...site, revision: path.basename(dir), readers: 0 };
      if (previous?.readers === 0) remove(previous.dir);
      console.log('预览已更新');
    } catch (error) {
      if (dir) remove(dir);
      if (!current) throw error;
      if (!stop.signal.aborted) console.error('预览构建失败，继续显示上次成功的版本。\n' + (error.stderr || error.message));
    } finally {
      building = false;
      if (pending && !stop.signal.aborted) schedule();
    }
  }

  function remove(dir) {
    rm(dir, { recursive: true, force: true }).catch(error => console.error(error.message));
  }

  function schedule() {
    if (building) { pending = true; return; }
    pending = false;
    clearTimeout(timer);
    timer = setTimeout(rebuild, 150);
  }

  const watcher = watch(root, { recursive: true, signal: stop.signal }, (_event, file) => {
    const [section, entry] = file?.split(path.sep) || [];
    if (!file || contentDirectories.has(section) || section === 'favicon.ico' ||
      (section === 'modern-docs' && (entry === 'public' || buildInputs.has(entry)))) schedule();
  });
  watcher.on('error', error => console.error('预览文件监听失败。', error.message));

  function close() {
    stop.abort();
    clearTimeout(timer);
    return rm(workspace, { recursive: true, force: true });
  }

  try {
    await rebuild();
  } catch (error) {
    await close();
    throw error;
  }
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => {
      try { await close(); } finally { process.exit(); }
    });
  }

  return {
    get revision() { return current.revision; },
    acquire(response) {
      const site = current;
      site.readers++;
      response.once('close', () => {
        site.readers--;
        if (site !== current && site.readers === 0) remove(site.dir);
      });
      return site;
    },
  };
}
