// Shared worlds live in Vercel Blob storage under worlds/.
// Players keep their own saves in their browser (IndexedDB). Sharing a save puts a copy
// here, where anyone can load it. Each file is named
//   worlds/<id>--<time>--y<year>--<owner>--<name>.json
// <owner> is a hash of a secret key that only the sharing browser holds, so only that
// browser can replace or delete the world. Every save gets a fresh path (no stale CDN
// copies); older files of the same world are deleted after a save.
import { list, put, del, get } from '@vercel/blob';
import { createHash } from 'node:crypto';

export const ACCESS = process.env.BLOB_ACCESS === 'private' ? 'private' : 'public';
export const ID_RE = /^[a-f0-9]{8,32}$/;
export const KEY_RE = /^[a-f0-9]{32,64}$/;
const NAME_RE = /^worlds\/([a-f0-9]{8,32})--(\d+)--y(\d+)--([a-f0-9]{16})--([A-Za-z0-9_-]*)\.json$/;
export const MAX_BYTES = 3_500_000;

const enc = (s) => Buffer.from(s, 'utf8').toString('base64url');
const dec = (s) => { try { return Buffer.from(s, 'base64url').toString('utf8'); } catch { return 'Untitled world'; } };
export const ownerOf = (key) => createHash('sha256').update(key).digest('hex').slice(0, 16);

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
  return { id: m[1], savedAt: new Date(+m[2]).toISOString(), year: +m[3], owner: m[4], name: dec(m[5]), size: blob.size, pathname: blob.pathname };
}

const publicView = ({ pathname, ...w }) => w;

export async function listWorlds() {
  const latest = new Map();
  for (const b of await allBlobs('worlds/')) {
    const w = parse(b);
    if (!w) continue;
    const prev = latest.get(w.id);
    if (!prev || prev.savedAt < w.savedAt) latest.set(w.id, w);
  }
  return [...latest.values()].sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1)).slice(0, 200).map(publicView);
}

export async function findWorld(id) {
  const blobs = (await allBlobs(`worlds/${id}--`)).map(parse).filter(Boolean);
  blobs.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  return blobs;
}

// Returns null when saved, or 'forbidden' when another player owns this world id.
export async function saveWorld(id, key, name, year, json) {
  const owner = ownerOf(key);
  const old = await findWorld(id);
  if (old.length && old[0].owner !== owner) return 'forbidden';
  const pathname = `worlds/${id}--${Date.now()}--y${year}--${owner}--${enc(name)}.json`;
  await put(pathname, json, { access: ACCESS, contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
  if (old.length) await del(old.map((w) => w.pathname));
  return null;
}

export async function readWorld(id) {
  const [latest] = await findWorld(id);
  if (!latest) return null;
  const r = await get(latest.pathname, { access: ACCESS, useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return await new Response(r.stream).text();
}

// Returns 'ok', 'missing' or 'forbidden'.
export async function deleteWorld(id, key) {
  const found = await findWorld(id);
  if (!found.length) return 'missing';
  if (found[0].owner !== ownerOf(key)) return 'forbidden';
  await del(found.map((w) => w.pathname));
  return 'ok';
}
