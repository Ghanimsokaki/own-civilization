// Saved worlds live in Vercel Blob storage under worlds/.
// Each save is one JSON file named worlds/<id>--<time>--y<year>--<name>.json, so the
// list of saves can be read from the file names alone and every save gets a fresh
// path (no stale CDN copies). Older files of the same world are deleted after a save.
import { list, put, del, get } from '@vercel/blob';

export const ACCESS = process.env.BLOB_ACCESS === 'private' ? 'private' : 'public';
export const ID_RE = /^[a-f0-9]{8,32}$/;
const NAME_RE = /^worlds\/([a-f0-9]{8,32})--(\d+)--y(\d+)--([A-Za-z0-9_-]*)\.json$/;
export const MAX_BYTES = 3_500_000;

const enc = (s) => Buffer.from(s, 'utf8').toString('base64url');
const dec = (s) => { try { return Buffer.from(s, 'base64url').toString('utf8'); } catch { return 'Untitled world'; } };

export function send(res, code, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(code).json(body);
}

async function allBlobs(prefix) {
  const out = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    out.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

function parse(blob) {
  const m = blob.pathname.match(NAME_RE);
  if (!m) return null;
  return { id: m[1], savedAt: new Date(+m[2]).toISOString(), year: +m[3], name: dec(m[4]), size: blob.size, pathname: blob.pathname };
}

export async function listWorlds() {
  const latest = new Map();
  for (const b of await allBlobs('worlds/')) {
    const w = parse(b);
    if (!w) continue;
    const prev = latest.get(w.id);
    if (!prev || prev.savedAt < w.savedAt) latest.set(w.id, w);
  }
  return [...latest.values()].sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
}

export async function findWorld(id) {
  const blobs = (await allBlobs(`worlds/${id}--`)).map(parse).filter(Boolean);
  blobs.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  return blobs;
}

export async function saveWorld(id, name, year, json) {
  const pathname = `worlds/${id}--${Date.now()}--y${year}--${enc(name)}.json`;
  const old = await findWorld(id);
  await put(pathname, json, { access: ACCESS, contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
  if (old.length) await del(old.map((w) => w.pathname));
  return { id, name, year, savedAt: new Date().toISOString() };
}

export async function readWorld(id) {
  const [latest] = await findWorld(id);
  if (!latest) return null;
  const r = await get(latest.pathname, { access: ACCESS, useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return await new Response(r.stream).text();
}

export async function deleteWorld(id) {
  const found = await findWorld(id);
  if (found.length) await del(found.map((w) => w.pathname));
  return found.length > 0;
}
